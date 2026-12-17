import {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';

interface IeeeParticleLogoProps {
  isActive: boolean;
}

const LOGO_SRC = '/assets/aistudio/CS_logo_e79e885a.png';
const ROTATION_PERIOD_SEC = 14; // Full 360-degree Y-axis rotation every 14 seconds
const TWO_PI = Math.PI * 2;
const SIM_RES = 96;
const FIELD_HALF_SPAN = 1.72;
const WAKE_NODE_COUNT = 12;

// Pre-allocated math helpers outside render loop (zero per-frame allocations)
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _hitPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const _planeHit = new THREE.Vector3();

function hash2D(x: number, y: number, salt: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453123;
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

interface ParticleBuffers {
  positions: Float32Array;
  colors: Float32Array;
  normals: Float32Array;
  sizes: Float32Array;
  phases: Float32Array;
  emblemFlags: Float32Array;
}

function buildLogoParticleBuffers(
  img: HTMLImageElement,
  densityScale: number,
): ParticleBuffers {
  const w = img.naturalWidth || 175;
  const h = img.naturalHeight || 160;

  const offscreen = document.createElement('canvas');
  offscreen.width = w;
  offscreen.height = h;
  const ctx = offscreen.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);
  const {data} = ctx.getImageData(0, 0, w, h);

  const aspect = w / h;
  const worldH = 2.18;
  const worldW = worldH * aspect;
  const cx = (w - 1) * 0.5;
  const cy = (h - 1) * 0.5;
  const maxR = Math.min(cx, cy);

  const isOpaque = (px: number, py: number): boolean => {
    if (px < 0 || py < 0 || px >= w || py >= h) return false;
    return data[(py * w + px) * 4 + 3] > 110;
  };

  const isWhitePixel = (px: number, py: number): boolean => {
    if (!isOpaque(px, py)) return false;
    const idx = (py * w + px) * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    return r > 205 && g > 205 && b > 185;
  };

  const posList: number[] = [];
  const colList: number[] = [];
  const normList: number[] = [];
  const sizeList: number[] = [];
  const phaseList: number[] = [];
  const emblemList: number[] = [];

  const orangeDeep = new THREE.Color('#C46812');
  const orangeAccent = new THREE.Color('#F28C28');
  const orangeMid = new THREE.Color('#F69E45');
  const orangeBright = new THREE.Color('#FFB366');
  const whitePure = new THREE.Color('#FFFFFF');
  const whiteSoft = new THREE.Color('#F5F5F7');
  const tmpColor = new THREE.Color();

  const pushPoint = (
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    r: number,
    g: number,
    b: number,
    size: number,
    phase: number,
    isEmblem: number,
  ) => {
    posList.push(x, y, z);
    colList.push(r, g, b);
    normList.push(nx, ny, nz);
    sizeList.push(size);
    phaseList.push(phase);
    emblemList.push(isEmblem);
  };

  const whiteKeep = 0.72 * densityScale;
  const orangeKeep = 0.52 * densityScale;

  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      if (!isOpaque(px, py)) continue;

      const idx = (py * w + px) * 4;
      const alpha = data[idx + 3] / 255;
      const white = isWhitePixel(px, py);

      const isOuterEdge =
        !isOpaque(px - 1, py) ||
        !isOpaque(px + 1, py) ||
        !isOpaque(px, py - 1) ||
        !isOpaque(px, py + 1);

      const isSymbolEdge =
        white &&
        (!isWhitePixel(px - 1, py) ||
          !isWhitePixel(px + 1, py) ||
          !isWhitePixel(px, py - 1) ||
          !isWhitePixel(px, py + 1));

      const r1 = hash2D(px, py, 1);
      const r2 = hash2D(px, py, 2);
      const r3 = hash2D(px, py, 3);
      const r4 = hash2D(px, py, 4);

      // Keep crisp outer boundaries & symbol contours at full fidelity;
      // scale interior density according to device capability.
      if (!isOuterEdge && !isSymbolEdge) {
        if (white && r1 > whiteKeep) continue;
        if (!white && r1 > orangeKeep) continue;
      }

      const normX = (px - cx) / w;
      const normY = -(py - cy) / h;
      const jitterScale = isOuterEdge || isSymbolEdge ? 0.0018 : 0.0045;
      const wx = normX * worldW + (r2 - 0.5) * jitterScale;
      const wy = normY * worldH + (r3 - 0.5) * jitterScale;

      const dx = px - cx;
      const dy = -(py - cy);
      const radialDist = Math.min(1, Math.hypot(dx, dy) / maxR);
      const radialLen = Math.hypot(dx, dy) || 1;
      const rx = dx / radialLen;
      const ry = dy / radialLen;

      // Subtle sculpted dome curvature + raised emboss for the white CS emblem
      const dome = Math.sqrt(Math.max(0.08, 1 - radialDist * radialDist * 0.42)) * 0.085;
      const zFront = white ? 0.145 + dome * 0.9 : 0.085 + dome * 0.55;
      const zBack = -zFront;

      const phase = r4 * TWO_PI;

      if (white) {
        const edgeBoost = isSymbolEdge ? 1.0 : 0.85 + r2 * 0.15;
        tmpColor.copy(whiteSoft).lerp(whitePure, edgeBoost);
        const dotSize = isSymbolEdge ? 1.15 : 0.92 + r3 * 0.34;

        // Front embossed glyph
        pushPoint(
          wx,
          wy,
          zFront + (r2 - 0.5) * 0.015,
          rx * 0.15,
          ry * 0.15,
          0.98,
          tmpColor.r,
          tmpColor.g,
          tmpColor.b,
          dotSize,
          phase,
          1.0,
        );

        // Rear embossed glyph (keeps symbol crisp throughout full 360-degree spin)
        pushPoint(
          wx,
          wy,
          zBack + (r3 - 0.5) * 0.015,
          rx * 0.15,
          ry * 0.15,
          -0.98,
          tmpColor.r,
          tmpColor.g,
          tmpColor.b,
          dotSize,
          phase + 1.5,
          1.0,
        );
      } else {
        // Website orange (#F28C28) circular emblem with subtle brightness variation
        const toneT = Math.min(1, radialDist * 0.72 + r2 * 0.28);
        if (isOuterEdge) {
          tmpColor.copy(orangeMid).lerp(orangeBright, 0.7 + r3 * 0.3);
        } else {
          tmpColor.copy(orangeDeep).lerp(orangeAccent, 0.35 + toneT * 0.65);
          tmpColor.lerp(orangeBright, Math.max(0, radialDist - 0.65) * 0.78);
        }
        tmpColor.multiplyScalar(0.88 + alpha * 0.12);

        const dotSize = isOuterEdge ? 1.14 : 0.84 + r3 * 0.42;

        // Front face
        pushPoint(
          wx,
          wy,
          zFront + (r2 - 0.5) * 0.018,
          rx * 0.28,
          ry * 0.28,
          0.92,
          tmpColor.r,
          tmpColor.g,
          tmpColor.b,
          dotSize,
          phase,
          0.0,
        );

        // Back face
        pushPoint(
          wx,
          wy,
          zBack + (r3 - 0.5) * 0.018,
          rx * 0.28,
          ry * 0.28,
          -0.92,
          tmpColor.r,
          tmpColor.g,
          tmpColor.b,
          dotSize,
          phase + 2.1,
          0.0,
        );

        // Sculptural side rim thickness bridging front and back faces at outer perimeter
        if (isOuterEdge) {
          const rimSlices = 4;
          for (let s = 1; s < rimSlices; s++) {
            const zSlice = THREE.MathUtils.lerp(-0.09, 0.09, s / rimSlices);
            pushPoint(
              wx,
              wy,
              zSlice,
              rx,
              ry,
              0,
              orangeAccent.r,
              orangeAccent.g,
              orangeAccent.b,
              1.02,
              phase + s * 0.7,
              0.0,
            );
          }
        }
      }
    }
  }

  return {
    positions: new Float32Array(posList),
    colors: new Float32Array(colList),
    normals: new Float32Array(normList),
    sizes: new Float32Array(sizeList),
    phases: new Float32Array(phaseList),
    emblemFlags: new Float32Array(emblemList),
  };
}

