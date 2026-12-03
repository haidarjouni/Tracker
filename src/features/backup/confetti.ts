import { colors, confettiColors, motion } from '@/theme/tokens';

// Backup celebration confetti (settings.md §14.9): random values drawn once, positions in closed form, so one
// clock on the UI thread drives every piece. Coordinates are dp relative to the disc centre.
const C = motion.confetti;

export type Piece = {
  stroke: boolean; // round-capped segment; otherwise a dot
  size: number; // stroke length or dot diameter
  width: number; // stroke width
  color: string;
  x0: number;
  y0: number;
  vx: number; // dp/s
  vy: number;
  rot0: number; // degrees
  spin: number; // degrees/s
  phase: number; // flutter, strokes only
  omega: number; // rad/s
  life: number; // ms
};

export function makePieces(random: () => number, scheme: 'light' | 'dark'): Piece[] {
  const between = ([a, b]: number[]) => a + (b - a) * random();
  const pickColor = () => {
    let r = random();
    for (const [token, weight] of confettiColors[scheme]) {
      if (r < weight) return colors[scheme][token];
      r -= weight;
    }
    return colors[scheme][confettiColors[scheme][0][0]];
  };
  return Array.from({ length: C.count }, (_, i) => {
    const stroke = i < C.strokes;
    const jitter = between(C.sizeJitter);
    const color = pickColor();
    // Uniform point in the spawn disc (hidden behind the check disc).
    const a = 2 * Math.PI * random();
    const d = C.spawnRadius * Math.sqrt(random());
    const dir = 2 * Math.PI * random();
    const speed = between(C.speed);
    const spinSign = random() < 0.5 ? -1 : 1;
    return {
      stroke,
      size: (stroke ? C.strokeLength : C.dotSize) * jitter,
      width: C.strokeWidth * jitter,
      color,
      x0: d * Math.cos(a),
      y0: d * Math.sin(a),
      vx: speed * Math.cos(dir),
      vy: speed * Math.sin(dir) - C.lift,
      rot0: 360 * random(),
      spin: spinSign * between(C.spin),
      phase: 2 * Math.PI * random(),
      omega: between(C.flutter),
      life: between(C.life),
    };
  });
}

export type PieceState = { x: number; y: number; rotation: number; scaleY: number; opacity: number };

// State of one piece `ms` after the burst, written into `out` (the draw loop reuses one object per frame).
// Linear drag k and gravity g: x = x0 + vx(1 - e^-kt)/k ; y = y0 + (vy - g/k)(1 - e^-kt)/k + (g/k)t
export function pieceAt(p: Piece, ms: number, out: PieceState = { x: 0, y: 0, rotation: 0, scaleY: 1, opacity: 0 }) {
  'worklet';
  const t = ms / 1000;
  const k = C.drag;
  const g = C.gravity;
  const f = (1 - Math.exp(-k * t)) / k;
  const left = p.life - ms;
  out.x = p.x0 + p.vx * f;
  out.y = p.y0 + (p.vy - g / k) * f + (g / k) * t;
  out.rotation = p.rot0 + p.spin * t;
  out.scaleY = p.stroke ? Math.cos(p.phase + p.omega * t) : 1;
  out.opacity = left <= 0 ? 0 : Math.min(1, left / C.fadeOut);
  return out;
}
