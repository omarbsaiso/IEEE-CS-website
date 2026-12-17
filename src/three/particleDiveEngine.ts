import * as THREE from 'three';

export interface DiveCallbacks {
  onOpacityChange: (opacity: number) => void;
  onMidpointSwap: () => void;
  onComplete: () => void;
  onWebGLUnavailable?: () => void;
}

const TOTAL_DURATION_MS = 1480;
const MIDPOINT_PROGRESS = 0.52;
const BASE_FOV = 52;
const PEAK_FOV = 78;
const CAMERA_START_Z = 8;
const CAMERA_END_Z = -84;
const GATE_Z = -40;

function seeded(index: number, salt: number): number {
  const n = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453123;
  return n - Math.floor(n);
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function easeInOutQuart(t: number): number {
  const x = THREE.MathUtils.clamp(t, 0, 1);
  return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
}

const PARTICLE_VERTEX_SHADER = `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;
  attribute float aLayer;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uPointScale;
  uniform float uWarp;
  uniform float uCameraZ;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 pos = position;

    // Gentle orbital breathing on outer data streams
    float swirl = uTime * (0.18 + aLayer * 0.14);
    float s = sin(swirl * 0.35 + aPhase * 0.15) * 0.06 * aLayer;
    float c = cos(swirl * 0.35 + aPhase * 0.15) * 0.06 * aLayer;
    pos.xy += vec2(c, s);

    vec4 mvPosition = viewMatrix * modelMatrix * vec4(pos, 1.0);
    float dist = -mvPosition.z;

    // Soft longitudinal pulse wave traveling ahead of the camera
    float pulseWave = 0.78 + 0.32 * sin(pos.z * 0.22 + uTime * 4.4 + aPhase);
    float nearFade = smoothstep(0.45, 3.2, dist);
    float farFade = 1.0 - smoothstep(42.0, 94.0, dist);

    vColor = aColor * (pulseWave + uWarp * 0.28);
    vAlpha = nearFade * farFade * (0.72 + 0.28 * sin(uTime * 2.6 + aPhase));

    gl_Position = projectionMatrix * mvPosition;
    float baseSize = aSize * uPointScale * uPixelRatio * (1.0 + uWarp * 0.22);
    gl_PointSize = clamp(baseSize * (16.5 / max(1.2, dist)), 1.0, 42.0);
  }
`;

const PARTICLE_FRAGMENT_SHADER = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    float core = smoothstep(0.24, 0.02, d);
    float halo = smoothstep(0.50, 0.08, d) * 0.52;
    float alpha = (core + halo) * vAlpha;
    if (alpha < 0.02) discard;

    vec3 glowColor = vColor * (0.95 + core * 0.55);
    gl_FragColor = vec4(glowColor, clamp(alpha, 0.0, 1.0));
  }
`;

const STREAK_VERTEX_SHADER = `
  attribute vec3 aColor;
  attribute float aEndFactor;
  attribute float aLength;

  uniform float uWarp;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 pos = position;
    // Stretch tail backward (+Z) proportional to instantaneous warp velocity
    pos.z += aEndFactor * aLength * (0.35 + uWarp * 4.6);

    vec4 mvPosition = viewMatrix * modelMatrix * vec4(pos, 1.0);
    float dist = -mvPosition.z;

    float nearFade = smoothstep(0.6, 4.0, dist);
    float farFade = 1.0 - smoothstep(38.0, 88.0, dist);

    vColor = aColor;
    // Taper tail cleanly toward zero alpha
    vAlpha = (1.0 - aEndFactor * 0.85) * nearFade * farFade * (0.12 + uWarp * 0.62);

    gl_Position = projectionMatrix * mvPosition;
  }
`;

const STREAK_FRAGMENT_SHADER = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    if (vAlpha < 0.015) discard;
    gl_FragColor = vec4(vColor, clamp(vAlpha, 0.0, 1.0));
  }
`;

export class ParticleDiveEngine {
  private container: HTMLElement;
  private callbacks: DiveCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private worldGroup: THREE.Group;

