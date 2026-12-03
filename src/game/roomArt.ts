/**
 * Pelukis latar ruangan. Semua gambar dibuat dari kode dengan Canvas 2D (tanpa berkas gambar,
 * tanpa aset berlisensi). Setiap pelukis menggambar panggung penuh 1600 x 900 dengan palet gelap
 * dan dingin; cahaya hangat (lampu) ditambahkan terpisah oleh RoomScene sebagai cahaya aditif.
 *
 * Berkas ini hanya memakai tipe DOM, tidak menyentuh DOM saat dimuat, jadi aman diimpor di tes.
 */
import { seededRng, type Rng } from '../core/rng';
import { STAGE_HEIGHT as H, STAGE_WIDTH as W } from '../core/types';

export type Painter = (ctx: CanvasRenderingContext2D) => void;
type Pt = [number, number];

// ------------------------------------------------------------ alat gambar

function poly(ctx: CanvasRenderingContext2D, pts: Pt[], fill: string | CanvasGradient): void {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function vertical(ctx: CanvasRenderingContext2D, y0: number, y1: number, stops: [number, string][]): CanvasGradient {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

function line(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, color: string, width = 1): void {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** Bintik halus supaya permukaan tidak terlihat datar. */
function grain(ctx: CanvasRenderingContext2D, rng: Rng, x: number, y: number, w: number, h: number, count: number, color: string): void {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const s = 1 + Math.floor(rng() * 2);
    ctx.fillRect(x + rng() * w, y + rng() * h, s, s);
  }
}

// ------------------------------------------------------------ teras depan

function paintTeras(ctx: CanvasRenderingContext2D): void {
  const rng = seededRng(1313);

  // Langit malam dan kabut hujan.
  ctx.fillStyle = vertical(ctx, 0, 620, [
    [0, '#05090e'],
    [0.6, '#0d1620'],
    [1, '#16212b'],
  ]);
  ctx.fillRect(0, 0, W, H);

  // Siluet pohon di kejauhan.
  for (let i = 0; i < 26; i++) {
    const x = rng() * W;
    const r = 55 + rng() * 80;
    ellipse(ctx, x, 505 + rng() * 40, r, r * (0.8 + rng() * 0.5), 'rgba(8,13,18,0.95)');
  }
  ctx.fillStyle = 'rgba(8,13,18,0.95)';
  ctx.fillRect(0, 520, W, 160);

  // Tiang lampu jalan di kejauhan.
  ctx.fillStyle = '#0b1218';
  ctx.fillRect(1446, 300, 8, 340);
  ellipse(ctx, 1450, 298, 14, 8, 'rgba(190,215,230,0.85)');

  // Dinding rumah.
  ctx.fillStyle = vertical(ctx, 60, 660, [
    [0, '#1d242b'],
    [1, '#12181d'],
  ]);
  ctx.fillRect(0, 60, 1260, 600);
  for (let x = 0; x < 1260; x += 38) line(ctx, x, 60, x, 660, 'rgba(255,255,255,0.035)');
  ctx.fillStyle = '#141b20';
  ctx.fillRect(0, 520, 1260, 140);
  line(ctx, 0, 520, 1260, 520, 'rgba(255,255,255,0.06)', 2);
  grain(ctx, rng, 0, 60, 1260, 600, 900, 'rgba(255,255,255,0.025)');
  // Noda lembap menjalar dari bawah.
  for (let i = 0; i < 14; i++) {
    ellipse(ctx, rng() * 1260, 640 - rng() * 70, 40 + rng() * 90, 18 + rng() * 40, 'rgba(0,0,0,0.12)');
  }

  // Atap teras dan lis.
  ctx.fillStyle = '#080b0e';
  ctx.fillRect(0, 0, W, 112);
  ctx.fillStyle = '#12171c';
  ctx.fillRect(0, 108, 1260, 24);
  line(ctx, 0, 132, 1260, 132, 'rgba(0,0,0,0.6)', 3);
  for (let x = 120; x < 1260; x += 210) ctx.fillRect(x, 0, 16, 112);
  for (let x = 40; x < 1260; x += 97) ellipse(ctx, x + rng() * 30, 140 + rng() * 6, 1.6, 3, 'rgba(160,190,210,0.4)');

  // Jendela kiri.
  ctx.fillStyle = '#0c1115';
  ctx.fillRect(140, 170, 340, 310);
  ctx.fillStyle = vertical(ctx, 184, 466, [
    [0, '#0a121a'],
    [1, '#141f29'],
  ]);
  ctx.fillRect(154, 184, 312, 282);
  line(ctx, 310, 184, 310, 466, '#0c1115', 10);
  line(ctx, 154, 325, 466, 325, '#0c1115', 8);
  for (let i = 0; i < 5; i++) line(ctx, 170 + i * 62, 184, 130 + i * 62 + 110, 466, 'rgba(160,190,220,0.05)', 6);
  poly(ctx, [[154, 184], [214, 184], [196, 466], [154, 466]], 'rgba(30,18,18,0.75)');
  poly(ctx, [[466, 184], [420, 184], [438, 330], [466, 330]], 'rgba(30,18,18,0.6)');
  ctx.fillStyle = '#10161b';
  ctx.fillRect(126, 480, 368, 18);

  // Pintu depan.
  ctx.fillStyle = '#0e1317';
  ctx.fillRect(668, 212, 264, 450);
  ctx.fillStyle = vertical(ctx, 230, 650, [
    [0, '#2d1f16'],
    [1, '#1b120c'],
  ]);
  ctx.fillRect(690, 230, 220, 420);
  line(ctx, 800, 230, 800, 650, '#0a0705', 4);
  for (const [px, pw] of [[702, 86], [812, 86]] as const) {
    for (const [py, ph] of [[250, 150], [420, 200]] as const) {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(px, py, pw, ph);
      line(ctx, px, py + ph, px + pw, py + ph, 'rgba(255,220,180,0.07)', 2);
      line(ctx, px, py, px + pw, py, 'rgba(0,0,0,0.5)', 2);
    }
  }
  ellipse(ctx, 884, 452, 9, 9, '#8a6a3a');
  ellipse(ctx, 881, 449, 3, 3, 'rgba(255,240,200,0.5)');
  ctx.fillStyle = '#0a0705';
  ctx.fillRect(872, 478, 24, 6);
  // Lampu teras yang mati.
  ctx.fillStyle = '#1a2025';
  ctx.fillRect(786, 150, 28, 40);
  ctx.fillStyle = '#0b0f12';
  ctx.fillRect(792, 190, 16, 18);

  // Plang yayasan, hurufnya sudah memudar.
  ctx.fillStyle = '#16221d';
  ctx.fillRect(1010, 300, 200, 84);
  ctx.strokeStyle = '#2b3d35';
  ctx.lineWidth = 3;
  ctx.strokeRect(1014, 304, 192, 76);
  ctx.fillStyle = 'rgba(120,140,128,0.5)';
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('YAYASAN SANTOSA', 1110, 336);
  ctx.fillText('PEDULI', 1110, 362);

  // Lantai teras berpetak.
  ctx.fillStyle = vertical(ctx, 650, H, [
    [0, '#1c2125'],
    [1, '#14181b'],
  ]);
  ctx.fillRect(0, 650, 1260, 250);
  ctx.fillRect(1260, 650, 340, 250);
  for (let k = 0; k < 8; k++) {
    const y = 650 + Math.pow(k / 7, 1.6) * 250;
    line(ctx, 0, y, W, y, 'rgba(0,0,0,0.45)', 2);
  }
  for (let x = -600; x <= 2200; x += 170) line(ctx, 800 + (x - 800) * 0.35, 650, x, H, 'rgba(0,0,0,0.4)', 2);
  ctx.fillStyle = '#272c30';
  ctx.fillRect(0, 862, W, 38);
  // Keset kaki.
  poly(ctx, [[690, 712], [910, 712], [940, 768], [660, 768]], '#241a14');
  for (let i = 0; i < 6; i++) line(ctx, 700 + i * 40, 714, 690 + i * 48, 766, 'rgba(0,0,0,0.4)', 3);
  // Genangan air hujan.
  ellipse(ctx, 480, 800, 160, 22, 'rgba(110,140,165,0.1)');
  ellipse(ctx, 1120, 846, 130, 16, 'rgba(110,140,165,0.09)');
  ellipse(ctx, 470, 796, 80, 6, 'rgba(190,215,235,0.08)');

  // Tiang pagar bata dan kotak surat.
  ctx.fillStyle = vertical(ctx, 330, 650, [
    [0, '#2c2522'],
    [1, '#1d1816'],
  ]);
  ctx.fillRect(1290, 335, 130, 320);
  for (let y = 345; y < 650; y += 22) line(ctx, 1290, y, 1420, y, 'rgba(0,0,0,0.35)', 2);
  ctx.fillStyle = '#3a312d';
  ctx.fillRect(1278, 318, 154, 22);
  ctx.fillStyle = '#3b2f2a';
  ctx.fillRect(1306, 432, 100, 84);
  ctx.fillStyle = '#1c1411';
  ctx.fillRect(1316, 446, 80, 8);
  poly(ctx, [[1306, 516], [1406, 516], [1428, 560], [1330, 548]], '#2a1f1a');
  for (let i = 0; i < 7; i++) ellipse(ctx, 1312 + rng() * 90, 436 + rng() * 76, 4 + rng() * 6, 3 + rng() * 5, 'rgba(120,60,30,0.3)');

  // Pot tanaman layu di sudut.
  poly(ctx, [[90, 640], [190, 640], [176, 740], [104, 740]], '#1b1411');
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.3;
    line(ctx, 140, 640, 140 + Math.cos(a) * 110, 640 + Math.sin(a) * 120, '#0c1410', 5);
  }
}

// ------------------------------------------------------------ ruang tamu

function paintRuangTamu(ctx: CanvasRenderingContext2D): void {
  const rng = seededRng(2014);

  // Dinding belakang.
  ctx.fillStyle = vertical(ctx, 0, 600, [
    [0, '#120e0b'],
    [0.5, '#1b1612'],
    [1, '#15110d'],
  ]);
  ctx.fillRect(0, 0, W, 600);
  for (let x = 0; x < W; x += 60) {
    ctx.fillStyle = 'rgba(255,235,200,0.025)';
    ctx.fillRect(x, 70, 26, 505);
  }
  grain(ctx, rng, 0, 0, W, 600, 1300, 'rgba(255,255,255,0.02)');
  ctx.fillStyle = '#0a0807';
  ctx.fillRect(0, 0, W, 70);
  line(ctx, 0, 72, W, 72, 'rgba(255,235,200,0.07)', 3);
  ctx.fillStyle = '#0e0b09';
  ctx.fillRect(0, 572, W, 30);
  line(ctx, 0, 572, W, 572, 'rgba(255,235,200,0.08)', 2);

  // Lantai kayu.
  ctx.fillStyle = vertical(ctx, 600, H, [
    [0, '#2a1d15'],
    [1, '#150e0a'],
  ]);
  ctx.fillRect(0, 600, W, 300);
  for (let x = -1400; x <= 3000; x += 150) line(ctx, 800 + (x - 800) * 0.22, 600, x, H, 'rgba(0,0,0,0.35)', 2);
  for (let k = 0; k < 14; k++) {
    const y = 600 + Math.pow(k / 13, 1.5) * 300;
    for (let x = rng() * 150; x < W; x += 150 + rng() * 120) line(ctx, x, y, x, y + 16 + k * 2, 'rgba(0,0,0,0.3)', 2);
  }
  // Permadani.
  poly(ctx, [[560, 706], [1040, 706], [1120, 860], [480, 860]], '#2a1414');
  poly(ctx, [[590, 722], [1010, 722], [1070, 846], [530, 846]], '#1f0f10');
  ctx.strokeStyle = 'rgba(180,140,90,0.18)';
  ctx.lineWidth = 3;
  ctx.strokeRect(598, 730, 404, 6);

  // Pintu depan dilihat dari dalam, ada celah cahaya dingin di bawahnya.
  ctx.fillStyle = '#0d0a08';
  ctx.fillRect(48, 206, 214, 438);
  ctx.fillStyle = vertical(ctx, 220, 640, [
    [0, '#2b1d14'],
    [1, '#1a110b'],
  ]);
  ctx.fillRect(62, 220, 186, 420);
  for (const py of [236, 410]) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(82, py, 146, py === 236 ? 150 : 200);
  }
  ellipse(ctx, 226, 440, 8, 8, '#7a5d34');
  poly(ctx, [[62, 640], [248, 640], [330, 740], [20, 740]], 'rgba(120,155,185,0.07)');
  ctx.fillStyle = 'rgba(130,165,195,0.28)';
  ctx.fillRect(66, 636, 178, 4);

  // Jam besar berdiri (jarum menunjuk 03.13).
  ctx.fillStyle = '#17100b';
  ctx.fillRect(346, 520, 118, 124);
  ctx.fillRect(364, 212, 82, 312);
  poly(ctx, [[348, 214], [462, 214], [462, 190], [405, 160], [348, 190]], '#1d140e');
  ctx.fillStyle = '#251a12';
  ctx.fillRect(340, 636, 130, 12);
  line(ctx, 364, 214, 364, 520, 'rgba(255,200,150,0.1)', 3);
  line(ctx, 446, 214, 446, 520, 'rgba(0,0,0,0.5)', 3);
  ellipse(ctx, 405, 262, 40, 40, '#2a1c12');
  ellipse(ctx, 405, 262, 34, 34, '#a9a187');
  for (let h = 0; h < 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    line(ctx, 405 + Math.sin(a) * 28, 262 - Math.cos(a) * 28, 405 + Math.sin(a) * 33, 262 - Math.cos(a) * 33, '#2a1c12', 2);
  }
  const hand = (deg: number, len: number, width: number): void => {
    const a = (deg * Math.PI) / 180;
    line(ctx, 405, 262, 405 + Math.sin(a) * len, 262 - Math.cos(a) * len, '#1a120c', width);
  };
  hand(3 * 30 + 13 * 0.5, 17, 4);
  hand(13 * 6, 27, 3);
  ctx.fillStyle = '#080605';
  ctx.fillRect(380, 330, 50, 150);
  line(ctx, 405, 330, 405, 440, 'rgba(160,125,70,0.5)', 2);
  ellipse(ctx, 405, 442, 17, 17, 'rgba(150,115,60,0.55)');

  // Jendela dengan tirai, cahaya bulan jatuh ke lantai.
  poly(ctx, [[600, 425], [800, 425], [1010, 900], [470, 900]], 'rgba(110,140,175,0.055)');
  ctx.fillStyle = '#0c0a09';
  ctx.fillRect(570, 128, 260, 312);
  ctx.fillStyle = vertical(ctx, 142, 426, [
    [0, '#0b141d'],
    [1, '#1b2b3a'],
  ]);
  ctx.fillRect(584, 142, 232, 284);
  line(ctx, 700, 142, 700, 426, '#0c0a09', 8);
  line(ctx, 584, 284, 816, 284, '#0c0a09', 8);
  for (let i = 0; i < 9; i++) line(ctx, 590 + i * 26, 150, 586 + i * 26, 420, 'rgba(170,200,230,0.06)', 2);
  poly(ctx, [[584, 142], [640, 142], [628, 440], [584, 440]], '#2a1818');
  poly(ctx, [[816, 142], [764, 142], [776, 440], [816, 440]], '#2a1818');
  for (let i = 1; i < 5; i++) {
    line(ctx, 584 + i * 11, 142, 584 + i * 9, 440, 'rgba(0,0,0,0.25)', 2);
    line(ctx, 816 - i * 10, 142, 816 - i * 8, 440, 'rgba(0,0,0,0.25)', 2);
  }

  // Bingkai kosong di dinding.
  for (const [fx, fy, fw, fh] of [[900, 230, 78, 104], [1000, 196, 64, 88]] as const) {
    ctx.fillStyle = '#1a120d';
    ctx.fillRect(fx, fy, fw, fh);
    ctx.fillStyle = '#0b0908';
    ctx.fillRect(fx + 8, fy + 8, fw - 16, fh - 16);
  }

  // Sofa berselubung kain putih dan meja kopi.
  poly(ctx, [[560, 452], [980, 452], [1000, 572], [540, 572]], '#4a4e4f');
  poly(ctx, [[540, 560], [1000, 560], [1020, 650], [520, 650]], '#585c5d');
  ellipse(ctx, 540, 580, 36, 70, '#4f5354');
  ellipse(ctx, 1000, 580, 36, 70, '#4f5354');
  for (let i = 0; i < 7; i++) {
    line(ctx, 580 + i * 62 + rng() * 20, 460, 570 + i * 62 + rng() * 30, 648, 'rgba(0,0,0,0.22)', 3);
  }
  line(ctx, 560, 452, 980, 452, 'rgba(255,255,255,0.14)', 3);
  ctx.fillStyle = '#25190f';
  ctx.fillRect(630, 708, 280, 18);
  ctx.fillStyle = '#150d08';
  ctx.fillRect(640, 726, 14, 40);
  ctx.fillRect(886, 726, 14, 40);

  // Meja samping, lampu, dan foto berbingkai.
  ctx.fillStyle = '#25190f';
  ctx.fillRect(1030, 540, 140, 14);
  ctx.fillRect(1040, 554, 12, 106);
  ctx.fillRect(1148, 554, 12, 106);
  ctx.fillStyle = '#180f09';
  ctx.fillRect(1038, 570, 114, 8);
  ctx.fillStyle = '#18100a';
  ctx.fillRect(1072, 478, 8, 62);
  ellipse(ctx, 1076, 540, 22, 5, '#18100a');
  poly(ctx, [[1040, 452], [1112, 452], [1100, 396], [1052, 396]], '#c79556');
  poly(ctx, [[1040, 452], [1112, 452], [1108, 462], [1044, 462]], '#8f6a3a');
  ctx.save();
  ctx.translate(1136, 520);
  ctx.rotate(-0.09);
  ctx.fillStyle = '#3a2a1c';
  ctx.fillRect(-26, -56, 52, 60);
  ctx.fillStyle = '#6e5d47';
  ctx.fillRect(-20, -50, 40, 48);
  ctx.fillStyle = '#4a3d2d';
  for (const fxp of [-14, -5, 4, 13]) {
    ctx.fillRect(fxp - 2, -38, 5, 22);
    ellipse(ctx, fxp, -42, 3.4, 3.8, '#4a3d2d');
  }
  ctx.restore();

  // Tangga ke lantai atas, naik ke kanan menuju gelap.
  poly(ctx, [[1220, 640], [1600, 640], [1600, 262], [1590, 262]], '#0a0705');
  for (let i = 0; i < 9; i++) {
    const x0 = 1228 + i * 40;
    const y0 = 640 - i * 42;
    const shade = Math.max(8, 44 - i * 4);
    ctx.fillStyle = `rgb(${shade + 6},${shade},${shade - 4})`;
    ctx.fillRect(x0, y0 - 42, 40, 42);
    ctx.fillStyle = `rgba(255,225,190,${0.12 - i * 0.008})`;
    ctx.fillRect(x0, y0 - 42, 372 - i * 40, 5);
    ctx.fillStyle = `rgb(${shade + 6},${shade},${shade - 4})`;
    ctx.fillRect(x0 + 40, y0 - 42, 372 - i * 40, 42 * (i + 1));
  }
  poly(ctx, [[1260, 640], [1600, 640], [1600, 330]], 'rgba(0,0,0,0.78)');
  // Lis papan di bawah tangga, dengan satu sambungan yang nyaris tak terlihat.
  for (let y = 600; y < 640; y += 14) line(ctx, 1380, y, 1600, y, 'rgba(255,255,255,0.025)', 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.045)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1400, 556, 70, 84);
  for (let i = 0; i < 9; i += 2) {
    const x0 = 1228 + i * 40 + 18;
    const y0 = 640 - i * 42 - 42;
    line(ctx, x0, y0, x0, y0 - 92, '#150e0a', 7);
  }
  line(ctx, 1246, 548, 1590, 190, '#1b120c', 8);
  const dark = ctx.createRadialGradient(1500, 120, 10, 1500, 140, 340);
  dark.addColorStop(0, 'rgba(0,0,0,1)');
  dark.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = dark;
  ctx.fillRect(1180, 0, 420, 400);
}

export const ROOM_ART: Record<string, Painter> = {
  teras: paintTeras,
  ruang_tamu: paintRuangTamu,
};

export const ROOM_ART_IDS: string[] = Object.keys(ROOM_ART);
