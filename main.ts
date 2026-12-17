// Sleepy Owl, Crooked Heart
// A tiny owl barista in a cafe apron, one eye half-shut, pours steamed milk
// into a big ceramic mug — and the latte heart comes out hilariously crooked.
// Pure procedural raster art, deterministic, 1024x1024 PNG under 1 MiB.
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const W = 1024, H = 1024;
const px = new Float32Array(W * H * 3);
type RGB = [number, number, number];
const C = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function blend(x: number, y: number, col: RGB, a: number) {
  if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
  const i = (y * W + x) * 3, k = Math.min(1, a);
  px[i] += (col[0] - px[i]) * k; px[i + 1] += (col[1] - px[i + 1]) * k; px[i + 2] += (col[2] - px[i + 2]) * k;
}
function shape(x0: number, y0: number, x1: number, y1: number, sdf: (x: number, y: number) => number, col: RGB | ((x: number, y: number) => RGB), alpha = 1) {
  const xa = Math.max(0, Math.floor(x0)), xb = Math.min(W - 1, Math.ceil(x1));
  const ya = Math.max(0, Math.floor(y0)), yb = Math.min(H - 1, Math.ceil(y1));
  for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
    const d = sdf(x + 0.5, y + 0.5);
    if (d < 1.2) blend(x, y, typeof col === "function" ? col(x, y) : col, alpha * Math.max(0, Math.min(1, 0.5 - d / 1.6)));
  }
}
const circ = (cx: number, cy: number, r: number, col: RGB | ((x: number, y: number) => RGB), a = 1) =>
  shape(cx - r - 2, cy - r - 2, cx + r + 2, cy + r + 2, (x, y) => Math.hypot(x - cx, y - cy) - r, col, a);
const ell = (cx: number, cy: number, rx: number, ry: number, rot: number, col: RGB | ((x: number, y: number) => RGB), a = 1) => {
  const R = Math.max(rx, ry), cs = Math.cos(rot), sn = Math.sin(rot);
  shape(cx - R - 2, cy - R - 2, cx + R + 2, cy + R + 2, (x, y) => {
    const dx = x - cx, dy = y - cy, u = (dx * cs + dy * sn) / rx, v = (-dx * sn + dy * cs) / ry;
    return (Math.hypot(u, v) - 1) * Math.min(rx, ry);
  }, col, a);
};
function rrect(cx: number, cy: number, w: number, h: number, r: number, col: RGB | ((x: number, y: number) => RGB), a = 1, rot = 0) {
  const R = Math.hypot(w, h) / 2, cs = Math.cos(rot), sn = Math.sin(rot);
  shape(cx - R - 2, cy - R - 2, cx + R + 2, cy + R + 2, (x, y) => {
    const dx = x - cx, dy = y - cy;
    const qx = Math.abs(dx * cs + dy * sn) - w / 2 + r, qy = Math.abs(-dx * sn + dy * cs) - h / 2 + r;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
  }, col, a);
}
function seg(x1: number, y1: number, x2: number, y2: number, w: number, col: RGB, a = 1) {
  const r = w / 2;
  shape(Math.min(x1, x2) - r - 2, Math.min(y1, y2) - r - 2, Math.max(x1, x2) + r + 2, Math.max(y1, y2) + r + 2, (x, y) => {
    const vx = x2 - x1, vy = y2 - y1, t = Math.max(0, Math.min(1, ((x - x1) * vx + (y - y1) * vy) / (vx * vx + vy * vy)));
    return Math.hypot(x - x1 - vx * t, y - y1 - vy * t) - r;
  }, col, a);
}
function poly(pts: [number, number][], col: RGB | ((x: number, y: number) => RGB), a = 1) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  shape(Math.min(...xs) - 2, Math.min(...ys) - 2, Math.max(...xs) + 2, Math.max(...ys) + 2, (x, y) => {
    let inside = false, d = 1e9;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      const vx = xj - xi, vy = yj - yi, t = Math.max(0, Math.min(1, ((x - xi) * vx + (y - yi) * vy) / (vx * vx + vy * vy || 1)));
      d = Math.min(d, Math.hypot(x - xi - vx * t, y - yi - vy * t));
    }
    return inside ? -d : d;
  }, col, a);
}
let seed = 1217;
const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
function sparkle(cx: number, cy: number, r: number, col: RGB, a = 1) {
  poly([[cx, cy - r], [cx + r * 0.2, cy - r * 0.2], [cx + r, cy], [cx + r * 0.2, cy + r * 0.2], [cx, cy + r], [cx - r * 0.2, cy + r * 0.2], [cx - r, cy], [cx - r * 0.2, cy - r * 0.2]], col, a);
}
// A heart, optionally squashed flat (latte surface) and skewed crooked.
function heart(cx: number, cy: number, s: number, col: RGB, squash = 1, skew = 0, a = 1) {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 56; i++) {
    const t = (i / 56) * Math.PI * 2;
    let hx = 16 * Math.sin(t) ** 3 / 17;
    let hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17;
    if (hx > 0) hx *= 1 + skew; else hx *= 1 - skew * 0.7;   // one lobe swells
    pts.push([cx + s * hx + s * skew * hy * 0.55, cy + s * hy * squash]);
  }
  poly(pts, col, a);
}
function zzz(cx: number, cy: number, s: number, col: RGB, a: number) {
  seg(cx - s, cy - s, cx + s, cy - s, s * 0.42, col, a);
  seg(cx + s, cy - s, cx - s, cy + s, s * 0.42, col, a);
  seg(cx - s, cy + s, cx + s, cy + s, s * 0.42, col, a);
}