// 2D GPU Fluid Simulation shader (stores disp.xy in RG and velocity.xy in BA)
const SIM_VERTEX_SHADER = `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const SIM_FRAGMENT_SHADER = `
  precision highp float;

  uniform sampler2D uPrevField;
  uniform float uDt;
  uniform float uTexel;
  uniform float uFieldHalfSpan;
  uniform vec2 uPointerPos;
  uniform vec2 uPointerVel;
  uniform float uPointerActive;

  varying vec2 vUv;

  void main() {
    vec4 center = texture2D(uPrevField, vUv);
    vec2 vel = center.zw;

    // Semi-Lagrangian fluid advection along current velocity field
    vec2 advUv = clamp(vUv - (vel / (uFieldHalfSpan * 2.0)) * uDt * 0.42, vec2(0.005), vec2(0.995));
    vec4 adv = texture2D(uPrevField, advUv);

    // Neighbor sampling for viscous fluid diffusion and vorticity curl
    vec4 left = texture2D(uPrevField, clamp(vUv - vec2(uTexel, 0.0), 0.0, 1.0));
    vec4 right = texture2D(uPrevField, clamp(vUv + vec2(uTexel, 0.0), 0.0, 1.0));
    vec4 down = texture2D(uPrevField, clamp(vUv - vec2(0.0, uTexel), 0.0, 1.0));
    vec4 up = texture2D(uPrevField, clamp(vUv + vec2(0.0, uTexel), 0.0, 1.0));

    vec2 avgDisp = (left.xy + right.xy + down.xy + up.xy) * 0.25;
    vec2 avgVel = (left.zw + right.zw + down.zw + up.zw) * 0.25;

    vec2 nextDisp = mix(adv.xy, avgDisp, 0.16);
    vec2 nextVel = mix(adv.zw, avgVel, 0.26);

    // Subtle vorticity confinement so wakes swirl organically instead of bursting radially
    float curl = (right.w - left.w) - (up.z - down.z);
    vec2 curlGrad = vec2(abs(up.w) - abs(down.w), abs(right.z) - abs(left.z));
    float gradLen = length(curlGrad);
    if (gradLen > 0.0005) {
      vec2 vortDir = vec2(curlGrad.y, -curlGrad.x) / gradLen;
      nextVel += vortDir * curl * 0.22 * uDt;
    }

    // Localized fluid cursor impulse (position + direction + speed)
    if (uPointerActive > 0.001) {
      vec2 worldCell = (vUv - 0.5) * (uFieldHalfSpan * 2.0);
      vec2 toCell = worldCell - uPointerPos;
      float distSq = dot(toCell, toCell);
      float radius = 0.34;
      float influence = exp(-distSq / (radius * radius)) * uPointerActive;

      if (influence > 0.002) {
        float speed = length(uPointerVel);
        float clampedSpeed = min(speed, 4.2);
        vec2 moveDir = speed > 0.0005 ? (uPointerVel / speed) : vec2(0.0);
        float dLen = sqrt(max(distSq, 1e-6));
        vec2 radialDir = toCell / dLen;

        // Signed cross product determines swirl chirality around the cursor wake
        float side = toCell.x * moveDir.y - toCell.y * moveDir.x;
        vec2 tangent = vec2(-radialDir.y, radialDir.x) * clamp(side * 3.2, -1.0, 1.0);

        vec2 dragForce = moveDir * clampedSpeed * 0.85;
        vec2 partForce = radialDir * (0.26 + clampedSpeed * 0.24);
        vec2 swirlForce = tangent * (0.18 + clampedSpeed * 0.62);

        nextVel += (dragForce + partForce + swirlForce) * influence * uDt * 8.4;
      }
    }

    // Smooth elastic spring recovery back to zero displacement + viscous damping
    nextVel += -nextDisp * 18.0 * uDt;
    nextVel *= exp(-5.2 * uDt);
    nextDisp += nextVel * uDt;
    nextDisp *= exp(-1.15 * uDt);

    // Keep displacement & velocity bounded so the IEEE CS logo stays recognizable
    float velLen = length(nextVel);
    if (velLen > 3.2) {
      nextVel *= 3.2 / velLen;
    }
    float dispLen = length(nextDisp);
    if (dispLen > 0.48) {
      nextDisp *= 0.48 / dispLen;
    }

    gl_FragColor = vec4(nextDisp, nextVel);
  }
