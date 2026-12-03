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

// ------------------------------------------------------------ kaki tangga

function paintTangga(ctx: CanvasRenderingContext2D): void {
  const rng = seededRng(7013);

  // Dinding belakang bermotif garis, lambris papan di bagian bawah.
  ctx.fillStyle = vertical(ctx, 0, 640, [
    [0, '#0d0a08'],
    [0.5, '#18120e'],
    [1, '#120d0a'],
  ]);
  ctx.fillRect(0, 0, W, 640);
  for (let x = 0; x < W; x += 64) {
    ctx.fillStyle = 'rgba(255,235,200,0.022)';
    ctx.fillRect(x, 64, 28, 410);
  }
  grain(ctx, rng, 0, 0, W, 640, 1200, 'rgba(255,255,255,0.02)');
  ctx.fillStyle = '#070504';
  ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = '#1a120d';
  ctx.fillRect(0, 470, W, 176);
  line(ctx, 0, 470, W, 470, 'rgba(255,235,200,0.08)', 3);
  for (let x = 0; x < W; x += 160) {
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 16, 490, 128, 136);
    line(ctx, x + 18, 492, x + 142, 492, 'rgba(255,235,200,0.04)', 2);
  }
  ctx.fillStyle = '#0d0907';
  ctx.fillRect(0, 626, W, 20);

  // Lantai kayu.
  ctx.fillStyle = vertical(ctx, 646, H, [
    [0, '#25180f'],
    [1, '#120b07'],
  ]);
  ctx.fillRect(0, 646, W, 254);
  for (let x = -1400; x <= 3000; x += 140) line(ctx, 800 + (x - 800) * 0.2, 646, x, H, 'rgba(0,0,0,0.38)', 2);
  for (let k = 0; k < 10; k++) {
    const y = 646 + Math.pow(k / 9, 1.5) * 254;
    for (let x = rng() * 140; x < W; x += 140 + rng() * 100) line(ctx, x, y, x, y + 14 + k * 2, 'rgba(0,0,0,0.3)', 2);
  }
  // Bekas disapu mengilap di lantai, tempat orang biasa lewat.
  poly(ctx, [[560, 700], [1040, 700], [1180, 880], [420, 880]], 'rgba(255,220,170,0.025)');

  // Bukaan ke ruang tamu di kiri: ambang gelap, sofa berselubung terlihat samar.
  ctx.fillStyle = '#080605';
  ctx.fillRect(28, 218, 232, 436);
  ctx.fillStyle = vertical(ctx, 232, 654, [
    [0, '#1a120c'],
    [1, '#0d0907'],
  ]);
  ctx.fillRect(44, 232, 200, 422);
  poly(ctx, [[60, 650], [230, 650], [236, 560], [190, 520], [80, 520], [58, 570]], 'rgba(74,78,79,0.55)');

  // Bukaan ke lorong di kanan: lebih dingin dan lebih dalam.
  ctx.fillStyle = '#080605';
  ctx.fillRect(1362, 218, 216, 436);
  ctx.fillStyle = vertical(ctx, 232, 654, [
    [0, '#0e1319'],
    [1, '#080b0e'],
  ]);
  ctx.fillRect(1378, 232, 184, 422);
  poly(ctx, [[1446, 300], [1494, 300], [1500, 590], [1440, 590]], 'rgba(120,150,180,0.06)');
  line(ctx, 1470, 300, 1470, 590, 'rgba(120,150,180,0.06)', 2);

  // Panel di bawah tangga: lebih rapat dari papan lain, dengan sambungan yang nyaris tak terlihat.
  ctx.fillStyle = '#20150f';
  ctx.fillRect(1074, 452, 232, 194);
  for (let x = 1082; x < 1306; x += 28) line(ctx, x, 456, x, 644, 'rgba(0,0,0,0.38)', 3);
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1134, 484, 112, 160);
  ellipse(ctx, 1226, 570, 3, 3, 'rgba(0,0,0,0.7)');
  poly(ctx, [[1074, 646], [1306, 646], [1306, 626], [1074, 626]], 'rgba(120,150,180,0.05)');

  // Tangga dilihat dari depan, menyempit ke atas dan hilang dalam gelap.
  const steps = 10;
  let yBottom = 724;
  const geometry: { y: number; riser: number; tread: number; w: number }[] = [];
  for (let i = 0; i < steps; i++) {
    const riser = 46 - i * 2.4;
    const tread = 15 - i * 0.9;
    geometry.push({ y: yBottom, riser, tread, w: 560 - i * 24 });
    yBottom -= riser + tread;
  }
  const topY = yBottom;
  for (let i = steps - 1; i >= 0; i--) {
    const g = geometry[i];
    const x0 = 800 - g.w / 2;
    const shade = Math.max(10, 52 - i * 4);
    ctx.fillStyle = `rgb(${shade + 6},${shade},${shade - 5})`;
    ctx.fillRect(x0, g.y - g.riser, g.w, g.riser);
    ctx.fillStyle = `rgba(255,225,190,${Math.max(0.02, 0.14 - i * 0.012)})`;
    ctx.fillRect(x0, g.y - g.riser - g.tread, g.w, g.tread);
    line(ctx, x0, g.y, x0 + g.w, g.y, 'rgba(0,0,0,0.55)', 3);
  }
  // Pagar tangga: pegangan miring dan tiang.
  const railX = (i: number): number => 800 - (560 - i * 24) / 2 - 12;
  line(ctx, railX(0) - 6, 640, railX(steps - 1) - 2, topY + 30, '#1c130d', 9);
  line(ctx, 1600 - railX(0) - 6, 640, 1600 - railX(steps - 1) - 2, topY + 30, '#1c130d', 9);
  for (let i = 0; i < steps; i += 2) {
    const g = geometry[i];
    line(ctx, railX(i), g.y - g.riser, railX(i), g.y - g.riser - 90 + i * 4, '#150e0a', 6);
    line(ctx, 1600 - railX(i), g.y - g.riser, 1600 - railX(i), g.y - g.riser - 90 + i * 4, '#150e0a', 6);
  }
  // Gelap yang menelan bagian atas.
  const void_ = ctx.createRadialGradient(800, topY + 20, 20, 800, topY + 20, 330);
  void_.addColorStop(0, 'rgba(0,0,0,1)');
  void_.addColorStop(0.5, 'rgba(0,0,0,0.9)');
  void_.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = void_;
  ctx.fillRect(400, topY - 260, 800, 600);

  // Jejak kaki telanjang yang basah, naik di empat anak tangga pertama.
  for (let i = 0; i < 4; i++) {
    const g = geometry[i];
    const side = i % 2 === 0 ? -1 : 1;
    const fx = 800 + side * 26;
    const fy = g.y - g.riser * 0.55;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(side * 0.12);
    ellipse(ctx, 0, 0, 12, 15, 'rgba(130,170,205,0.22)');
    ellipse(ctx, 0, -17, 9, 7, 'rgba(130,170,205,0.2)');
    for (const tx of [-8, -3, 2, 7]) ellipse(ctx, tx, -27, 2.3, 3, 'rgba(150,190,220,0.24)');
    ctx.restore();
  }

  // Lampu dinding di kiri tangga (menyala selama listrik gaib masih hidup).
  ctx.fillStyle = '#1b130d';
  ctx.fillRect(386, 292, 28, 50);
  poly(ctx, [[380, 296], [420, 296], [412, 262], [388, 262]], '#c79556');

  // Noda tua di kaki tangga, dengan goresan yang mengarah ke panel.
  ellipse(ctx, 730, 808, 92, 20, 'rgba(46,8,8,0.62)');
  ellipse(ctx, 760, 800, 56, 12, 'rgba(34,5,5,0.66)');
  ellipse(ctx, 690, 818, 38, 9, 'rgba(46,8,8,0.5)');
  for (let i = 0; i < 6; i++) {
    const y = 790 + i * 7;
    line(ctx, 800 + i * 5, y, 940 + i * 36, y - 14 + i * 2, `rgba(46,8,8,${0.34 - i * 0.04})`, 3);
  }
  // Bekas pel yang memutari noda.
  ctx.strokeStyle = 'rgba(255,230,190,0.06)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(745, 808, 150, 40, 0, 0, Math.PI * 2);
  ctx.stroke();
}