// ---- cozy morning cafe ----
for (let y = 0; y < H; y++) {
  const col = mix(C("#ffe3c2"), C("#f7c491"), y / H);
  for (let x = 0; x < W; x++) { const i = (y * W + x) * 3; px[i] = col[0]; px[i + 1] = col[1]; px[i + 2] = col[2]; }
}
// arched sunrise window, right
rrect(838, 300, 272, 470, 136, (x, y) => mix(C("#fff3cf"), C("#ffb98a"), Math.max(0, Math.min(1, (y - 80) / 450))));
circ(838, 392, 74, C("#ffd94d")); circ(838, 392, 96, C("#ffe98a"), 0.45);
ell(770, 250, 58, 22, 0, C("#ffffff"), 0.85); ell(900, 300, 48, 18, 0, C("#ffffff"), 0.7);
seg(838, 78, 838, 528, 13, C("#8a5a3b")); seg(706, 300, 970, 300, 13, C("#8a5a3b"));
shape(696, 60, 980, 546, (x, y) => {
  const qx = Math.abs(x - 838) - 136 + 136, qy = Math.abs(y - 300) - 235 + 136;
  const d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - 136;
  return Math.abs(d) - 9;
}, C("#8a5a3b"));
// menu board, left (blank chalk squiggles, no fake words)
rrect(150, 252, 216, 300, 18, C("#3d4a42"));
rrect(150, 252, 216, 300, 18, (x, y) => mix(C("#46564c"), C("#35423b"), Math.max(0, Math.min(1, (y - 110) / 290))));
for (let i = 0; i < 5; i++) {
  const yy = 160 + i * 46;
  seg(72, yy, 72 + 90 + (i % 3) * 26, yy, 9, C("#f2ead8"), 0.75);
  circ(216, yy, 9, C("#ffd94d"), 0.9);
}
heart(150, 398, 26, C("#ffb3a0"), 1, 0.15, 0.9);
// hanging lamps
for (const lx of [330, 560]) {
  seg(lx, 0, lx, 92, 7, C("#6b4a2f"));
  poly([[lx - 56, 148], [lx + 56, 148], [lx + 26, 92], [lx - 26, 92]], C("#e86a5e"));
  circ(lx, 162, 20, C("#ffe9a8")); circ(lx, 162, 44, C("#ffe9a8"), 0.35);
}
// counter
rrect(512, 884, 1024, 280, 10, (x, y) => mix(C("#b06a3e"), C("#8a4f2c"), Math.max(0, Math.min(1, (y - 750) / 280))));
rrect(512, 756, 1024, 30, 12, C("#c97e4a"));
ell(400, 958, 270, 40, 0, C("#7a4526"), 0.5);

// ---- the owl (behind the mug, leaning in) ----
const feather = C("#8a5a3b"), featherD = C("#6e452a");
// ruffled ear tufts, sticking out at sleepy angles
poly([[238, 300], [196, 168], [300, 226], [330, 150], [356, 262]], featherD);
poly([[520, 262], [566, 148], [584, 238], [664, 176], [616, 306]], featherD);
// body
ell(412, 580, 238, 302, 0, featherD);
ell(412, 568, 226, 290, 0, (x, y) => mix(C("#a06a42"), C("#7d5230"), Math.max(0, Math.min(1, (y - 290) / 570))));
// scalloped feather rows on the sides
for (let row = 0; row < 5; row++) for (const sx of [216, 608])
  ell(sx + (row % 2) * 14, 520 + row * 66, 34, 24, sx < 412 ? 0.5 : -0.5, C("#6e452a"), 0.55);