`;

const VERTEX_SHADER = `
  attribute vec3 aColor;
  attribute vec3 aNormal;
  attribute float aSize;
  attribute float aPhase;
  attribute float aIsEmblem;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uPointScale;
  uniform vec2 uLightOffset;
  uniform float uLightBoost;
  uniform float uMotionScale;

  uniform sampler2D uFieldMap;
  uniform float uUseFluidMap;
  uniform float uFieldHalfSpan;
  uniform float uFluidMix;

  // Lightweight fallback wake trail (used only when vertex texture / float FBO is unavailable)
  uniform vec4 uWakePos[${WAKE_NODE_COUNT}];
  uniform vec4 uWakeVel[${WAKE_NODE_COUNT}];

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vec3 worldNormal = normalize(mat3(modelMatrix) * aNormal);
    vec3 viewDir = normalize(cameraPosition - worldPos.xyz);

    vec2 fluidDisp = vec2(0.0);
    vec2 fluidVel = vec2(0.0);

    if (uFluidMix > 0.001) {
      if (uUseFluidMap > 0.5) {
        vec2 fieldUv = clamp(worldPos.xy / (uFieldHalfSpan * 2.0) + 0.5, 0.004, 0.996);
        vec4 sampled = texture2D(uFieldMap, fieldUv);
        fluidDisp = sampled.xy;
        fluidVel = sampled.zw;
      } else {
        for (int i = 0; i < ${WAKE_NODE_COUNT}; i++) {
          float energy = uWakeVel[i].z;
          if (energy > 0.002) {
            vec2 toP = worldPos.xy - uWakePos[i].xy;
            float distSq = dot(toP, toP);
            float r = 0.36 + (1.0 - energy) * 0.14;
            float inf = exp(-distSq / (r * r)) * energy;
            vec2 wVel = uWakeVel[i].xy;
            float sp = length(wVel);
            vec2 dir = sp > 0.001 ? wVel / sp : vec2(0.0);
            vec2 rad = distSq > 1e-5 ? normalize(toP) : vec2(0.0, 1.0);
            float side = toP.x * dir.y - toP.y * dir.x;
            vec2 tang = vec2(-rad.y, rad.x) * clamp(side * 2.8, -1.0, 1.0);
            vec2 d = (dir * min(sp, 3.2) * 0.14 + rad * 0.09 + tang * (0.06 + min(sp, 3.2) * 0.11)) * inf;
            fluidDisp += d;
            fluidVel += wVel * inf;
          }
        }
        float dLen = length(fluidDisp);
        if (dLen > 0.44) fluidDisp *= 0.44 / dLen;
      }
    }

    float dispMag = length(fluidDisp);
    float velMag = length(fluidVel);
    float facing = max(dot(worldNormal, viewDir), 0.0);
    float layerWeight = mix(0.68, 1.0, max(facing, aIsEmblem * 0.45));

    // Subtle organic idle motion without destabilizing silhouette
    float idleX = sin(uTime * 1.15 + aPhase + position.y * 2.5) * 0.0055 * uMotionScale;
    float idleY = cos(uTime * 0.95 + aPhase * 1.25 + position.x * 2.5) * 0.0055 * uMotionScale;

    worldPos.x += fluidDisp.x * layerWeight * uFluidMix + idleX;
    worldPos.y += fluidDisp.y * layerWeight * uFluidMix + idleY;
    worldPos.z += (dispMag * 0.38 + min(velMag, 2.5) * 0.03) * sign(worldNormal.z + 0.001) * uFluidMix;

    vec3 lightDir = normalize(vec3(
      0.38 + uLightOffset.x * 0.55,
      0.48 + uLightOffset.y * 0.55,
      0.84
    ));

    float diff = max(dot(worldNormal, lightDir), 0.0);
    float rim = pow(1.0 - abs(dot(worldNormal, viewDir)), 2.2);

    float shimmer = 1.0 + sin(uTime * 1.35 + aPhase) * 0.065 * uMotionScale;
    float motionLift = 1.0 + clamp(dispMag * 0.34 + velMag * 0.05, 0.0, 0.2) * uFluidMix;

    float shade = (0.44 + diff * (0.62 + uLightBoost * 0.25) + rim * 0.34) * shimmer * motionLift;
    // Preserve clear contrast on white glyph while subtly shading back-facing layers
    float minFloor = mix(0.32, 0.54, aIsEmblem);
    float depthShade = max(minFloor, mix(0.42, 1.0, facing) * shade);

    vColor = aColor * depthShade;
    vColor += vec3(0.949, 0.549, 0.157) * rim * (0.24 + uLightBoost * 0.3) * (1.0 - aIsEmblem * 0.65);

    vAlpha = mix(0.76, 0.98, facing) * mix(0.88, 1.0, aIsEmblem);

    vec4 mvPosition = viewMatrix * worldPos;
    gl_Position = projectionMatrix * mvPosition;

    float sizePulse = 1.0 + clamp(dispMag * 0.25 + velMag * 0.04, 0.0, 0.22) * uFluidMix;
    gl_PointSize = aSize * sizePulse * uPointScale * uPixelRatio * (5.2 / max(1.0, -mvPosition.z));
  }
