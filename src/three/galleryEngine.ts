import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {COMING_SOON_FRAMES, type UpcomingEvent} from '../data/events';

export interface CameraPose {
  th: number;
  r: number;
  yaw: number;
  y: number;
  pitch: number;
}

export interface EventSlot {
  id: string;
  eventIndex: number;
  wall: 'outer' | 'inner';
  angle: number;
  mesh: THREE.Mesh;
  group: THREE.Group;
}

export interface ScreenRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface GalleryCallbacks {
  onReady: () => void;
  onFocusChange: (focused: EventSlot | null) => void;
  onOpenEvent: (eventIndex: number, rect: ScreenRect) => void;
  onPillUpdate: (pill: {
    visible: boolean;
    x: number;
    y: number;
    clickable: boolean;
  }) => void;
  onHoverFrameChange: (hovering: boolean) => void;
  onDragChange: (dragging: boolean) => void;
}

const R_OUTER = 18;
const R_INNER = 12.2;
const CARPET_INSET = 0.42;
const WALL_H = 6.2;
const PW = 1.36;
const PH = (1.36 * 763) / 567;
const PY = 1.95;
const STEP_ANGLE = (2 * Math.PI) / 24;
const SMALL_SCREEN_QUERY =
  '(max-width: 819px), (orientation: portrait) and (max-width: 1100px), (orientation: landscape) and (max-height: 500px)';

const _dir = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _corner = new THREE.Vector3();
const _ndc = new THREE.Vector2();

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

/**
 * Subtle cinema-hall upholstered acoustic panel wall texture in refined #1E2024 charcoal.
 * Vertical acoustic bays repeat cleanly without seams and align with EMPTY_LOOP_SPAN.
 */