// cream face disc (two lobes)
ell(330, 420, 108, 118, -0.12, C("#f7e3c2"));
ell(494, 420, 108, 118, 0.12, C("#f7e3c2"));
ell(412, 492, 92, 84, 0, C("#f7e3c2"));
// belly
ell(412, 716, 150, 158, 0, C("#f2ddba"));
// apron over the belly
poly([[318, 596], [506, 596], [548, 884], [276, 884]], C("#2e7f86"));
poly([[318, 596], [506, 596], [518, 668], [306, 668]], C("#35939b"));
seg(338, 596, 362, 536, 18, C("#2e7f86")); seg(486, 596, 462, 536, 18, C("#2e7f86"));
rrect(412, 602, 196, 24, 12, C("#e86a5e"));
rrect(412, 800, 140, 92, 16, C("#35939b"));
heart(412, 800, 34, C("#ffd94d"), 1, 0.1);
seg(352, 884, 352, 820, 8, C("#256a70")); seg(472, 884, 472, 820, 8, C("#256a70"));
// feet tucked just under the apron hem
ell(338, 892, 40, 14, 0, C("#f4b942")); ell(486, 892, 40, 14, 0, C("#f4b942"));

// eyes: left wide and earnest, right half-shut and sleepy
circ(330, 424, 58, C("#ffffff")); circ(494, 424, 58, C("#ffffff"));
circ(338, 434, 34, C("#3a2a1c")); circ(502, 440, 32, C("#3a2a1c"));
circ(350, 420, 12, C("#ffffff")); circ(512, 428, 10, C("#ffffff"), 0.9);
circ(326, 448, 6, C("#ffffff"), 0.85);
// heavy lid sliding down over the right eye
shape(428, 356, 560, 452, (x, y) => Math.max(Math.hypot(x - 494, y - 424) - 60, y - 430), C("#a06a42"));
seg(440, 432, 548, 424, 13, featherD);
// droopy sleepy brows, sagging at the outer ends
seg(282, 366, 376, 350, 15, featherD); seg(450, 350, 544, 366, 15, featherD);
// tiny beak, slightly open with concentration
poly([[412, 472], [380, 500], [444, 500]], C("#f49a3e"));
poly([[412, 512], [392, 500], [432, 500]], C("#d97f35"));
// blush
ell(268, 512, 34, 20, -0.2, C("#ff9d8a"), 0.8); ell(556, 512, 34, 20, 0.2, C("#ff9d8a"), 0.8);
// stray ruffled feathers on the crown
seg(386, 272, 368, 206, 15, featherD); seg(424, 268, 430, 198, 15, featherD); seg(458, 276, 486, 214, 15, featherD);
circ(368, 202, 13, feather); circ(430, 194, 13, feather); circ(488, 210, 13, feather);
// sleepy Zzz drifting up
zzz(640, 300, 17, C("#7a6fd9"), 0.75);
zzz(692, 236, 24, C("#7a6fd9"), 0.6);
zzz(752, 160, 32, C("#7a6fd9"), 0.45);

// left wing resting on the counter
ell(206, 720, 62, 138, 0.35, featherD);
ell(212, 712, 48, 120, 0.35, C("#7d5230"));
// right wing reaching out, holding the pitcher
seg(596, 640, 700, 556, 74, featherD);
seg(596, 640, 700, 556, 58, C("#7d5230"));

// ---- milk pitcher, tilted mid-pour ----
const pRot = 0.62;
rrect(724, 522, 150, 168, 34, (x, y) => mix(C("#e8eef4"), C("#aebfce"), Math.max(0, Math.min(1, (y - 440) / 180))), 1, pRot);
ell(688, 452, 62, 30, pRot, C("#f7fafc"));            // pitcher mouth
ell(688, 452, 46, 20, pRot, C("#ffffff"));            // milk surface
poly([[748, 440], [830, 502], [740, 522]], C("#c3d2e0")); // spout, stream leaves its tip
seg(748, 452, 822, 500, 10, C("#8fa5ba"));
// handle arc on the wing side of the pitcher
shape(596, 470, 724, 620, (x, y) => Math.max(Math.abs(Math.hypot(x - 664, y - 544) - 46) - 12, x - 672), C("#aebfce"));
ell(712, 560, 30, 52, pRot, C("#ffffff"), 0.5);       // shine
// wing tip gripping the handle
ell(648, 566, 36, 26, 0.6, featherD);
// the careful, wobbling milk stream
for (let i = 0; i <= 34; i++) {
  const t = i / 34;
  circ(812 - t * 96 + Math.sin(t * 9) * 5, 508 + t * 212, 8 - t * 2.5, C("#ffffff"), 0.95);
}
circ(716, 726, 15, C("#ffffff"), 0.9);