// ------------------------------------------------------------ lorong

/** Setengah tinggi dinding pada jarak x dari tepi layar (perspektif satu titik hilang). */
function hallHalfHeight(x: number): number {
  return 450 - 300 * (x / 620);
}

/** Titik di dinding kiri: x dari tepi kiri, h dari -1 (langit-langit) sampai 1 (lantai). */
function leftWall(x: number, h: number): Pt {
  return [x, 450 + h * hallHalfHeight(x)];
}

function mirrorX(p: Pt): Pt {
  return [W - p[0], p[1]];
}

function paintLorong(ctx: CanvasRenderingContext2D): void {
  const rng = seededRng(5521);

  // Bidang utama: langit-langit, lantai, dinding kiri dan kanan.
  poly(ctx, [[0, 0], [W, 0], [980, 300], [620, 300]], vertical(ctx, 0, 300, [[0, '#070504'], [1, '#100b08']]));
  poly(ctx, [[0, H], [W, H], [980, 600], [620, 600]], vertical(ctx, 600, H, [[0, '#1a110b'], [1, '#0d0806']]));
  const wall = vertical(ctx, 0, H, [
    [0, '#0e0a08'],
    [0.5, '#1a130f'],
    [1, '#100b08'],
  ]);
  poly(ctx, [[0, 0], [620, 300], [620, 600], [0, H]], wall);
  poly(ctx, [[W, 0], [980, 300], [980, 600], [W, H]], wall);

  // Motif garis pada dinding, merapat ke arah ujung lorong.
  for (let k = 0; k < 16; k++) {
    const x = 620 * (1 - Math.pow(1 - k / 16, 1.7));
    const a = leftWall(x, -1);
    const b = leftWall(x, 1);
    line(ctx, a[0], a[1], b[0], b[1], 'rgba(255,235,200,0.035)', 6 - k * 0.3);
    const ma = mirrorX(a);
    const mb = mirrorX(b);
    line(ctx, ma[0], ma[1], mb[0], mb[1], 'rgba(255,235,200,0.035)', 6 - k * 0.3);
  }
  // Lambris dan lis lantai mengikuti perspektif.
  for (const h of [0.28, 0.9]) {
    const a = leftWall(0, h);
    const b = leftWall(620, h);
    line(ctx, a[0], a[1], b[0], b[1], 'rgba(255,235,200,0.07)', 3);
    line(ctx, W - a[0], a[1], W - b[0], b[1], 'rgba(255,235,200,0.07)', 3);
  }
  grain(ctx, rng, 0, 0, W, H, 1500, 'rgba(255,255,255,0.018)');

  // Karpet panjang di tengah lantai.
  poly(ctx, [[520, H], [1080, H], [892, 600], [708, 600]], '#241010');
  poly(ctx, [[570, H], [1030, H], [872, 600], [728, 600]], '#190b0b');
  line(ctx, 552, H, 716, 600, 'rgba(180,140,90,0.16)', 3);
  line(ctx, 1048, H, 884, 600, 'rgba(180,140,90,0.16)', 3);
  for (let k = 0; k < 10; k++) {
    const y = 600 + Math.pow(k / 9, 1.6) * 300;
    line(ctx, 0, y, W, y, 'rgba(0,0,0,0.2)', 2);
  }

  // Ujung lorong: ambang menuju dapur, dengan pembatas daun pintu yang terbuka.
  ctx.fillStyle = '#0a0705';
  ctx.fillRect(620, 300, 360, 300);
  ctx.fillStyle = vertical(ctx, 320, 600, [[0, '#120c08'], [1, '#1d140d']]);
  ctx.fillRect(722, 372, 156, 228);
  ctx.fillStyle = '#080605';
  ctx.fillRect(712, 362, 10, 238);
  ctx.fillRect(878, 362, 10, 238);
  ctx.fillRect(712, 362, 176, 10);
  poly(ctx, [[728, 600], [872, 600], [900, 640], [700, 640]], 'rgba(255,184,102,0.04)');

  // Bukaan di dinding kiri yang dekat: arah kembali ke kaki tangga.
  const ol = [leftWall(20, -0.75), leftWall(150, -0.75), leftWall(150, 1), leftWall(20, 1)];
  poly(ctx, ol, '#070504');
  const inner = [leftWall(34, -0.68), leftWall(138, -0.68), leftWall(138, 1), leftWall(34, 1)];
  poly(ctx, inner, vertical(ctx, 160, 880, [[0, '#0e1319'], [1, '#080b0e']]));
  const ray = [leftWall(60, -0.3), leftWall(100, -0.3), leftWall(100, 0.9), leftWall(60, 0.9)];
  poly(ctx, ray, 'rgba(120,150,180,0.05)');

  // Pintu kamar Nadia di dinding kiri.
  const door = [leftWall(230, -0.7), leftWall(400, -0.7), leftWall(400, 1), leftWall(230, 1)];
  poly(ctx, door, '#0a0705');
  const leaf = [leftWall(240, -0.64), leftWall(390, -0.64), leftWall(390, 1), leftWall(240, 1)];
  poly(ctx, leaf, vertical(ctx, 240, 800, [[0, '#2b1d14'], [1, '#1a110b']]));
  for (const [ha, hb] of [[-0.54, -0.1], [0.04, 0.78]] as const) {
    poly(ctx, [leftWall(256, ha), leftWall(374, ha), leftWall(374, hb), leftWall(256, hb)], 'rgba(0,0,0,0.3)');
  }
  const knob = leftWall(380, 0.2);
  ellipse(ctx, knob[0] - 6, knob[1], 7, 7, '#7a5d34');
  // Papan nama kecil bertuliskan N.
  const tag = leftWall(372, 0.34);
  ctx.fillStyle = '#3a2a1c';
  ctx.fillRect(tag[0] - 12, tag[1], 20, 24);
  ctx.fillStyle = 'rgba(200,180,150,0.45)';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', tag[0] - 2, tag[1] + 17);

  // Bola lampu menggantung dari langit-langit.
  line(ctx, 800, 0, 800, 150, '#050403', 3);
  poly(ctx, [[784, 150], [816, 150], [820, 172], [780, 172]], '#2a2118');
  ellipse(ctx, 800, 182, 16, 18, '#d8b377');
  ellipse(ctx, 800, 182, 7, 8, 'rgba(255,245,215,0.7)');

  // Cermin di dinding kanan.
  const mirror = [leftWall(230, -0.55), leftWall(380, -0.55), leftWall(380, 0.0), leftWall(230, 0.0)].map(mirrorX);
  poly(ctx, mirror, '#2a1f17');
  const glass = [leftWall(246, -0.5), leftWall(364, -0.5), leftWall(364, -0.06), leftWall(246, -0.06)].map(mirrorX);
  poly(ctx, glass, vertical(ctx, 240, 480, [[0, 'rgba(70,85,100,0.55)'], [1, 'rgba(30,38,46,0.6)']]));

  // Meja kecil dengan pesawat telepon hitam, di depan dinding kanan.
  ctx.fillStyle = '#25190f';
  ctx.fillRect(1232, 590, 238, 16);
  ctx.fillStyle = '#150d08';
  ctx.fillRect(1244, 606, 14, 98);
  ctx.fillRect(1444, 606, 14, 98);
  ctx.fillRect(1250, 650, 200, 8);
  ctx.fillStyle = '#0b0a09';
  poly(ctx, [[1290, 590], [1420, 590], [1406, 536], [1304, 536]], '#0d0c0b');
  ctx.fillStyle = '#16140f';
  ctx.fillRect(1306, 524, 100, 14);
  ctx.fillStyle = '#0a0908';
  ctx.fillRect(1296, 520, 24, 18);
  ctx.fillRect(1392, 520, 24, 18);
  ellipse(ctx, 1356, 566, 20, 14, 'rgba(255,255,255,0.05)');
  ellipse(ctx, 1356, 566, 9, 6, '#050403');
  // Kabel yang menjulur ke dinding lalu terpotong.
  ctx.strokeStyle = '#060504';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(1420, 586);
  ctx.quadraticCurveTo(1480, 640, 1470, 560);
  ctx.stroke();
}