  private particleGeometry: THREE.BufferGeometry | null = null;
  private particleMaterial: THREE.ShaderMaterial | null = null;
  private networkGeometry: THREE.BufferGeometry | null = null;
  private networkMaterial: THREE.LineBasicMaterial | null = null;
  private streakGeometry: THREE.BufferGeometry | null = null;
  private streakMaterial: THREE.ShaderMaterial | null = null;

  private particleUniforms: {
    uTime: {value: number};
    uPixelRatio: {value: number};
    uPointScale: {value: number};
    uWarp: {value: number};
    uCameraZ: {value: number};
  };

  private streakUniforms: {
    uWarp: {value: number};
  };

  private resizeObserver: ResizeObserver | null = null;
  private canvas: HTMLCanvasElement | null = null;

  private disposed = false;
  private running = false;
  private rafId = 0;
  private syncTimerId = 0;
  private startMs = 0;
  private midpointFired = false;
  private activeSwapCb: (() => void) | null = null;
  private activeCompleteCb: (() => void) | null = null;

  constructor(container: HTMLElement, callbacks: DiveCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#181A1E');
    this.scene.fog = new THREE.FogExp2('#181A1E', 0.0145);

    this.camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.1, 140);
    this.camera.position.set(0, 0, CAMERA_START_Z);

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    const pixelRatio = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);

    this.particleUniforms = {
      uTime: {value: 0},
      uPixelRatio: {value: pixelRatio},
      uPointScale: {value: 2.35},
      uWarp: {value: 0},
      uCameraZ: {value: CAMERA_START_Z},
    };

    this.streakUniforms = {
      uWarp: {value: 0},
    };

    this.initRenderer(pixelRatio);
  }

  private initRenderer(pixelRatio: number) {
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      this.callbacks.onWebGLUnavailable?.();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor('#181A1E', 1);
    renderer.setPixelRatio(pixelRatio);

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    this.container.appendChild(canvas);

    this.renderer = renderer;
    this.canvas = canvas;

    this.buildUniverseGeometry();
    this.updateSize();

    this.resizeObserver = new ResizeObserver(this.updateSize);
    this.resizeObserver.observe(this.container);
    window.addEventListener('resize', this.updateSize);

    canvas.addEventListener('webglcontextlost', this.handleContextLost);

    if (!this.isSoftwareGl) {
      renderer.compile(this.scene, this.camera);
    }
  }

  public isReady(): boolean {
    return this.renderer !== null && !this.disposed;
  }

  private buildUniverseGeometry() {
    // Strictly IEEE Blue, Website Orange, and White palette
    const ieeeBlueBright = new THREE.Color('#58B2E6');
    const ieeeBlueMid = new THREE.Color('#1B7EC2');
    const ieeeBlueDeep = new THREE.Color('#0A588E');
    const orangeAccent = new THREE.Color('#F28C28');
    const orangeBright = new THREE.Color('#FFA447');
    const whitePure = new THREE.Color('#FFFFFF');
    const whiteSoft = new THREE.Color('#F5F5F7');
    const tmpColor = new THREE.Color();

    const pickColor = (r: number, accentBias = 0): THREE.Color => {
      const roll = r;
      if (roll < 0.62 - accentBias * 0.1) {
        return tmpColor
          .copy(ieeeBlueDeep)
          .lerp(ieeeBlueMid, seeded(Math.floor(r * 997), 11))
          .lerp(ieeeBlueBright, seeded(Math.floor(r * 733), 17) * 0.78);
      }
      if (roll < 0.84 - accentBias * 0.05) {
        return tmpColor.copy(whiteSoft).lerp(whitePure, seeded(Math.floor(r * 613), 23));
      }
      return tmpColor.copy(orangeAccent).lerp(orangeBright, seeded(Math.floor(r * 509), 29));
    };

    const positions: number[] = [];
    const colors: number[] = [];
    const sizes: number[] = [];
    const phases: number[] = [];
    const layers: number[] = [];

    const networkVerts: number[] = [];
    const networkCols: number[] = [];

    const pushParticle = (
      x: number,
      y: number,
      z: number,
      col: THREE.Color,
      size: number,
      phase: number,
      layer: number,
    ) => {
      positions.push(x, y, z);
      colors.push(col.r, col.g, col.b);
      sizes.push(size);
      phases.push(phase);
      layers.push(layer);
    };

    const pushEdge = (
      ax: number,
      ay: number,
      az: number,
      bx: number,
      by: number,
      bz: number,
      col: THREE.Color,
    ) => {
      networkVerts.push(ax, ay, az, bx, by, bz);
      networkCols.push(col.r, col.g, col.b, col.r, col.g, col.b);
    };

    // 1. Organized Helical Data Streams & Corridor Rings
    const ringCount = this.isSoftwareGl ? 20 : 30;
    const nodesPerRing = this.isSoftwareGl ? 14 : 18;
    const ringNodes: Array<Array<{x: number; y: number; z: number; col: THREE.Color}>> = [];

    for (let rIdx = 0; rIdx < ringCount; rIdx++) {
      const t = rIdx / (ringCount - 1);
      const zBase = THREE.MathUtils.lerp(6, -108, t);
      const radius = 3.2 + Math.sin(t * Math.PI * 3.0) * 0.55 + seeded(rIdx, 3) * 0.45;
      const twist = t * Math.PI * 2.2;
      const currentRing: Array<{x: number; y: number; z: number; col: THREE.Color}> = [];

      for (let nIdx = 0; nIdx < nodesPerRing; nIdx++) {
        const angle = (nIdx / nodesPerRing) * Math.PI * 2 + twist;
        const radialJitter = (seeded(rIdx * 31 + nIdx, 5) - 0.5) * 0.65;
        const r = radius + radialJitter;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        const z = zBase + (seeded(rIdx * 31 + nIdx, 7) - 0.5) * 1.4;

        const cSeed = seeded(rIdx * 43 + nIdx, 13);
        const col = pickColor(cSeed).clone();
        const size = nIdx % 3 === 0 ? 1.55 : 1.05 + seeded(nIdx, 19) * 0.45;

        pushParticle(x, y, z, col, size, seeded(rIdx + nIdx, 31) * Math.PI * 2, 1.0);
        currentRing.push({x, y, z, col});
      }
      ringNodes.push(currentRing);
    }

    // Connect architectural network lattice edges between ring nodes & longitudinal rails
    for (let rIdx = 0; rIdx < ringCount; rIdx++) {
      const ring = ringNodes[rIdx];
      for (let nIdx = 0; nIdx < nodesPerRing; nIdx++) {
        const curr = ring[nIdx];
        const nextInRing = ring[(nIdx + 1) % nodesPerRing];

        // Selective ring arcs for clean geometric clarity
        if ((rIdx + nIdx) % 2 === 0) {
          pushEdge(curr.x, curr.y, curr.z, nextInRing.x, nextInRing.y, nextInRing.z, ieeeBlueMid);
        }

        // Longitudinal network fibers linking corridor strata
        if (rIdx + 1 < ringCount) {
          const nextRing = ringNodes[rIdx + 1];
          const forward = nextRing[nIdx];
          if (nIdx % 2 === 0) {
            const fiberColor = nIdx % 6 === 0 ? orangeAccent : ieeeBlueBright;
            pushEdge(curr.x, curr.y, curr.z, forward.x, forward.y, forward.z, fiberColor);
          }
          if ((rIdx + nIdx) % 5 === 0) {
            const diag = nextRing[(nIdx + 1) % nodesPerRing];
            pushEdge(curr.x, curr.y, curr.z, diag.x, diag.y, diag.z, ieeeBlueDeep);
          }
        }
      }
    }

    // 2. Dense Multi-Depth Corridor Particles (structured channels + ambient digital universe)
    const fieldCount = this.isSoftwareGl ? 1550 : 3200;
    const channelCount = 8;

    for (let i = 0; i < fieldCount; i++) {
      const s1 = seeded(i, 41);
      const s2 = seeded(i, 43);
      const s3 = seeded(i, 47);
      const s4 = seeded(i, 53);
      const s5 = seeded(i, 59);

      const z = THREE.MathUtils.lerp(12, -124, s1);

      let x = 0;
      let y = 0;
      let size = 1.0;

      if (i % 3 !== 0) {
        // Organized spiral stream channels
        const channel = i % channelCount;
        const baseAngle = (channel / channelCount) * Math.PI * 2 + z * -0.042;
        const spreadAngle = baseAngle + (s2 - 0.5) * 0.42;
        const radius = 1.65 + Math.pow(s3, 0.72) * 8.4;
        x = Math.cos(spreadAngle) * radius;
        y = Math.sin(spreadAngle) * radius;
        size = 0.75 + s4 * 1.15;
      } else {
        // Outer volumetric starfield / digital nodes keeping center corridor clear
        const angle = s2 * Math.PI * 2;
        const radius = 2.4 + s3 * 16.0;
        x = Math.cos(angle) * radius;
        y = Math.sin(angle) * radius;
        size = 0.55 + s4 * 0.9;
      }

      const col = pickColor(s5);
      pushParticle(x, y, z, col, size, s4 * Math.PI * 2, i % 2 === 0 ? 1.0 : 0.45);
    }

    // 3. Geometric IEEE-Inspired Octagonal / Concentric Nodal Gate at midpoint (z = GATE_Z)
    // Forms an architectural computing portal that the camera dives cleanly through.
    const gateLayers = [
      {radius: 2.8, zOffset: -1.4, sides: 8, color: ieeeBlueBright, pointsPerEdge: 18},
      {radius: 4.1, zOffset: 0.0, sides: 8, color: orangeAccent, pointsPerEdge: 22},
      {radius: 5.6, zOffset: 1.4, sides: 12, color: whiteSoft, pointsPerEdge: 16},
    ];

    gateLayers.forEach((layer, lIdx) => {
      const vertices: Array<{x: number; y: number; z: number}> = [];
      const rot = lIdx * (Math.PI / 8);

      for (let s = 0; s < layer.sides; s++) {
        const a = (s / layer.sides) * Math.PI * 2 + rot;
        vertices.push({
          x: Math.cos(a) * layer.radius,
          y: Math.sin(a) * layer.radius,
          z: GATE_Z + layer.zOffset,
        });
      }

      for (let s = 0; s < layer.sides; s++) {
        const p1 = vertices[s];
        const p2 = vertices[(s + 1) % layer.sides];
        pushEdge(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z, layer.color);

        for (let k = 0; k < layer.pointsPerEdge; k++) {
          const frac = k / layer.pointsPerEdge;
          const jitter = (seeded(s * 97 + k + lIdx * 31, 61) - 0.5) * 0.14;
          const px = THREE.MathUtils.lerp(p1.x, p2.x, frac) + jitter;
          const py = THREE.MathUtils.lerp(p1.y, p2.y, frac) + jitter;
          const pz = THREE.MathUtils.lerp(p1.z, p2.z, frac) + (seeded(k, 67) - 0.5) * 0.25;
          pushParticle(px, py, pz, layer.color, k === 0 ? 2.1 : 1.25, frac * Math.PI * 2, 0.2);
        }
      }
    });

    // Build Particle Points
    this.particleGeometry = new THREE.BufferGeometry();
    this.particleGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    this.particleGeometry.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3));
    this.particleGeometry.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
    this.particleGeometry.setAttribute('aPhase', new THREE.Float32BufferAttribute(phases, 1));
    this.particleGeometry.setAttribute('aLayer', new THREE.Float32BufferAttribute(layers, 1));

    this.particleMaterial = new THREE.ShaderMaterial({
      uniforms: this.particleUniforms,
      vertexShader: PARTICLE_VERTEX_SHADER,
      fragmentShader: PARTICLE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const points = new THREE.Points(this.particleGeometry, this.particleMaterial);
    points.frustumCulled = false;
    this.worldGroup.add(points);

    // Build Connected Network Filaments
    this.networkGeometry = new THREE.BufferGeometry();
    this.networkGeometry.setAttribute('position', new THREE.Float32BufferAttribute(networkVerts, 3));
    this.networkGeometry.setAttribute('color', new THREE.Float32BufferAttribute(networkCols, 3));

    this.networkMaterial = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const networkLines = new THREE.LineSegments(this.networkGeometry, this.networkMaterial);
    networkLines.frustumCulled = false;
    this.worldGroup.add(networkLines);

    // 4. Radial Velocity Streaks (GPU vertex-stretched during Stage B peak speed)
    const streakCount = this.isSoftwareGl ? 140 : 260;
    const streakPos: number[] = [];
    const streakCol: number[] = [];
    const streakEnd: number[] = [];
    const streakLen: number[] = [];

    for (let i = 0; i < streakCount; i++) {
      const a = seeded(i, 71) * Math.PI * 2;
      const rad = 1.9 + seeded(i, 73) * 7.8;
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad;
      const z = THREE.MathUtils.lerp(4, -108, seeded(i, 79));
      const len = 0.65 + seeded(i, 83) * 1.65;
      const col = pickColor(seeded(i, 89), 0.25);

      // Head vertex (aEndFactor = 0) & Tail vertex (aEndFactor = 1)
      streakPos.push(x, y, z, x, y, z);
      streakCol.push(col.r, col.g, col.b, col.r, col.g, col.b);
      streakEnd.push(0, 1);
      streakLen.push(len, len);
    }

    this.streakGeometry = new THREE.BufferGeometry();
    this.streakGeometry.setAttribute('position', new THREE.Float32BufferAttribute(streakPos, 3));
    this.streakGeometry.setAttribute('aColor', new THREE.Float32BufferAttribute(streakCol, 3));
    this.streakGeometry.setAttribute('aEndFactor', new THREE.Float32BufferAttribute(streakEnd, 1));
    this.streakGeometry.setAttribute('aLength', new THREE.Float32BufferAttribute(streakLen, 1));

    this.streakMaterial = new THREE.ShaderMaterial({
      uniforms: this.streakUniforms,
      vertexShader: STREAK_VERTEX_SHADER,
      fragmentShader: STREAK_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const streaks = new THREE.LineSegments(this.streakGeometry, this.streakMaterial);
    streaks.frustumCulled = false;
    this.worldGroup.add(streaks);
  }

  private updateSize = () => {
    if (!this.renderer || this.disposed) return;
    const rect = this.container.getBoundingClientRect();
    const width = Math.max(320, Math.round(rect.width || window.innerWidth));
    const height = Math.max(240, Math.round(rect.height || window.innerHeight));

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    const nextPr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(nextPr);
    this.renderer.setSize(width, height, false);
    this.particleUniforms.uPixelRatio.value = nextPr;
    this.particleUniforms.uPointScale.value = THREE.MathUtils.clamp(
      Math.min(width, height) * 0.0028,
      1.75,
      2.7,
    );
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.stopAnimationHandles();
    if (this.running) {
      if (!this.midpointFired) {
        this.midpointFired = true;
        this.activeSwapCb?.();
      }
      this.running = false;
      this.callbacks.onOpacityChange(0);
      this.activeCompleteCb?.();
    }
    this.callbacks.onWebGLUnavailable?.();
  };

  public start(onSwap: () => void, onDone: () => void) {
    if (this.disposed || !this.renderer) {
      onSwap();
      onDone();
      return;
    }

    this.stopAnimationHandles();
    this.updateSize();

    this.activeSwapCb = onSwap;
    this.activeCompleteCb = onDone;
    this.midpointFired = false;
    this.running = true;
    this.startMs = performance.now();

    // Reset initial frame pose
    this.camera.position.set(0, 0, CAMERA_START_Z);
    this.camera.fov = BASE_FOV;
    this.camera.updateProjectionMatrix();
    this.worldGroup.rotation.set(0, 0, 0);
    this.particleUniforms.uTime.value = 0;
    this.particleUniforms.uWarp.value = 0;
    this.streakUniforms.uWarp.value = 0;
    if (this.networkMaterial) {
      this.networkMaterial.opacity = 0.24;
    }

    this.tick();
  }

  private afterSoftwareDraw(cb: () => void) {
    if (!this.renderer || this.disposed) return;
    try {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (this.disposed || !this.running) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            this.syncTimerId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            this.syncTimerId = window.setTimeout(cb, 24);
          }
        };
        this.syncTimerId = window.setTimeout(poll, 5);
        return;
      }
    } catch {
      // Fallback timeout
    }
    this.syncTimerId = window.setTimeout(cb, 24);
  }

  private tick = () => {
    if (this.disposed || !this.running || !this.renderer) return;

    const elapsedMs = performance.now() - this.startMs;
    const progress = THREE.MathUtils.clamp(elapsedMs / TOTAL_DURATION_MS, 0, 1);

    // Stage-based opacity: gentle fade-in (0 -> 0.16), full immersion (0.16 -> 0.82), smooth arrival reveal (0.82 -> 1.0)
    let overlayOpacity = 1;
    if (progress < 0.16) {
      overlayOpacity = smoothstep(0.0, 0.16, progress);
    } else if (progress > 0.82) {
      overlayOpacity = 1 - smoothstep(0.82, 1.0, progress);
    }
    this.callbacks.onOpacityChange(overlayOpacity);

    // Midpoint route swap while fully immersed in the digital universe
    if (!this.midpointFired && progress >= MIDPOINT_PROGRESS) {
      this.midpointFired = true;
      this.activeSwapCb?.();
    }

    // Smooth acceleration into deep dive and gentle deceleration on arrival
    const travelEase = easeInOutQuart(progress);
    const camZ = THREE.MathUtils.lerp(CAMERA_START_Z, CAMERA_END_Z, travelEase);
    this.camera.position.z = camZ;

    // Subtle lateral breathing + rotational glide through the helix
    this.camera.position.x = Math.sin(progress * Math.PI * 1.5) * 0.22;
    this.camera.position.y = Math.cos(progress * Math.PI * 1.2) * 0.14;
    this.worldGroup.rotation.z = progress * 0.28;

    // Dynamic FOV warp & streak velocity peaking around midpoint
    const warpBell = Math.sin(THREE.MathUtils.clamp((progress - 0.06) / 0.88, 0, 1) * Math.PI);
    const warp = Math.pow(warpBell, 1.35);

    this.camera.fov = BASE_FOV + (PEAK_FOV - BASE_FOV) * warp;
    this.camera.updateProjectionMatrix();

    this.particleUniforms.uTime.value = elapsedMs * 0.001;
    this.particleUniforms.uWarp.value = warp;
    this.particleUniforms.uCameraZ.value = camZ;
    this.streakUniforms.uWarp.value = warp;

    if (this.networkMaterial) {
      this.networkMaterial.opacity = 0.2 + warp * 0.26;
    }

    this.renderer.render(this.scene, this.camera);

    if (progress >= 1) {
      this.running = false;
      this.callbacks.onOpacityChange(0);
      this.activeCompleteCb?.();
      return;
    }

    if (this.isSoftwareGl) {
      this.afterSoftwareDraw(this.tick);
    } else {
      this.rafId = requestAnimationFrame(this.tick);
    }
  };

  private stopAnimationHandles() {
    cancelAnimationFrame(this.rafId);
    window.clearTimeout(this.syncTimerId);
    this.rafId = 0;
    this.syncTimerId = 0;
  }

  public dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.running = false;
    this.stopAnimationHandles();

    this.resizeObserver?.disconnect();
    window.removeEventListener('resize', this.updateSize);

    if (this.canvas) {
      this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    }

    this.particleGeometry?.dispose();
    this.particleMaterial?.dispose();
    this.networkGeometry?.dispose();
    this.networkMaterial?.dispose();
    this.streakGeometry?.dispose();
    this.streakMaterial?.dispose();
    this.renderer?.dispose();

    if (this.canvas && this.canvas.parentNode === this.container) {
      this.container.removeChild(this.canvas);
    }

    this.renderer = null;
    this.canvas = null;
  }
}