// ---- the big mug in the foreground ----
ell(716, 958, 238, 36, 0, C("#7a4526"), 0.55);        // shadow
poly([[528, 724], [904, 724], [872, 952], [560, 952]], C("#d94f43"));
poly([[528, 724], [904, 724], [892, 812], [540, 812]], C("#e86a5e"));
ell(716, 952, 156, 26, 0, C("#b53e34"));
shape(872, 740, 992, 920, (x, y) => Math.abs(Math.hypot(x - 922, y - 830) - 66) - 22, C("#d94f43")); // handle
heart(716, 862, 44, C("#ffe9d2"), 1, 0.12, 0.95);     // mug print
// coffee surface
ell(716, 724, 188, 62, 0, C("#f7e3c2"));
ell(716, 724, 172, 54, 0, (x, y) => mix(C("#a06a42"), C("#7a4a2c"), Math.max(0, Math.min(1, (y - 676) / 96))));
// THE crooked heart: squashed on the surface, one lobe swollen, leaning hard
heart(706, 722, 96, C("#fff3da"), 0.46, 0.55);
heart(706, 722, 62, C("#f7e3c2"), 0.46, 0.55, 0.8);
// foam dots trailing off the heart's tail
for (const [fx, fy, fr] of [[806, 748, 11], [838, 738, 8], [626, 752, 9], [600, 740, 6]] as [number, number, number][])
  ell(fx, fy, fr, fr * 0.45, 0, C("#fff3da"), 0.9);
// steam curls from the mug
for (const sx of [640, 716, 792]) for (let i = 0; i < 24; i++) {
  const t = i / 24;
  circ(sx + Math.sin(t * 5.4 + sx) * 18, 668 - t * 120, 12 - t * 6, C("#ffffff"), 0.32 * (1 - t));
}
// croissant on a saucer, front left
ell(196, 930, 118, 26, 0, C("#f2ead8")); ell(196, 924, 96, 20, 0, C("#e3d5ba"));
for (let i = 0; i < 5; i++) {
  const t = i / 4, cxp = 118 + t * 156, cyp = 902 - Math.sin(t * Math.PI) * 26;
  ell(cxp, cyp, 30 - Math.abs(t - 0.5) * 26, 34 - Math.abs(t - 0.5) * 22, (t - 0.5) * 1.1, i % 2 ? C("#e8a558") : C("#d98e3e"));
}
// scattered coffee beans
for (const [bx, by, br] of [[452, 946, 0.4], [500, 968, -0.5], [920, 962, 0.7], [132, 830, 0.2]] as [number, number, number][]) {
  ell(bx, by, 17, 12, br, C("#6e452a"));
  seg(bx - Math.cos(br) * 12, by - Math.sin(br) * 12, bx + Math.cos(br) * 12, by + Math.sin(br) * 12, 5, C("#4c2f1c"));
}
// milk splash crown where the stream lands, plus a proud little foam heart
for (const [dx, dy] of [[-26, -16], [-10, -26], [8, -28], [24, -18]] as [number, number][])
  circ(716 + dx, 720 + dy, 6, C("#ffffff"), 0.9);
heart(884, 664, 24, C("#ff9d8a"), 1, 0.3, 0.9);
heart(560, 640, 16, C("#ffb3a0"), 1, 0.2, 0.75);
sparkle(120, 620, 26, C("#ffd94d")); sparkle(940, 620, 22, C("#ffd94d"), 0.9);
sparkle(586, 150, 20, C("#ffffff"), 0.9);

// ---- PNG encode ----
const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0;
  for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 3, o = y * (1 + W * 3) + 1 + x * 3;
    raw[o] = Math.max(0, Math.min(255, Math.round(px[i])));
    raw[o + 1] = Math.max(0, Math.min(255, Math.round(px[i + 1])));
    raw[o + 2] = Math.max(0, Math.min(255, Math.round(px[i + 2])));
  }
}
const crcTable = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  let crc = -1; for (const b of body) crc = crcTable[(crc ^ b) & 0xff] ^ (crc >>> 8);
  const tail = Buffer.alloc(4); tail.writeUInt32BE((crc ^ -1) >>> 0);
  return Buffer.concat([len, body, tail]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0)),
]);
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), png);
console.log(`entry.png ${W}x${H} ${png.length} bytes`);