// ------------------------------------------------------------ dapur dan ruang makan

function paintDapur(ctx: CanvasRenderingContext2D): void {
  const rng = seededRng(9930);

  // Dinding: cat hijau pudar di atas, ubin gelap di bawah.
  ctx.fillStyle = vertical(ctx, 0, 620, [
    [0, '#0d100e'],
    [0.6, '#161b18'],
    [1, '#101411'],
  ]);
  ctx.fillRect(0, 0, W, 620);
  grain(ctx, rng, 0, 0, W, 620, 1300, 'rgba(255,255,255,0.02)');
  ctx.fillStyle = '#070908';
  ctx.fillRect(0, 0, W, 56);
  for (let y = 380; y < 620; y += 40) {
    for (let x = 0; x < W; x += 40) {
      const v = rng();
      ctx.fillStyle = v < 0.5 ? 'rgba(180,200,210,0.05)' : 'rgba(0,0,0,0.12)';
      ctx.fillRect(x + 1, y + 1, 38, 38);
    }
  }
  line(ctx, 0, 380, W, 380, 'rgba(255,255,255,0.08)', 3);
  ctx.fillStyle = '#0a0d0b';
  ctx.fillRect(0, 620, W, 24);

  // Lantai ubin.
  ctx.fillStyle = vertical(ctx, 644, H, [[0, '#1d201e'], [1, '#0f1110']]);
  ctx.fillRect(0, 644, W, 256);
  for (let k = 0; k < 9; k++) {
    const y = 644 + Math.pow(k / 8, 1.5) * 256;
    line(ctx, 0, y, W, y, 'rgba(0,0,0,0.4)', 2);
  }
  for (let x = -1200; x <= 2800; x += 150) line(ctx, 800 + (x - 800) * 0.3, 644, x, H, 'rgba(0,0,0,0.35)', 2);

  // Pintu belakang bercat hijau yang mengelupas, dengan dua selot.
  ctx.fillStyle = '#080a09';
  ctx.fillRect(56, 168, 232, 446);
  ctx.fillStyle = vertical(ctx, 180, 610, [[0, '#26352c'], [1, '#18231d']]);
  ctx.fillRect(70, 182, 204, 428);
  for (let i = 0; i < 40; i++) {
    ellipse(ctx, 76 + rng() * 192, 190 + rng() * 410, 3 + rng() * 9, 2 + rng() * 6, 'rgba(90,70,50,0.28)');
  }
  for (const py of [200, 380]) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(92, py, 160, py === 200 ? 160 : 210);
  }
  ctx.fillStyle = '#6a5a3a';
  ctx.fillRect(196, 300, 66, 7);
  ctx.fillRect(196, 440, 66, 7);
  ellipse(ctx, 262, 303, 6, 6, '#9a8650');
  ellipse(ctx, 262, 443, 6, 6, '#9a8650');

  // Jendela di atas wastafel dengan tirai tipis.
  ctx.fillStyle = '#080a09';
  ctx.fillRect(496, 128, 336, 238);
  ctx.fillStyle = vertical(ctx, 140, 354, [[0, '#0a141d'], [1, '#182838']]);
  ctx.fillRect(508, 140, 312, 214);
  line(ctx, 664, 140, 664, 354, '#080a09', 8);
  line(ctx, 508, 246, 820, 246, '#080a09', 8);
  for (let i = 0; i < 8; i++) line(ctx, 516 + i * 40, 144, 510 + i * 40, 350, 'rgba(170,200,230,0.06)', 2);
  poly(ctx, [[508, 140], [552, 140], [542, 300], [508, 300]], 'rgba(150,160,150,0.1)');
  poly(ctx, [[820, 140], [780, 140], [788, 300], [820, 300]], 'rgba(150,160,150,0.1)');

  // Meja dapur dan wastafel di bawah jendela.
  ctx.fillStyle = '#2a1f17';
  ctx.fillRect(420, 388, 480, 232);
  ctx.fillStyle = '#383a38';
  ctx.fillRect(408, 372, 504, 20);
  for (const x of [420, 580, 740]) {
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 10, 408, 140, 196);
    ellipse(ctx, x + 140, 500, 4, 4, '#7a6a4a');
  }
  ellipse(ctx, 660, 372, 90, 7, '#1c1e1d');
  line(ctx, 660, 372, 660, 330, '#555a58', 5);
  line(ctx, 660, 330, 690, 330, '#555a58', 5);

  // Kompor dan tudung di kanan.
  ctx.fillStyle = '#0d0e0d';
  ctx.fillRect(1000, 470, 250, 150);
  ctx.fillStyle = '#1b1c1b';
  ctx.fillRect(1000, 452, 250, 20);
  for (const x of [1050, 1130, 1200]) {
    ellipse(ctx, x, 462, 22, 6, '#070807');
  }
  ellipse(ctx, 1050, 560, 6, 6, '#7a6a4a');
  ellipse(ctx, 1110, 560, 6, 6, '#7a6a4a');
  poly(ctx, [[1030, 210], [1220, 210], [1250, 280], [1000, 280]], '#161816');

  // Rak pisau magnetik: lima pisau, satu tempat kosong di ujung kiri.
  ctx.fillStyle = '#141211';
  ctx.fillRect(1090, 304, 280, 14);
  for (let i = 0; i < 5; i++) {
    const x = 1146 + i * 44;
    const len = 56 - i * 6;
    poly(ctx, [[x, 318], [x + 18, 318], [x + 14, 318 + len], [x + 2, 318 + len + 4]], '#6d7377');
    ctx.fillStyle = '#1a1411';
    ctx.fillRect(x - 1, 290, 20, 16);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fillRect(1100, 318, 30, 6);

  // Meja makan di depan, dengan empat tempat duduk.
  poly(ctx, [[440, 706], [1160, 706], [1260, 800], [340, 800]], '#2e2118');
  poly(ctx, [[340, 800], [1260, 800], [1260, 818], [340, 818]], '#1a120c');
  ctx.fillStyle = '#150e09';
  for (const x of [372, 1214]) ctx.fillRect(x, 818, 18, 78);
  line(ctx, 460, 718, 1140, 718, 'rgba(255,225,190,0.08)', 2);
  for (const [px, py, rx] of [[640, 736, 52], [960, 736, 52], [500, 772, 62], [1100, 772, 62]] as const) {
    ellipse(ctx, px, py, rx, rx * 0.2, 'rgba(210,205,190,0.18)');
  }

  // Kursi rapi di belakang meja dan di sisi kanan.
  for (const x of [560, 840]) {
    ctx.fillStyle = '#21160f';
    ctx.fillRect(x, 560, 96, 12);
    ctx.fillRect(x + 4, 572, 8, 134);
    ctx.fillRect(x + 84, 572, 8, 134);
    ctx.fillRect(x + 8, 590, 80, 8);
    ctx.fillRect(x + 8, 620, 80, 8);
  }
  ctx.fillStyle = '#21160f';
  ctx.fillRect(1262, 584, 16, 236);
  ctx.fillRect(1262, 600, 84, 10);
  ctx.fillRect(1262, 640, 84, 8);
  ctx.fillRect(1262, 706, 92, 14);
  ctx.fillRect(1338, 720, 10, 100);

  // Kursi yang ditarik keluar, miring, di depan kiri: satu-satunya benda tanpa debu.
  ctx.save();
  ctx.translate(354, 760);
  ctx.rotate(-0.1);
  ctx.fillStyle = '#34261a';
  ctx.fillRect(-100, -110, 18, 200);
  ctx.fillRect(82, -110, 18, 200);
  ctx.fillRect(-100, -120, 200, 18);
  ctx.fillRect(-92, -80, 184, 12);
  ctx.fillRect(-92, -44, 184, 12);
  ctx.fillStyle = '#463323';
  ctx.fillRect(-110, -4, 220, 30);
  ctx.fillStyle = 'rgba(255,230,190,0.16)';
  ctx.fillRect(-110, -4, 220, 5);
  ctx.fillStyle = '#34261a';
  ctx.fillRect(-100, 26, 16, 120);
  ctx.fillRect(84, 26, 16, 120);
  ctx.restore();

  // Lampu gantung di atas meja.
  line(ctx, 800, 0, 800, 470, '#060705', 3);
  poly(ctx, [[742, 520], [858, 520], [826, 470], [774, 470]], '#2e2a22');
  ellipse(ctx, 800, 524, 56, 7, '#c79556');
}

export const ROOM_ART: Record<string, Painter> = {
  teras: paintTeras,
  ruang_tamu: paintRuangTamu,
  tangga: paintTangga,
  lorong: paintLorong,
  dapur: paintDapur,
};

export const ROOM_ART_IDS: string[] = Object.keys(ROOM_ART);