function createCinemaAcousticWallTexture(
  horizontalRepeats: number,
  maxAniso: number,
): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Base #1E2024 charcoal wall color
  ctx.fillStyle = '#1E2024';
  ctx.fillRect(0, 0, w, h);

  const panelsPerTile = 4;
  const panelW = w / panelsPerTile;

  // Fine upholstered acoustic micro-slat vertical ribbing & woven textile grain
  for (let p = 0; p < panelsPerTile; p++) {
    const x0 = p * panelW;

    // Subtle interior acoustic slat micro-relief
    for (let sx = 4; sx < panelW - 3; sx += 4) {
      ctx.fillStyle = sx % 8 === 0 ? 'rgba(255, 255, 255, 0.018)' : 'rgba(18, 20, 24, 0.14)';
      ctx.fillRect(x0 + sx, 0, 1.5, h);
    }

    // Subtle horizontal acoustic fabric weave lines
    for (let sy = 4; sy < h; sy += 6) {
      ctx.fillStyle = sy % 12 === 0 ? 'rgba(255, 255, 255, 0.012)' : 'rgba(18, 20, 24, 0.08)';
      ctx.fillRect(x0 + 3, sy, panelW - 6, 1);
    }

    // Recessed acoustic shadow reveal seam between architectural bays
    const seamGrad = ctx.createLinearGradient(x0, 0, x0 + 6, 0);
    seamGrad.addColorStop(0, 'rgba(18, 20, 24, 0.62)');
    seamGrad.addColorStop(0.45, 'rgba(21, 23, 28, 0.44)');
    seamGrad.addColorStop(0.7, 'rgba(54, 58, 66, 0.22)');
    seamGrad.addColorStop(1, 'rgba(30, 32, 36, 0)');
    ctx.fillStyle = seamGrad;
    ctx.fillRect(x0, 0, 6, h);

    // Opposite right edge soft bevel shadow
    ctx.fillStyle = 'rgba(18, 20, 24, 0.3)';
    ctx.fillRect(x0 + panelW - 2, 0, 2, h);
  }

  // Subtle architectural dado line at ~14% height above floor (no ceiling shadow!)
  const dadoY = Math.round(h * 0.86);
  ctx.fillStyle = 'rgba(18, 20, 24, 0.38)';
  ctx.fillRect(0, dadoY, w, 2);
  ctx.fillStyle = 'rgba(60, 64, 72, 0.18)';
  ctx.fillRect(0, dadoY + 2, w, 1);

  // Subtle floor baseboard plinth matching charcoal walls
  const plinthGrad = ctx.createLinearGradient(0, h - 18, 0, h);
  plinthGrad.addColorStop(0, 'rgba(24, 26, 30, 0)');
  plinthGrad.addColorStop(1, 'rgba(20, 22, 26, 0.38)');
  ctx.fillStyle = plinthGrad;
  ctx.fillRect(0, h - 18, w, 18);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(horizontalRepeats, 1);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function createBorderedCarpetTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 2048;
  const half = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Soft charcoal architectural perimeter floor beside #1E2024 acoustic walls
  ctx.fillStyle = '#181A1E';
  ctx.fillRect(0, 0, size, size);

  const pxPerMeter = half / R_OUTER;
  const rInnerCarpet = (R_INNER + CARPET_INSET) * pxPerMeter;
  const rOuterCarpet = (R_OUTER - CARPET_INSET) * pxPerMeter;

  // Tailored deep midnight-navy cinema carpet runner with subtle center-lit sheen
  const carpetGrad = ctx.createRadialGradient(
    half,
    half,
    rInnerCarpet,
    half,
    half,
    rOuterCarpet,
  );
  carpetGrad.addColorStop(0, '#0E1626');
  carpetGrad.addColorStop(0.16, '#0F1A2E');
  carpetGrad.addColorStop(0.5, '#13203A');
  carpetGrad.addColorStop(0.84, '#0F1A2E');
  carpetGrad.addColorStop(1, '#0E1626');

  ctx.save();
  ctx.beginPath();
  ctx.arc(half, half, rOuterCarpet, 0, Math.PI * 2);
  ctx.arc(half, half, rInnerCarpet, 0, Math.PI * 2, true);
  ctx.clip();

  ctx.fillStyle = carpetGrad;
  ctx.fillRect(0, 0, size, size);

  // Rotationally symmetric woven carpet pile bands (seamless across any loop wrap)
  const carpetSpan = rOuterCarpet - rInnerCarpet;
  const bandCount = 64;
  for (let i = 1; i < bandCount; i++) {
    const t = i / bandCount;
    const bandRadius = rInnerCarpet + t * carpetSpan;
    ctx.beginPath();
    ctx.arc(half, half, bandRadius, 0, Math.PI * 2);
    ctx.strokeStyle =
      i % 2 === 0 ? 'rgba(255, 255, 255, 0.02)' : 'rgba(4, 7, 15, 0.07)';
    ctx.lineWidth = carpetSpan / (bandCount * 1.45);
    ctx.stroke();
  }
  ctx.restore();

  // Tailored double border trim framing the carpet inside the lighting rails
  const strokeRing = (radius: number, color: string, width: number) => {
    ctx.beginPath();
    ctx.arc(half, half, radius, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  };

  // Outer carpet border trim
  strokeRing(rOuterCarpet - 3, '#0B101B', 6);
  strokeRing(rOuterCarpet - 12, '#1A2742', 11);
  strokeRing(rOuterCarpet - 19, 'rgba(214, 174, 102, 0.42)', 2.5);

  // Inner carpet border trim
  strokeRing(rInnerCarpet + 3, '#0B101B', 6);
  strokeRing(rInnerCarpet + 12, '#1A2742', 11);
  strokeRing(rInnerCarpet + 19, 'rgba(214, 174, 102, 0.42)', 2.5);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Radial falloff alpha texture for the continuous white carpet lighting rail spill
 * and soft floor reflection along both sides of the corridor.
 */
function createRailFloorSpillTexture(side: 'inner' | 'outer'): THREE.CanvasTexture {
  const size = 2048;
  const half = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const pxPerMeter = half / R_OUTER;
  const rRail =
    side === 'inner'
      ? (R_INNER + CARPET_INSET - 0.015) * pxPerMeter
      : (R_OUTER - CARPET_INSET + 0.015) * pxPerMeter;
  const rInnerSpan = Math.max(10, rRail - 1.15 * pxPerMeter);
  const rOuterSpan = Math.min(half, rRail + 1.15 * pxPerMeter);

  const grad = ctx.createRadialGradient(
    half,
    half,
    rInnerSpan,
    half,
    half,
    rOuterSpan,
  );
  const railStop = (rRail - rInnerSpan) / (rOuterSpan - rInnerSpan);

  if (side === 'inner') {
    // Subtle spillover onto stone plinth (below railStop) and soft reflection inward onto carpet (above railStop)
    grad.addColorStop(0, 'rgba(244, 247, 252, 0)');
    grad.addColorStop(Math.max(0, railStop - 0.14), 'rgba(235, 240, 248, 0.05)');
    grad.addColorStop(railStop, 'rgba(248, 250, 255, 0.36)');
    grad.addColorStop(Math.min(1, railStop + 0.09), 'rgba(240, 245, 252, 0.17)');
    grad.addColorStop(Math.min(1, railStop + 0.28), 'rgba(226, 234, 246, 0.065)');
    grad.addColorStop(1, 'rgba(220, 228, 242, 0)');
  } else {
    // Reflection inward onto carpet (below railStop) and subtle spillover onto outer stone (above railStop)
    grad.addColorStop(0, 'rgba(220, 228, 242, 0)');
    grad.addColorStop(Math.max(0, railStop - 0.28), 'rgba(226, 234, 246, 0.065)');
    grad.addColorStop(Math.max(0, railStop - 0.09), 'rgba(240, 245, 252, 0.17)');
    grad.addColorStop(railStop, 'rgba(248, 250, 255, 0.36)');
    grad.addColorStop(Math.min(1, railStop + 0.14), 'rgba(235, 240, 248, 0.05)');
    grad.addColorStop(1, 'rgba(244, 247, 252, 0)');
  }

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(half, half, rOuterSpan, 0, Math.PI * 2);
  ctx.arc(half, half, rInnerSpan, 0, Math.PI * 2, true);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function createWallBaseGrazingTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(240, 244, 250, 0)');
  grad.addColorStop(0.55, 'rgba(240, 244, 250, 0.035)');
  grad.addColorStop(1, 'rgba(245, 248, 255, 0.11)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 4, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createWarmWashTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.save();
  ctx.translate(128, 195);
  ctx.scale(1, 1.28);
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(255, 218, 138, 0.22)');
  grad.addColorStop(0.4, 'rgba(246, 198, 102, 0.11)');
  grad.addColorStop(0.74, 'rgba(236, 180, 82, 0.035)');
  grad.addColorStop(1, 'rgba(236, 180, 82, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(-128, -256, 256, 512);
  ctx.restore();

  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createLinearGradient(0, 0, 0, 512);
  mask.addColorStop(0, 'rgba(0,0,0,0.85)');
  mask.addColorStop(0.42, 'rgba(0,0,0,1)');
  mask.addColorStop(0.78, 'rgba(0,0,0,0.18)');
  mask.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, 256, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createFrameWarmGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 128);
  grad.addColorStop(0, 'rgba(255, 216, 130, 0.3)');
  grad.addColorStop(0.44, 'rgba(242, 188, 92, 0.13)');
  grad.addColorStop(0.78, 'rgba(232, 174, 72, 0.04)');
  grad.addColorStop(1, 'rgba(232, 174, 72, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createCurvedGlowGeometry(
  rr: number,
  sign: number,
  widthScale = 1.75,
  heightScale = 1.6,
): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(widthScale * PW, heightScale * PH, 32, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = sign * (rr - Math.sqrt(Math.max(0, rr * rr - x * x)));
    pos.setZ(i, z);
  }
  pos.needsUpdate = true;
  return geo;
}

function fitCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 3 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}…`;
}

/**
 * Preserves exact existing fonts ("Newsreader" + "DM Mono") for the small
 * captions directly underneath the event frames, rendered in high-contrast
 * gallery ivory/gold ink for the #171717 acoustic walls.
 */
function drawLabelCanvas(
  canvas: HTMLCanvasElement,
  speaker: string,
  title: string,
  meta: string,
) {
  const ctx = canvas.getContext('2d')!;
  const maxTextW = canvas.width - 56;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = '#EAE4D7';
  ctx.globalAlpha = 0.72;
  ctx.font = '500 42px "Newsreader", Georgia, serif';
  ctx.fillText(fitCanvasText(ctx, speaker, maxTextW), 28, 74);

  ctx.fillStyle = '#F7F3EA';
  ctx.globalAlpha = 0.98;
  ctx.font = 'italic 400 54px "Newsreader", Georgia, serif';
  ctx.fillText(fitCanvasText(ctx, title, maxTextW), 28, 148);

  ctx.fillStyle = '#F2A828';
  ctx.globalAlpha = 0.9;
  ctx.font = '500 26px "DM Mono", ui-monospace, monospace';
  ctx.fillText(fitCanvasText(ctx, meta.toUpperCase(), maxTextW), 28, 214);
  ctx.globalAlpha = 1;
}

function drawPosterCanvas(
  canvas: HTMLCanvasElement,
  event: UpcomingEvent,
  isComingSoon: boolean,
  logoImg: HTMLImageElement | null = null,
) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0D182E');
  bg.addColorStop(0.5, '#132445');
  bg.addColorStop(1, '#0D182E');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const halo = ctx.createRadialGradient(
    w * 0.5,
    h * 0.38,
    12,
    w * 0.5,
    h * 0.38,
    w * 0.68,
  );
  halo.addColorStop(0, 'rgba(0, 98, 155, 0.34)');
  halo.addColorStop(0.65, 'rgba(242, 140, 40, 0.08)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(242, 140, 40, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(30, 30, w - 60, h - 60);

  if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
    const logoH = 92;
    const logoW = logoH * (logoImg.naturalWidth / logoImg.naturalHeight);
    ctx.drawImage(logoImg, w * 0.5 - logoW * 0.5, h * 0.165, logoW, logoH);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#9BB8D6';
  ctx.font = '600 18px "Poppins", system-ui, sans-serif';
  ctx.fillText('IEEE COMPUTER SOCIETY', w * 0.5, h * 0.39);
  ctx.fillStyle = '#F28C28';
  ctx.font = '500 15px "Poppins", system-ui, sans-serif';
  ctx.fillText('AL-BALQA APPLIED UNIVERSITY', w * 0.5, h * 0.435);

  if (isComingSoon) {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 66px "Poppins", system-ui, sans-serif';
    ctx.fillText('COMING', w * 0.5, h * 0.57);
    ctx.fillText('SOON', w * 0.5, h * 0.67);

    ctx.fillStyle = '#F28C28';
    ctx.font = '600 18px "Poppins", system-ui, sans-serif';
    ctx.fillText('UPCOMING EVENTS', w * 0.5, h * 0.78);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.76)';
    ctx.font = '500 15px "Poppins", system-ui, sans-serif';
    ctx.fillText('CLICK TO JOIN UPDATES', w * 0.5, h * 0.85);
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 36px "Poppins", system-ui, sans-serif';
    const words = event.title.split(/\s+/);
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (ctx.measureText(next).width > w - 108 && current) {
        lines.push(current);
        current = word;
      } else {
        current = next;
      }
    }
    if (current) lines.push(current);

    let y = h * 0.54;
    for (const line of lines.slice(0, 4)) {
      ctx.fillText(line, w * 0.5, y);
      y += 46;
    }

    ctx.fillStyle = '#F28C28';
    ctx.font = '600 18px "Poppins", system-ui, sans-serif';
    ctx.fillText(event.date.toUpperCase(), w * 0.5, h * 0.82);
  }

  ctx.textAlign = 'left';
}

export class GalleryEngine {
  private container: HTMLElement;
  private events: UpcomingEvent[];
  private isEmptyMode: boolean;
  private callbacks: GalleryCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private maxAniso: number;

  private slots: EventSlot[] = [];
  private frameMeshes: THREE.Mesh[] = [];
  private labelEntries: Array<{
    canvas: HTMLCanvasElement;
    tex: THREE.CanvasTexture;
    speaker: string;
    title: string;
    meta: string;
  }> = [];
  private posterEntries: Array<{
    canvas: HTMLCanvasElement;
    tex: THREE.CanvasTexture;
    event: UpcomingEvent;
  }> = [];

  private disposables: Array<{dispose: () => void}> = [];
  private raycaster = new THREE.Raycaster();

  private pose: CameraPose;
  private walkTargetTh: number;
  private focusedSlot: EventSlot | null = null;
  private hoveredSlot: EventSlot | null = null;

  private glide: {
    active: boolean;
    elapsed: number;
    duration: number;
    from: CameraPose;
    to: CameraPose;
    mode: 'focus' | 'walk' | 'intro';
  } | null = null;

  private introStarted = false;
  private artLoaded = false;
  private fontsReady = false;
  private paused = false;
  private destroyed = false;

  private frameId = 0;
  private lastTime = performance.now();
  private failsafeTimer = 0;

  private pointerDown = false;
  private dragging = false;
  private downX = 0;
  private downY = 0;
  private lastDragX = 0;
  private lastDragY = 0;
  private dragVelocity = 0;
  private lastDragTime = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private lastMoveCheck = 0;

  private smallScreenMq: MediaQueryList;
  private reducedMotionMq: MediaQueryList;
  private eventMaterialsRef: THREE.MeshBasicMaterial[] = [];
  private logoImg: HTMLImageElement | null = null;
  private logoLoaded = false;

  constructor(
    container: HTMLElement,
    events: UpcomingEvent[],
    callbacks: GalleryCallbacks,
  ) {
    this.container = container;
    this.isEmptyMode = events.length === 0;
    this.events = this.isEmptyMode ? COMING_SOON_FRAMES : events;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    this.smallScreenMq = window.matchMedia(SMALL_SCREEN_QUERY);
    this.reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    const canvas = this.renderer.domElement;
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
    this.container.appendChild(canvas);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1e2024);
    this.scene.fog = new THREE.Fog(0x1e2024, 15, 48);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = roomEnv.texture;
    this.disposables.push(roomEnv.texture);
    pmremGenerator.dispose();

    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(w >= h ? 56 : 70, w / h, 0.05, 100);

    this.scene.add(new THREE.HemisphereLight(0xf2f4f8, 0x181a1e, 1.1));
    this.scene.add(new THREE.AmbientLight(0xf6f7fa, 0.45));

    const startWalkTh = this.getWalkOffset();
    this.walkTargetTh = startWalkTh;
    const walkPose = this.getWalkPose(startWalkTh);
    this.pose = {
      th: walkPose.th + 0.16,
      r: walkPose.r - 0.35,
      yaw: walkPose.yaw,
      y: walkPose.y,
      pitch: walkPose.pitch,
    };

    this.buildRoom();
    this.buildFrames();
    this.applyCameraPose(this.pose);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.loadAssets();

    this.lastTime = performance.now();
    this.tick();
  }

  private isPortraitSmall(): boolean {
    return this.smallScreenMq.matches && window.innerHeight > window.innerWidth;
  }

  private isSmallScreen(): boolean {
    return this.smallScreenMq.matches;
  }

  private isReducedMotion(): boolean {
    return this.reducedMotionMq.matches;
  }

  private getWalkOffset(): number {
    return this.isPortraitSmall() ? 0.14 + 0.9 * STEP_ANGLE : 0.14;
  }

  private getWalkPose(th: number): CameraPose {
    if (this.isPortraitSmall()) {
      return {th, r: 15.4, yaw: -0.42, y: 1.9, pitch: -0.1};
    }
    return {th, r: 15.6, yaw: -0.3, y: 1.92, pitch: -0.12};
  }

  private getFocusPose(wall: 'outer' | 'inner', th: number): CameraPose {
    const portrait = this.isPortraitSmall();
    if (wall === 'outer') {
      return {
        th,
        r: R_OUTER - (portrait ? 5.2 : 4.26),
        yaw: Math.PI / 2,
        y: PY - (portrait ? 1.12 : 0.72),
        pitch: 0,
      };
    }
    return {
      th,
      r: R_INNER + (portrait ? 5.2 : 4.26),
      yaw: -Math.PI / 2,
      y: PY - (portrait ? 1.12 : 0.72),
      pitch: 0,
    };
  }

  private buildRoom() {
    // Dark cinema acoustic panel walls (#171717 base, 72 outer / 48 inner architectural bays)
    const outerTex = createCinemaAcousticWallTexture(18, this.maxAniso);
    const outerGeo = new THREE.CylinderGeometry(
      R_OUTER,
      R_OUTER,
      WALL_H,
      160,
      1,
      true,
    );
    const outerMat = new THREE.MeshBasicMaterial({
      map: outerTex,
      side: THREE.BackSide,
    });
    const outerMesh = new THREE.Mesh(outerGeo, outerMat);
    outerMesh.position.y = 3.1;
    this.scene.add(outerMesh);
    this.disposables.push(outerTex, outerGeo, outerMat);

    const innerTex = createCinemaAcousticWallTexture(12, this.maxAniso);
    const innerGeo = new THREE.CylinderGeometry(
      R_INNER,
      R_INNER,
      WALL_H,
      120,
      1,
      true,
    );
    const innerMat = new THREE.MeshBasicMaterial({
      map: innerTex,
      side: THREE.FrontSide,
    });
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);
    innerMesh.position.y = 3.1;
    this.scene.add(innerMesh);
    this.disposables.push(innerTex, innerGeo, innerMat);

    // Dark tailored cinema carpet runner with subtle PBR specular sheen
    const floorTex = createBorderedCarpetTexture(this.maxAniso);
    const floorGeo = new THREE.CircleGeometry(R_OUTER, 160);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.72,
      metalness: 0.08,
      envMapIntensity: 0.24,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    this.scene.add(floorMesh);
    this.disposables.push(floorTex, floorGeo, floorMat);

    // Recessed matte-charcoal aluminum lighting channels physically flanking both carpet edges
    const channelMat = new THREE.MeshStandardMaterial({
      color: 0x22252b,
      metalness: 0.65,
      roughness: 0.38,
      envMapIntensity: 0.55,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const outerChannelGeo = new THREE.RingGeometry(
      R_OUTER - CARPET_INSET - 0.008,
      R_OUTER - CARPET_INSET + 0.048,
      160,
    );
    const outerChannelMesh = new THREE.Mesh(outerChannelGeo, channelMat);
    outerChannelMesh.rotation.x = -Math.PI / 2;
    outerChannelMesh.position.y = 0.004;
    this.scene.add(outerChannelMesh);

    const innerChannelGeo = new THREE.RingGeometry(
      R_INNER + CARPET_INSET - 0.048,
      R_INNER + CARPET_INSET + 0.008,
      120,
    );
    const innerChannelMesh = new THREE.Mesh(innerChannelGeo, channelMat);
    innerChannelMesh.rotation.x = -Math.PI / 2;
    innerChannelMesh.position.y = 0.004;
    this.scene.add(innerChannelMesh);
    this.disposables.push(outerChannelGeo, innerChannelGeo, channelMat);

    // Continuous frosted soft-white architectural diffuser cores inside the channels
    const railLightMat = new THREE.MeshBasicMaterial({
      color: 0xf1f4f9,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const outerRailLightGeo = new THREE.RingGeometry(
      R_OUTER - CARPET_INSET + 0.008,
      R_OUTER - CARPET_INSET + 0.032,
      160,
    );
    const outerRailLightMesh = new THREE.Mesh(outerRailLightGeo, railLightMat);
    outerRailLightMesh.rotation.x = -Math.PI / 2;
    outerRailLightMesh.position.y = 0.007;
    this.scene.add(outerRailLightMesh);

    const innerRailLightGeo = new THREE.RingGeometry(
      R_INNER + CARPET_INSET - 0.032,
      R_INNER + CARPET_INSET - 0.008,
      120,
    );
    const innerRailLightMesh = new THREE.Mesh(innerRailLightGeo, railLightMat);
    innerRailLightMesh.rotation.x = -Math.PI / 2;
    innerRailLightMesh.position.y = 0.007;
    this.scene.add(innerRailLightMesh);
    this.disposables.push(outerRailLightGeo, innerRailLightGeo, railLightMat);

    // Soft architectural white glow & carpet reflection bands along both rails
    const innerSpillTex = createRailFloorSpillTexture('inner');
    const innerSpillGeo = new THREE.CircleGeometry(R_OUTER, 160);
    const innerSpillMat = new THREE.MeshBasicMaterial({
      map: innerSpillTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const innerSpillMesh = new THREE.Mesh(innerSpillGeo, innerSpillMat);
    innerSpillMesh.rotation.x = -Math.PI / 2;
    innerSpillMesh.position.y = 0.009;
    this.scene.add(innerSpillMesh);

    const outerSpillTex = createRailFloorSpillTexture('outer');
    const outerSpillGeo = new THREE.CircleGeometry(R_OUTER, 160);
    const outerSpillMat = new THREE.MeshBasicMaterial({
      map: outerSpillTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const outerSpillMesh = new THREE.Mesh(outerSpillGeo, outerSpillMat);
    outerSpillMesh.rotation.x = -Math.PI / 2;
    outerSpillMesh.position.y = 0.011;
    this.scene.add(outerSpillMesh);
    this.disposables.push(
      innerSpillTex,
      innerSpillGeo,
      innerSpillMat,
      outerSpillTex,
      outerSpillGeo,
      outerSpillMat,
    );

    // Subtle upward wall-base grazing bounce directly above the floor lighting rails
    const grazeTex = createWallBaseGrazingTexture();
    const grazeMatOuter = new THREE.MeshBasicMaterial({
      map: grazeTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
    });
    const grazeOuterGeo = new THREE.CylinderGeometry(
      R_OUTER - 0.012,
      R_OUTER - 0.012,
      0.34,
      160,
      1,
      true,
    );
    const grazeOuterMesh = new THREE.Mesh(grazeOuterGeo, grazeMatOuter);
    grazeOuterMesh.position.y = 0.17;
    this.scene.add(grazeOuterMesh);

    const grazeMatInner = new THREE.MeshBasicMaterial({
      map: grazeTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
    });
    const grazeInnerGeo = new THREE.CylinderGeometry(
      R_INNER + 0.012,
      R_INNER + 0.012,
      0.34,
      120,
      1,
      true,
    );
    const grazeInnerMesh = new THREE.Mesh(grazeInnerGeo, grazeMatInner);
    grazeInnerMesh.position.y = 0.17;
    this.scene.add(grazeInnerMesh);
    this.disposables.push(
      grazeTex,
      grazeOuterGeo,
      grazeMatOuter,
      grazeInnerGeo,
      grazeMatInner,
    );

    // Shadow-free ceiling in exact #1E2024 matching the walls without lighting patterns
    const ceilGeo = new THREE.CircleGeometry(R_OUTER, 160);
    const ceilMat = new THREE.MeshBasicMaterial({
      color: 0x1e2024,
      side: THREE.BackSide,
      fog: false,
    });
    const ceilMesh = new THREE.Mesh(ceilGeo, ceilMat);
    ceilMesh.rotation.x = -Math.PI / 2;
    ceilMesh.position.y = WALL_H;
    this.scene.add(ceilMesh);
    this.disposables.push(ceilGeo, ceilMat);
  }

  private buildFrames() {
    const washTex = createWarmWashTexture();
    const backGlowTex = createFrameWarmGlowTexture();
    const outerWashGeo = createCurvedGlowGeometry(17.98, 1, 1.75, 1.6);
    const innerWashGeo = createCurvedGlowGeometry(12.22, -1, 1.75, 1.6);
    const outerBackGlowGeo = createCurvedGlowGeometry(17.98, 1, 1.56, 1.46);
    const innerBackGlowGeo = createCurvedGlowGeometry(12.22, -1, 1.56, 1.46);
    const frameGeo = new THREE.BoxGeometry(PW + 0.075, PH + 0.075, 0.06);
    const posterGeo = new THREE.PlaneGeometry(PW, PH);
    const labelGeo = new THREE.PlaneGeometry(1.12, (1.12 * 270) / 780);

    const washMat = new THREE.MeshBasicMaterial({
      map: washTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: true,
    });
    const backGlowMat = new THREE.MeshBasicMaterial({
      map: backGlowTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: true,
    });
    const frameMat = new THREE.MeshBasicMaterial({color: 0xf2a828});

    this.disposables.push(
      washTex,
      backGlowTex,
      outerWashGeo,
      innerWashGeo,
      outerBackGlowGeo,
      innerBackGlowGeo,
      frameGeo,
      posterGeo,
      labelGeo,
      washMat,
      backGlowMat,
      frameMat,
    );

    const eventMaterials: THREE.MeshBasicMaterial[] = this.events.map((event) => {
      const canvas = document.createElement('canvas');
      canvas.width = 567;
      canvas.height = 763;
      drawPosterCanvas(canvas, event, this.isEmptyMode, this.logoImg);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = this.maxAniso;
      tex.needsUpdate = true;
      const mat = new THREE.MeshBasicMaterial({map: tex});
      this.posterEntries.push({canvas, tex, event});
      this.disposables.push(tex, mat);
      return mat;
    });

    const labelMaterials: THREE.MeshBasicMaterial[] = this.events.map((event) => {
      const canvas = document.createElement('canvas');
      canvas.width = 780;
      canvas.height = 270;
      const meta = this.isEmptyMode
        ? 'COMING SOON · AL-BALQA APPLIED UNIV.'
        : `${event.date} · ${event.category}`;
      drawLabelCanvas(canvas, event.speaker, event.title, meta);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = this.maxAniso;
      tex.needsUpdate = true;
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
      });
      this.labelEntries.push({
        canvas,
        tex,
        speaker: event.speaker,
        title: event.title,
        meta,
      });
      this.disposables.push(tex, mat);
      return mat;
    });

    const addGroup = (
      id: string,
      wall: 'outer' | 'inner',
      angle: number,
      eventIndex: number,
    ) => {
      const group = new THREE.Group();
      const radius = wall === 'outer' ? 17.98 : 12.22;
      const gx = radius * Math.cos(angle);
      const gz = radius * Math.sin(angle);
      group.position.set(gx, 0, gz);
      if (wall === 'outer') {
        group.lookAt(0, 0, 0);
      } else {
        group.lookAt(2 * gx, 0, 2 * gz);
      }

      // Warm subtle yellowish overhead wash
      const washMesh = new THREE.Mesh(
        wall === 'outer' ? outerWashGeo : innerWashGeo,
        washMat,
      );
      washMesh.position.set(0, PY + 0.25 * PH, 0.005);
      group.add(washMesh);

      // Warm subtle yellowish glow directly behind the frame
      const backGlowMesh = new THREE.Mesh(
        wall === 'outer' ? outerBackGlowGeo : innerBackGlowGeo,
        backGlowMat,
      );
      backGlowMesh.position.set(0, PY, 0.012);
      group.add(backGlowMesh);

      // Frame (#F2A828)
      const frameMesh = new THREE.Mesh(frameGeo, frameMat);
      frameMesh.position.set(0, PY, 0.045);
      group.add(frameMesh);

      // Event poster / Coming Soon canvas
      const posterMesh = new THREE.Mesh(posterGeo, eventMaterials[eventIndex]);
      posterMesh.position.set(0, PY, 0.077);
      group.add(posterMesh);

      // Small caption directly underneath the frame (Newsreader + DM Mono preserved)
      const labelMesh = new THREE.Mesh(labelGeo, labelMaterials[eventIndex]);
      labelMesh.position.set(-PW / 2 + 0.54, PY - PH / 2 - 0.42, 0.02);
      group.add(labelMesh);

      this.scene.add(group);

      const slot: EventSlot = {
        id,
        eventIndex,
        wall,
        angle,
        mesh: posterMesh,
        group,
      };
      posterMesh.userData.slot = slot;
      this.slots.push(slot);
      this.frameMeshes.push(posterMesh);
    };

    const outerCount = Math.max(24, this.events.length);
    const innerCount = Math.max(16, Math.ceil((this.events.length * 2) / 3));
    const innerOffset = Math.max(1, Math.floor(this.events.length / 2));

    for (let s = 0; s < outerCount; s++) {
      addGroup(
        `outer-${s}`,
        'outer',
        (s * 2 * Math.PI) / outerCount,
        this.isEmptyMode ? 0 : s % this.events.length,
      );
    }

    for (let k = 0; k < innerCount; k++) {
      addGroup(
        `inner-${k}`,
        'inner',
        ((k + 0.5) * 2 * Math.PI) / innerCount,
        this.isEmptyMode ? 1 : (k + innerOffset) % this.events.length,
      );
    }

    this.eventMaterialsRef = eventMaterials;
  }

  private loadAssets() {
    const eventsWithPhotos = this.events
      .map((event, index) => ({event, index}))
      .filter(({event}) => Boolean(event.image && event.image.trim().length > 0));

    if (eventsWithPhotos.length === 0) {
      this.artLoaded = true;
    } else {
      let pending = eventsWithPhotos.length;
      const texLoader = new THREE.TextureLoader();
      texLoader.setCrossOrigin('anonymous');

      const markDone = () => {
        pending -= 1;
        if (pending <= 0 && !this.destroyed) {
          this.artLoaded = true;
          this.tryStartIntro();
        }
      };

      for (const {event, index} of eventsWithPhotos) {
        texLoader.load(
          event.image,
          (tex) => {
            if (this.destroyed) {
              tex.dispose();
              return;
            }
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = this.maxAniso;
            tex.needsUpdate = true;
            const mat = this.eventMaterialsRef[index];
            if (mat) {
              const old = mat.map;
              mat.map = tex;
              mat.needsUpdate = true;
              if (old) old.dispose();
            }
            this.disposables.push(tex);
            markDone();
          },
          undefined,
          () => {
            markDone();
          },
        );
      }
    }

    const logoImg = new Image();
    logoImg.onload = () => {
      if (this.destroyed) return;
      this.logoImg = logoImg;
      this.logoLoaded = true;
      for (const p of this.posterEntries) {
        drawPosterCanvas(p.canvas, p.event, this.isEmptyMode, this.logoImg);
        p.tex.needsUpdate = true;
      }
      this.tryStartIntro();
    };
    logoImg.onerror = () => {
      if (!this.destroyed) {
        this.logoLoaded = true;
        this.tryStartIntro();
      }
    };
    logoImg.src = '/assets/aistudio/CS_logo_e79e885a.png';

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (this.destroyed) return;
        for (const entry of this.labelEntries) {
          drawLabelCanvas(entry.canvas, entry.speaker, entry.title, entry.meta);
          entry.tex.needsUpdate = true;
        }
        for (const p of this.posterEntries) {
          drawPosterCanvas(p.canvas, p.event, this.isEmptyMode, this.logoImg);
          p.tex.needsUpdate = true;
        }
        this.fontsReady = true;
        this.tryStartIntro();
      });
    } else {
      this.fontsReady = true;
    }

    this.tryStartIntro();

    this.failsafeTimer = window.setTimeout(() => {
      if (!this.destroyed) {
        this.artLoaded = true;
        this.fontsReady = true;
        this.logoLoaded = true;
        this.tryStartIntro();
      }
    }, 3500);
  }

  private tryStartIntro() {
    if (this.introStarted || !this.artLoaded || !this.fontsReady || !this.logoLoaded) return;
    this.introStarted = true;
    window.clearTimeout(this.failsafeTimer);

    const targetWalk = this.getWalkPose(this.walkTargetTh);
    if (this.isReducedMotion()) {
      this.pose = {...targetWalk};
      this.applyCameraPose(this.pose);
    } else {
      this.glide = {
        active: true,
        elapsed: 0,
        duration: 1.4,
        from: {...this.pose},
        to: targetWalk,
        mode: 'intro',
      };
    }

    this.callbacks.onReady();
  }

  private applyCameraPose(pose: CameraPose) {
    const cosTh = Math.cos(pose.th);
    const sinTh = Math.sin(pose.th);
    this.camera.position.set(pose.r * cosTh, pose.y, pose.r * sinTh);

    const tx = sinTh;
    const tz = -cosTh;
    const nx = cosTh;
    const nz = sinTh;

    const cosYaw = Math.cos(pose.yaw);
    const sinYaw = Math.sin(pose.yaw);

    _dir.set(
      cosYaw * tx + sinYaw * nx,
      0,
      cosYaw * tz + sinYaw * nz,
    );

    _lookTarget.copy(this.camera.position).add(_dir);
    _lookTarget.y += pose.pitch;
    this.camera.lookAt(_lookTarget);
  }

  public getFrameScreenRect(slot: EventSlot): ScreenRect {
    slot.mesh.updateWorldMatrix(true, false);
    const halfW = PW / 2;
    const halfH = PH / 2;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    const corners: [number, number][] = [
      [-halfW, -halfH],
      [halfW, -halfH],
      [halfW, halfH],
      [-halfW, halfH],
    ];

    const vw = window.innerWidth;
    const vh = window.innerHeight;

    for (const [cx, cy] of corners) {
      _corner.set(cx, cy, 0).applyMatrix4(slot.mesh.matrixWorld);
      _corner.project(this.camera);
      const sx = ((_corner.x + 1) * 0.5) * vw;
      const sy = ((1 - _corner.y) * 0.5) * vh;
      if (sx < minX) minX = sx;
      if (sy < minY) minY = sy;
      if (sx > maxX) maxX = sx;
      if (sy > maxY) maxY = sy;
    }

    return {
      left: minX,
      top: minY,
      width: Math.max(1, maxX - minX),
      height: Math.max(1, maxY - minY),
    };
  }

  public focusSlot(slot: EventSlot) {
    const delta = Math.atan2(
      Math.sin(slot.angle - this.pose.th),
      Math.cos(slot.angle - this.pose.th),
    );
    const targetTh = this.pose.th + delta;
    const toPose = this.getFocusPose(slot.wall, targetTh);

    this.focusedSlot = slot;
    this.callbacks.onFocusChange(slot);

    if (this.isReducedMotion()) {
      this.glide = null;
      this.pose = {...toPose};
      this.applyCameraPose(this.pose);
      this.updateFocusedPill();
      return;
    }

    this.glide = {
      active: true,
      elapsed: 0,
      duration: 0.95,
      from: {...this.pose},
      to: toPose,
      mode: 'focus',
    };
  }

  public focusNearestEvent(eventIndex: number) {
    let bestSlot: EventSlot | null = null;
    let bestDist = Infinity;

    for (const slot of this.slots) {
      if (slot.eventIndex !== eventIndex) continue;
      const delta = Math.abs(
        Math.atan2(Math.sin(slot.angle - this.pose.th), Math.cos(slot.angle - this.pose.th)),
      );
      if (delta < bestDist) {
        bestDist = delta;
        bestSlot = slot;
      }
    }

    if (bestSlot) {
      this.focusSlot(bestSlot);
    }
  }

  public stepBack() {
    if (!this.focusedSlot) return;
    this.focusedSlot = null;
    this.callbacks.onFocusChange(null);
    this.callbacks.onPillUpdate({visible: false, x: 0, y: 0, clickable: false});

    const targetTh = this.pose.th + this.getWalkOffset();
    this.walkTargetTh = targetTh;
    const toPose = this.getWalkPose(targetTh);

    if (this.isReducedMotion()) {
      this.glide = null;
      this.pose = {...toPose};
      this.applyCameraPose(this.pose);
      return;
    }

    this.glide = {
      active: true,
      elapsed: 0,
      duration: 0.95,
      from: {...this.pose},
      to: toPose,
      mode: 'walk',
    };
  }

  public stepArrow(direction: 1 | -1) {
    if (this.focusedSlot) {
      this.stepBack();
      return;
    }
    if (this.glide && this.glide.mode === 'walk') {
      this.glide = null;
    }
    const d = this.getWalkOffset();
    this.walkTargetTh =
      (Math.round((this.walkTargetTh - d) / STEP_ANGLE) - direction) * STEP_ANGLE + d;
  }

  public openFocusedEvent() {
    if (!this.focusedSlot) return;
    const rect = this.getFrameScreenRect(this.focusedSlot);
    this.callbacks.onOpenEvent(this.focusedSlot.eventIndex, rect);
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
    if (paused) {
      this.callbacks.onPillUpdate({visible: false, x: 0, y: 0, clickable: false});
      this.callbacks.onHoverFrameChange(false);
    }
  }

  private updateFocusedPill() {
    if (this.paused || !this.focusedSlot) {
      this.callbacks.onPillUpdate({visible: false, x: 0, y: 0, clickable: false});
      return;
    }
    if (this.isSmallScreen()) {
      const rect = this.getFrameScreenRect(this.focusedSlot);
      this.callbacks.onPillUpdate({
        visible: true,
        x: rect.left + rect.width * 0.5,
        y: rect.top + rect.height * 0.55,
        clickable: true,
      });
    } else if (this.hoveredSlot === this.focusedSlot) {
      this.callbacks.onPillUpdate({
        visible: true,
        x: this.lastPointerX,
        y: this.lastPointerY,
        clickable: false,
      });
    } else {
      this.callbacks.onPillUpdate({visible: false, x: 0, y: 0, clickable: false});
    }
  }

  private raycastAt(clientX: number, clientY: number): EventSlot | null {
    _ndc.x = (clientX / window.innerWidth) * 2 - 1;
    _ndc.y = -(clientY / window.innerHeight) * 2 + 1;
    this.raycaster.setFromCamera(_ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.frameMeshes, false);
    if (hits.length > 0) {
      return (hits[0].object.userData.slot as EventSlot) ?? null;
    }
    return null;
  }

  private shiftAngle(offset: number) {
    this.pose.th += offset;
    this.walkTargetTh += offset;
    if (this.glide && this.glide.mode !== 'focus') {
      this.glide.from.th += offset;
      this.glide.to.th += offset;
    }
  }

  private normalizeLoopAngle() {
    if (this.focusedSlot || (this.glide && this.glide.mode === 'focus')) {
      return;
    }
    const twoPi = Math.PI * 2;
    let shift = 0;
    while (this.pose.th + shift < 0) {
      shift += twoPi;
    }
    while (this.pose.th + shift >= twoPi) {
      shift -= twoPi;
    }
    if (shift !== 0) {
      this.shiftAngle(shift);
    }
  }

  private onWheel = (e: WheelEvent) => {
    if (this.paused) return;
    e.preventDefault();
    if (this.focusedSlot) {
      this.stepBack();
    }
    if (this.glide && this.glide.mode === 'intro') {
      this.glide = null;
    }
    const raw =
      Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    const normalized =
      e.deltaMode === 1 ? raw * 33 : e.deltaMode === 2 ? raw * 260 : raw;
    const clamped = Math.max(-240, Math.min(240, normalized));
    this.dragVelocity = 0;
    this.walkTargetTh += -clamped * 0.0019;
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.paused || e.button !== 0) return;
    this.pointerDown = true;
    this.dragging = false;
    this.downX = e.clientX;
    this.downY = e.clientY;
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.dragVelocity = 0;
    this.lastDragTime = performance.now();
  };

  private onPointerMove = (e: PointerEvent) => {
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    if (this.paused) return;

    if (this.pointerDown) {
      const dx = e.clientX - this.downX;
      const dy = e.clientY - this.downY;
      if (!this.dragging && Math.hypot(dx, dy) > 6) {
        this.dragging = true;
        this.callbacks.onDragChange(true);
        this.lastDragX = e.clientX;
        this.lastDragY = e.clientY;
        this.lastDragTime = performance.now();
        if (this.focusedSlot) {
          this.stepBack();
        }
        if (this.glide && this.glide.mode === 'intro') {
          this.glide = null;
        }
      }
      if (this.dragging) {
        const moveX = e.clientX - this.lastDragX;
        const moveY = e.clientY - this.lastDragY;
        this.lastDragX = e.clientX;
        this.lastDragY = e.clientY;

        const delta = Math.abs(moveX) >= Math.abs(moveY) ? moveX : moveY;
        const factor = this.isSmallScreen() ? 0.0042 : 0.0024;
        const dTh = delta * factor;
        this.walkTargetTh += dTh;

        const now = performance.now();
        const dtMs = Math.max(8, now - this.lastDragTime);
        this.lastDragTime = now;
        const instantVel = (dTh * 1000) / dtMs;
        this.dragVelocity = this.dragVelocity * 0.55 + instantVel * 0.45;
        return;
      }
    }

    const now = performance.now();
    if (now - this.lastMoveCheck < 25) {
      if (this.focusedSlot && this.hoveredSlot === this.focusedSlot && !this.isSmallScreen()) {
        this.callbacks.onPillUpdate({
          visible: true,
          x: e.clientX,
          y: e.clientY,
          clickable: false,
        });
      }
      return;
    }
    this.lastMoveCheck = now;

    const hit = this.raycastAt(e.clientX, e.clientY);
    if (hit !== this.hoveredSlot) {
      this.hoveredSlot = hit;
      this.callbacks.onHoverFrameChange(Boolean(hit));
    }
    this.updateFocusedPill();
  };

  private onPointerUp = (e: PointerEvent) => {
    if (!this.pointerDown) return;
    const wasDragging = this.dragging;
    this.pointerDown = false;
    this.dragging = false;
    this.callbacks.onDragChange(false);

    if (this.paused) return;

    if (wasDragging) {
      const staleMs = performance.now() - this.lastDragTime;
      if (!this.isReducedMotion() && staleMs < 90 && Math.abs(this.dragVelocity) > 0.04) {
        const impulse = Math.max(-1.25, Math.min(1.25, this.dragVelocity * 0.28));
        this.walkTargetTh += impulse;
      }
      this.dragVelocity = 0;
      return;
    }

    const hit = this.raycastAt(e.clientX, e.clientY);
    if (hit) {
      if (this.focusedSlot === hit) {
        const rect = this.getFrameScreenRect(hit);
        this.callbacks.onOpenEvent(hit.eventIndex, rect);
      } else {
        this.focusSlot(hit);
      }
    } else if (this.focusedSlot) {
      this.stepBack();
    }
  };

  private onPointerCancel = () => {
    if (!this.pointerDown) return;
    this.pointerDown = false;
    this.dragging = false;
    this.dragVelocity = 0;
    this.callbacks.onDragChange(false);
  };

  private onResize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.fov = w >= h ? 56 : 70;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.setSize(w, h);
    if (!this.glide && !this.focusedSlot) {
      const wp = this.getWalkPose(this.pose.th);
      this.pose.r = wp.r;
      this.pose.yaw = wp.yaw;
      this.pose.y = wp.y;
      this.pose.pitch = wp.pitch;
      this.applyCameraPose(this.pose);
    }
    this.updateFocusedPill();
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
  };

  private handleContextRestored = () => {
    this.lastTime = performance.now();
    this.tick();
  };

  private bindEvents() {
    const dom = this.renderer.domElement;
    dom.addEventListener('wheel', this.onWheel, {passive: false});
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerCancel);
    window.addEventListener('resize', this.onResize);
  }

  private unbindEvents() {
    const dom = this.renderer.domElement;
    dom.removeEventListener('wheel', this.onWheel);
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerCancel);
    window.removeEventListener('resize', this.onResize);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    dom.removeEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private tick = () => {
    if (this.destroyed) return;
    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;

    if (this.glide && this.glide.active) {
      this.glide.elapsed += dt;
      const t = Math.min(1, this.glide.elapsed / this.glide.duration);

      if (this.glide.mode === 'intro') {
        const ease = t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
        this.pose.th = THREE.MathUtils.lerp(this.glide.from.th, this.glide.to.th, ease);
        this.pose.r = THREE.MathUtils.lerp(this.glide.from.r, this.glide.to.r, ease);
        this.pose.yaw = THREE.MathUtils.lerp(this.glide.from.yaw, this.glide.to.yaw, ease);
        this.pose.y = THREE.MathUtils.lerp(this.glide.from.y, this.glide.to.y, ease);
        this.pose.pitch = THREE.MathUtils.lerp(this.glide.from.pitch, this.glide.to.pitch, ease);
      } else {
        const eTh = 1 - Math.pow(1 - t, 4);
        const eYaw = 1 - Math.pow(1 - t, 2);
        const eCubic = 1 - Math.pow(1 - t, 3);
        this.pose.th = THREE.MathUtils.lerp(this.glide.from.th, this.glide.to.th, eTh);
        this.pose.yaw = THREE.MathUtils.lerp(this.glide.from.yaw, this.glide.to.yaw, eYaw);
        this.pose.r = THREE.MathUtils.lerp(this.glide.from.r, this.glide.to.r, eCubic);
        this.pose.y = THREE.MathUtils.lerp(this.glide.from.y, this.glide.to.y, eCubic);
        this.pose.pitch = THREE.MathUtils.lerp(this.glide.from.pitch, this.glide.to.pitch, eCubic);

        if (this.glide.mode === 'walk' && Math.abs(this.walkTargetTh - this.glide.to.th) > 0.0001) {
          this.glide.to.th = this.walkTargetTh;
        }
      }

      if (t >= 1) {
        if (this.glide.mode === 'walk') {
          this.pose.r = this.glide.to.r;
          this.pose.yaw = this.glide.to.yaw;
          this.pose.y = this.glide.to.y;
          this.pose.pitch = this.glide.to.pitch;
          if (Math.abs(this.walkTargetTh - this.glide.to.th) <= 0.0001) {
            this.pose.th = this.glide.to.th;
            this.walkTargetTh = this.pose.th;
          }
        } else {
          this.pose = {...this.glide.to};
          if (this.glide.mode === 'intro') {
            this.walkTargetTh = this.pose.th;
          }
        }
        this.glide = null;
        if (this.focusedSlot) {
          this.updateFocusedPill();
        }
      }
      this.normalizeLoopAngle();
      this.applyCameraPose(this.pose);
      if (this.focusedSlot && this.isSmallScreen()) {
        this.updateFocusedPill();
      }
    } else if (!this.focusedSlot) {
      if (this.isReducedMotion()) {
        this.pose.th = this.walkTargetTh;
      } else {
        const tau = this.dragging ? 0.12 : 0.21;
        const factor = 1 - Math.exp(-dt / tau);
        this.pose.th += (this.walkTargetTh - this.pose.th) * factor;
      }
      this.normalizeLoopAngle();
      const wp = this.getWalkPose(this.pose.th);
      this.pose.r = wp.r;
      this.pose.yaw = wp.yaw;
      this.pose.y = wp.y;
      this.pose.pitch = wp.pitch;
      this.applyCameraPose(this.pose);
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void) {
    try {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (this.destroyed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            this.frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            this.frameId = window.setTimeout(cb, 80);
          }
        };
        this.frameId = window.setTimeout(poll, 5);
        return;
      }
    } catch {
      // Fallback timeout below
    }
    this.frameId = window.setTimeout(cb, 80);
  }

  public dispose() {
    this.destroyed = true;
    window.clearTimeout(this.failsafeTimer);
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.unbindEvents();
    for (const d of this.disposables) {
      d.dispose();
    }
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