`;

const FRAGMENT_SHADER = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    float core = smoothstep(0.30, 0.04, d);
    float halo = smoothstep(0.50, 0.12, d) * 0.44;
    float alpha = (core + halo) * vAlpha;
    if (alpha < 0.06) discard;

    vec3 outColor = vColor * (1.0 + 0.14 * core);
    gl_FragColor = vec4(outColor, clamp(alpha, 0.0, 1.0));
  }
`;

export function IeeeParticleLogo({isActive}: IeeeParticleLogoProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(isActive);
  activeRef.current = isActive;
  const resumeLoopRef = useRef<(() => void) | null>(null);

  const [fallbackReady, setFallbackReady] = useState(false);

  useEffect(() => {
    if (isActive) {
      resumeLoopRef.current?.();
    }
  }, [isActive]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;
    let syncTimerId = 0;
    let inViewport = true;

    const isSoftwareGl = detectSoftwareGl();
    const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const isNarrowMobile = window.innerWidth < 768;
    const lowCores =
      typeof navigator !== 'undefined' &&
      typeof navigator.hardwareConcurrency === 'number' &&
      navigator.hardwareConcurrency <= 4;
    const densityScale = isSoftwareGl || isNarrowMobile || lowCores ? 0.65 : 1.0;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackReady(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    const maxPr = isNarrowMobile ? 1.75 : 2;
    const pixelRatio = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, maxPr);
    renderer.setPixelRatio(pixelRatio);

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);

    // Check GPU support for ping-pong HalfFloat fluid FBO + vertex texture fetch
    const hasVertexTextures = renderer.capabilities.maxVertexTextures > 0;
    const hasFloatRender =
      renderer.capabilities.isWebGL2
        ? Boolean(
            renderer.extensions.get('EXT_color_buffer_float') ||
              renderer.extensions.get('EXT_color_buffer_half_float'),
          )
        : Boolean(
            renderer.extensions.get('EXT_color_buffer_half_float') &&
              renderer.extensions.get('OES_texture_half_float_linear'),
          );

    let useFluidMap = hasVertexTextures && hasFloatRender;
    let simTargets: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget] | null = null;
    let simScene: THREE.Scene | null = null;
    let simCamera: THREE.OrthographicCamera | null = null;
    let simGeometry: THREE.PlaneGeometry | null = null;
    let simMaterial: THREE.ShaderMaterial | null = null;
    let simQuad: THREE.Mesh | null = null;
    let simIndex = 0;

    // Fallback dummy 1x1 texture when FBO mode is inactive
    const dummyData = new Uint8Array([0, 0, 0, 0]);
    const dummyTexture = new THREE.DataTexture(dummyData, 1, 1);
    dummyTexture.needsUpdate = true;

    if (useFluidMap) {
      try {
        const rtOpts: THREE.RenderTargetOptions = {
          type: THREE.HalfFloatType,
          format: THREE.RGBAFormat,
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
          wrapS: THREE.ClampToEdgeWrapping,
          wrapT: THREE.ClampToEdgeWrapping,
          depthBuffer: false,
          stencilBuffer: false,
        };
        const rtA = new THREE.WebGLRenderTarget(SIM_RES, SIM_RES, rtOpts);
        const rtB = new THREE.WebGLRenderTarget(SIM_RES, SIM_RES, rtOpts);

        // Bind and clear FBO before verifying completeness
        renderer.setRenderTarget(rtA);
        renderer.clear();
        const gl = renderer.getContext();
        const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
        renderer.setRenderTarget(rtB);
        renderer.clear();
        renderer.setRenderTarget(null);

        if (status === gl.FRAMEBUFFER_COMPLETE) {
          simTargets = [rtA, rtB];
          simScene = new THREE.Scene();
          simCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
          simGeometry = new THREE.PlaneGeometry(2, 2);
          simMaterial = new THREE.ShaderMaterial({
            uniforms: {
              uPrevField: {value: rtA.texture},
              uDt: {value: 0.016},
              uTexel: {value: 1 / SIM_RES},
              uFieldHalfSpan: {value: FIELD_HALF_SPAN},
              uPointerPos: {value: new THREE.Vector2(0, 0)},
              uPointerVel: {value: new THREE.Vector2(0, 0)},
              uPointerActive: {value: 0},
            },
            vertexShader: SIM_VERTEX_SHADER,
            fragmentShader: SIM_FRAGMENT_SHADER,
            depthTest: false,
            depthWrite: false,
          });
          simQuad = new THREE.Mesh(simGeometry, simMaterial);
          simScene.add(simQuad);
        } else {
          rtA.dispose();
          rtB.dispose();
          useFluidMap = false;
        }
      } catch {
        useFluidMap = false;
      }
    }

    const wakePositions = Array.from({length: WAKE_NODE_COUNT}, () => new THREE.Vector4(0, 0, 0, 0));
    const wakeVelocities = Array.from({length: WAKE_NODE_COUNT}, () => new THREE.Vector4(0, 0, 0, 0));
    let wakeWriteIdx = 0;

    const uniforms = {
      uTime: {value: 0},
      uPixelRatio: {value: pixelRatio},
      uPointScale: {value: 4.4},
      uLightOffset: {value: new THREE.Vector2(0, 0)},
      uLightBoost: {value: 0},
      uMotionScale: {value: reducedMotionMq.matches ? 0 : 1},
      uFieldMap: {value: simTargets ? simTargets[0].texture : dummyTexture},
      uUseFluidMap: {value: useFluidMap ? 1 : 0},
      uFieldHalfSpan: {value: FIELD_HALF_SPAN},
      uFluidMix: {value: reducedMotionMq.matches ? 0 : 1},
      uWakePos: {value: wakePositions},
      uWakeVel: {value: wakeVelocities},
    };

    let geometry: THREE.BufferGeometry | null = null;
    let material: THREE.ShaderMaterial | null = null;
    let points: THREE.Points | null = null;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(240, Math.round(rect.width));
      const height = Math.max(240, Math.round(rect.height));
      const aspect = width / height;

      camera.aspect = aspect;
      const baseZ = 4.25;
      camera.position.set(0, 0, aspect < 1 ? baseZ / Math.max(0.76, aspect * 0.92) : baseZ);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();

      const nextPrCap = window.innerWidth < 768 ? 1.75 : 2;
      const nextPr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, nextPrCap);
      renderer.setPixelRatio(nextPr);
      renderer.setSize(width, height, false);
      uniforms.uPixelRatio.value = nextPr;
      const minDim = Math.min(width, height);
      uniforms.uPointScale.value = THREE.MathUtils.clamp(minDim * 0.0058, 2.0, 2.95);
      if (reducedMotionMq.matches && points) {
        renderer.render(scene, camera);
      }
    };

    updateSize();

    const targetLightOffset = new THREE.Vector2(0, 0);
    let targetLightBoost = 0;

    // Fluid cursor interaction state (restricted to the logo's visual bounds)
    const targetPointerWorld = new THREE.Vector2(0, 0);
    const pointerWorld = new THREE.Vector2(0, 0);
    const prevPointerWorld = new THREE.Vector2(0, 0);
    const pointerVel = new THREE.Vector2(0, 0);
    let hasPrevPointer = false;
    let pointerInsideLogo = false;
    let pointerActiveSmooth = 0;
    let wakeAccumDist = 0;

    const updatePointerFromClient = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((clientY - rect.top) / rect.height) * 2 - 1);

      targetLightOffset.set(
        THREE.MathUtils.clamp(nx, -1, 1),
        THREE.MathUtils.clamp(ny, -1, 1),
      );

      _ndc.set(nx, ny);
      _raycaster.setFromCamera(_ndc, camera);

      if (_raycaster.ray.intersectPlane(_hitPlane, _planeHit)) {
        const distFromLogoCenter = Math.hypot(_planeHit.x, _planeHit.y);
        if (distFromLogoCenter <= 1.38) {
          if (!hasPrevPointer) {
            pointerWorld.set(_planeHit.x, _planeHit.y);
            prevPointerWorld.set(_planeHit.x, _planeHit.y);
            hasPrevPointer = true;
          }
          targetPointerWorld.set(_planeHit.x, _planeHit.y);
          pointerInsideLogo = true;
          targetLightBoost = 0.65;
          return;
        }
      }

      pointerInsideLogo = false;
      hasPrevPointer = false;
      targetLightBoost = 0;
    };

    const resetPointerInteraction = () => {
      pointerInsideLogo = false;
      hasPrevPointer = false;
      targetLightOffset.set(0, 0);
      targetLightBoost = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return; // Handled cleanly via passive touch listeners
      updatePointerFromClient(e.clientX, e.clientY);
    };

    const onPointerLeave = () => {
      resetPointerInteraction();
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        const t = e.touches[0];
        updatePointerFromClient(t.clientX, t.clientY);
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        const t = e.touches[0];
        updatePointerFromClient(t.clientX, t.clientY);
      }
    };

    const onTouchEnd = () => {
      resetPointerInteraction();
    };

    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerleave', onPointerLeave);
    container.addEventListener('touchstart', onTouchStart, {passive: true});
    container.addEventListener('touchmove', onTouchMove, {passive: true});
    container.addEventListener('touchend', onTouchEnd);
    container.addEventListener('touchcancel', onTouchEnd);

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);
    window.addEventListener('resize', updateSize);

    let lastTime = performance.now();
    let elapsed = 0;
    let rotationY = reducedMotionMq.matches ? 0.34 : 0;

    const afterSoftwareDraw = (cb: () => void) => {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (gl && typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) return;
            const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (state === gl.UNSIGNALED) {
              syncTimerId = window.setTimeout(poll, 5);
            } else {
              if (sync) gl.deleteSync(sync);
              syncTimerId = window.setTimeout(cb, 60);
            }
          };
          syncTimerId = window.setTimeout(poll, 5);
          return;
        }
      } catch {
        // Fallback timeout
      }
      syncTimerId = window.setTimeout(cb, 60);
    };

    const renderFrameOnce = () => {
      if (disposed || !points) return;
      renderer.render(scene, camera);
    };

    const tick = () => {
      if (disposed) return;
      if (
        !activeRef.current ||
        document.visibilityState === 'hidden' ||
        !inViewport
      ) {
        rafId = 0;
        return;
      }

      const now = performance.now();
      const rawDt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;
      const dt = Math.max(rawDt, 0.001);

      const isReduced = reducedMotionMq.matches;
      uniforms.uMotionScale.value = isReduced ? 0 : 1;
      uniforms.uFluidMix.value = isReduced ? 0 : 1;

      if (points) {
        if (isReduced) {
          points.rotation.y = 0.34;
          renderer.render(scene, camera);
          rafId = 0;
          return;
        }

        elapsed += dt;
        uniforms.uTime.value = elapsed;
        // Continuous smooth linear self-rotation around own Y-axis (full 360deg in ~14s)
        rotationY = (rotationY + (TWO_PI / ROTATION_PERIOD_SEC) * dt) % TWO_PI;
        points.rotation.y = rotationY;
      }

      // Smooth cursor motion & fluid velocity calculation
      const pointerDamp = 1 - Math.exp(-22 * dt);
      pointerWorld.lerp(targetPointerWorld, pointerDamp);

      if (pointerInsideLogo) {
        const instVx = (pointerWorld.x - prevPointerWorld.x) / dt;
        const instVy = (pointerWorld.y - prevPointerWorld.y) / dt;
        const velDamp = 1 - Math.exp(-18 * dt);
        pointerVel.x += (instVx - pointerVel.x) * velDamp;
        pointerVel.y += (instVy - pointerVel.y) * velDamp;
        prevPointerWorld.copy(pointerWorld);
        pointerActiveSmooth += (1 - pointerActiveSmooth) * (1 - Math.exp(-16 * dt));
      } else {
        pointerVel.multiplyScalar(Math.exp(-9 * dt));
        pointerActiveSmooth += (0 - pointerActiveSmooth) * (1 - Math.exp(-10 * dt));
      }

      if (useFluidMap && simTargets && simScene && simCamera && simMaterial) {
        const readTarget = simTargets[simIndex];
        const writeTarget = simTargets[1 - simIndex];

        simMaterial.uniforms.uPrevField.value = readTarget.texture;
        simMaterial.uniforms.uDt.value = Math.min(dt, 0.025);
        simMaterial.uniforms.uPointerPos.value.copy(pointerWorld);
        simMaterial.uniforms.uPointerVel.value.copy(pointerVel);
        simMaterial.uniforms.uPointerActive.value = pointerActiveSmooth;

        renderer.setRenderTarget(writeTarget);
        renderer.render(simScene, simCamera);
        renderer.setRenderTarget(null);

        uniforms.uFieldMap.value = writeTarget.texture;
        simIndex = 1 - simIndex;
      } else {
        // Lightweight fallback wake trail update
        const stepSpeed = Math.hypot(pointerVel.x, pointerVel.y);
        if (pointerInsideLogo) {
          wakeAccumDist += stepSpeed * dt;
          if (wakeAccumDist >= 0.028 || stepSpeed < 0.05) {
            wakeAccumDist = 0;
            wakePositions[wakeWriteIdx].set(pointerWorld.x, pointerWorld.y, 0, 0);
            wakeVelocities[wakeWriteIdx].set(pointerVel.x, pointerVel.y, 1.0, 0);
            wakeWriteIdx = (wakeWriteIdx + 1) % WAKE_NODE_COUNT;
          }
        }
        const decay = Math.exp(-2.4 * dt);
        for (let i = 0; i < WAKE_NODE_COUNT; i++) {
          wakeVelocities[i].z *= decay;
        }
      }

      const damp = 1 - Math.exp(-6 * dt);
      uniforms.uLightOffset.value.lerp(targetLightOffset, damp);
      uniforms.uLightBoost.value += (targetLightBoost - uniforms.uLightBoost.value) * damp;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterSoftwareDraw(tick);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    const startLoop = () => {
      if (
        disposed ||
        !activeRef.current ||
        document.visibilityState === 'hidden' ||
        !inViewport
      ) {
        return;
      }
      if (reducedMotionMq.matches) {
        renderFrameOnce();
        return;
      }
      if (rafId || syncTimerId) return;
      lastTime = performance.now();
      tick();
    };

    const stopLoop = () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(syncTimerId);
      rafId = 0;
      syncTimerId = 0;
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        stopLoop();
      } else {
        startLoop();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const onReducedMotionChange = () => {
      stopLoop();
      startLoop();
    };
    reducedMotionMq.addEventListener('change', onReducedMotionChange);

    const io = new IntersectionObserver(
      (entries) => {
        inViewport = entries.some((entry) => entry.isIntersecting);
        if (inViewport) {
          startLoop();
        } else {
          stopLoop();
        }
      },
      {threshold: 0.02},
    );
    io.observe(container);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      stopLoop();
      setFallbackReady(true);
    };

    const handleContextRestored = () => {
      setFallbackReady(false);
      startLoop();
    };

    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    const img = new Image();
    img.onload = () => {
      if (disposed) return;
      const buffers = buildLogoParticleBuffers(img, densityScale);

      geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(buffers.positions, 3));
      geometry.setAttribute('aColor', new THREE.BufferAttribute(buffers.colors, 3));
      geometry.setAttribute('aNormal', new THREE.BufferAttribute(buffers.normals, 3));
      geometry.setAttribute('aSize', new THREE.BufferAttribute(buffers.sizes, 1));
      geometry.setAttribute('aPhase', new THREE.BufferAttribute(buffers.phases, 1));
      geometry.setAttribute('aIsEmblem', new THREE.BufferAttribute(buffers.emblemFlags, 1));
      geometry.computeBoundingSphere();

      material = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: true,
        depthTest: true,
        depthWrite: true,
        blending: THREE.NormalBlending,
      });

      points = new THREE.Points(geometry, material);
      points.frustumCulled = false;
      points.rotation.y = rotationY;
      scene.add(points);

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
      startLoop();
    };
    img.onerror = () => {
      if (!disposed) {
        setFallbackReady(true);
      }
    };
    img.src = LOGO_SRC;

    resumeLoopRef.current = () => {
      if (points && !rafId && !syncTimerId) {
        startLoop();
      }
    };

    return () => {
      disposed = true;
      resumeLoopRef.current = null;
      stopLoop();
      io.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateSize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      reducedMotionMq.removeEventListener('change', onReducedMotionChange);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      container.removeEventListener('touchstart', onTouchStart);
      container.removeEventListener('touchmove', onTouchMove);
      container.removeEventListener('touchend', onTouchEnd);
      container.removeEventListener('touchcancel', onTouchEnd);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);

      if (points) scene.remove(points);
      geometry?.dispose();
      material?.dispose();

      if (simQuad && simScene) simScene.remove(simQuad);
      simGeometry?.dispose();
      simMaterial?.dispose();
      simTargets?.[0].dispose();
      simTargets?.[1].dispose();
      dummyTexture.dispose();

      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="hero-particle-stage"
      role="img"
      aria-label="Interactive 3D particle sculpture of the IEEE Computer Society logo"
    >
      <div className="hero-particle-glow" aria-hidden="true" />
      {fallbackReady && (
        <img
          src={LOGO_SRC}
          alt="IEEE Computer Society logo"
          width={175}
          height={160}
          className="hero-particle-fallback"
        />
      )}
    </div>
  );
}
