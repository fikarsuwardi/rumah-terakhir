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

/** `dawn`: Bab 4, hari mulai terang. Langit pucat, lampu jalan padam, jendela rumah nomor 5 menyala. */
function paintTeras(ctx: CanvasRenderingContext2D, dawn = false): void {
  const rng = seededRng(1313);

  // Langit malam (atau fajar yang abu-abu) dan kabut hujan.
  ctx.fillStyle = vertical(
    ctx,
    0,
    620,
    dawn
      ? [
          [0, '#1b2833'],
          [0.6, '#4b5c68'],
          [1, '#7f919b'],
        ]
      : [
          [0, '#05090e'],
          [0.6, '#0d1620'],
          [1, '#16212b'],
        ],
  );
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
  ellipse(ctx, 1450, 298, 14, 8, dawn ? 'rgba(96,106,114,0.85)' : 'rgba(190,215,230,0.85)');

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

  if (dawn) {
    // Rumah nomor 5 di ujung gang: atap rendah dan satu jendela yang menyala.
    poly(ctx, [[1462, 420], [1600, 400], [1600, 650], [1462, 650]], '#10171d');
    poly(ctx, [[1450, 424], [1530, 372], [1600, 392], [1600, 430], [1450, 440]], '#0a0f13');
    ctx.fillStyle = '#e0b878';
    ctx.fillRect(1500, 470, 52, 62);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(1524, 470, 4, 62);
    ctx.fillRect(1500, 498, 52, 4);
    ctx.fillStyle = '#1b2329';
    ctx.fillRect(1462, 650, 138, 10);
  }
}

// ------------------------------------------------------------ ruang tamu

/** `unlit`: listrik sudah padam, kap lampu tidak lagi tampak menyala. */
function paintRuangTamu(ctx: CanvasRenderingContext2D, unlit = false): void {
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
  poly(ctx, [[1040, 452], [1112, 452], [1100, 396], [1052, 396]], unlit ? '#2b2219' : '#c79556');
  poly(ctx, [[1040, 452], [1112, 452], [1108, 462], [1044, 462]], unlit ? '#1c150f' : '#8f6a3a');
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

function paintTangga(ctx: CanvasRenderingContext2D, unlit = false): void {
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
  poly(ctx, [[380, 296], [420, 296], [412, 262], [388, 262]], unlit ? '#2b2219' : '#c79556');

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

function paintLorong(ctx: CanvasRenderingContext2D, unlit = false): void {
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
  ellipse(ctx, 800, 182, 16, 18, unlit ? '#3a3228' : '#d8b377');
  if (!unlit) ellipse(ctx, 800, 182, 7, 8, 'rgba(255,245,215,0.7)');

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

function paintDapur(ctx: CanvasRenderingContext2D, unlit = false): void {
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
  ellipse(ctx, 800, 524, 56, 7, unlit ? '#2b2219' : '#c79556');
}

// ------------------------------------------------------------ lantai atas

/** Dinding polos lantai atas: lambris, lis, dan lantai kayu dengan bintik halus. */
function upstairsShell(ctx: CanvasRenderingContext2D, rng: Rng, floorY: number): void {
  ctx.fillStyle = vertical(ctx, 0, floorY, [
    [0, '#0b0e12'],
    [0.5, '#151a1f'],
    [1, '#11151a'],
  ]);
  ctx.fillRect(0, 0, W, floorY);
  for (let x = 0; x < W; x += 58) {
    ctx.fillStyle = 'rgba(200,220,255,0.022)';
    ctx.fillRect(x, 64, 24, floorY - 64);
  }
  grain(ctx, rng, 0, 0, W, floorY, 1300, 'rgba(255,255,255,0.02)');
  ctx.fillStyle = '#06080b';
  ctx.fillRect(0, 0, W, 64);
  line(ctx, 0, 66, W, 66, 'rgba(200,220,255,0.07)', 3);
  ctx.fillStyle = '#10151a';
  ctx.fillRect(0, floorY - 150, W, 150);
  line(ctx, 0, floorY - 150, W, floorY - 150, 'rgba(200,220,255,0.07)', 3);
  for (let x = 0; x < W; x += 160) {
    ctx.strokeStyle = 'rgba(0,0,0,0.38)';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 16, floorY - 132, 128, 112);
  }
  ctx.fillStyle = '#0b0807';
  ctx.fillRect(0, floorY - 16, W, 16);
  ctx.fillStyle = vertical(ctx, floorY, H, [
    [0, '#241913'],
    [1, '#120d0a'],
  ]);
  ctx.fillRect(0, floorY, W, H - floorY);
  for (let x = -1400; x <= 3000; x += 150) line(ctx, 800 + (x - 800) * 0.22, floorY, x, H, 'rgba(0,0,0,0.35)', 2);
  for (let k = 0; k < 12; k++) {
    const y = floorY + Math.pow(k / 11, 1.5) * (H - floorY);
    for (let x = rng() * 150; x < W; x += 150 + rng() * 120) line(ctx, x, y, x, y + 14 + k * 2, 'rgba(0,0,0,0.3)', 2);
  }
}

/** Jendela berpalang dengan cahaya dingin dan tirai tipis. */
function coldWindow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = '#0a0d10';
  ctx.fillRect(x - 12, y - 12, w + 24, h + 24);
  ctx.fillStyle = vertical(ctx, y, y + h, [
    [0, '#0b151f'],
    [1, '#1c2d3d'],
  ]);
  ctx.fillRect(x, y, w, h);
  line(ctx, x + w / 2, y, x + w / 2, y + h, '#0a0d10', 8);
  line(ctx, x, y + h * 0.5, x + w, y + h * 0.5, '#0a0d10', 8);
  for (let i = 0; i < 7; i++) line(ctx, x + 6 + i * (w / 7), y + 4, x + i * (w / 7), y + h - 4, 'rgba(170,200,230,0.07)', 2);
  poly(ctx, [[x, y], [x + w * 0.22, y], [x + w * 0.16, y + h + 20], [x, y + h + 20]], 'rgba(26,22,24,0.85)');
  poly(ctx, [[x + w, y], [x + w * 0.8, y], [x + w * 0.86, y + h + 20], [x + w, y + h + 20]], 'rgba(26,22,24,0.85)');
  ctx.fillStyle = '#0e1215';
  ctx.fillRect(x - 18, y + h + 12, w + 36, 14);
}

function door(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, knobLeft = false): void {
  ctx.fillStyle = '#0a0806';
  ctx.fillRect(x - 14, y - 14, w + 28, h + 14);
  ctx.fillStyle = vertical(ctx, y, y + h, [
    [0, '#2a1d15'],
    [1, '#1a110c'],
  ]);
  ctx.fillRect(x, y, w, h);
  line(ctx, x + w / 2, y, x + w / 2, y + h, 'rgba(0,0,0,0.35)', 3);
  for (const [fy, fh] of [[y + 24, h * 0.34], [y + h * 0.46, h * 0.46]] as const) {
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.fillRect(x + 18, fy, w - 36, fh);
    line(ctx, x + 18, fy + fh, x + w - 18, fy + fh, 'rgba(255,220,180,0.06)', 2);
  }
  ellipse(ctx, knobLeft ? x + 20 : x + w - 20, y + h * 0.52, 7, 7, '#7a5d34');
}

function paintLantaiAtas(ctx: CanvasRenderingContext2D): void {
  const rng = seededRng(8801);
  const floorY = 690;
  upstairsShell(ctx, rng, floorY);

  // Bukaan tangga di kiri: pagar dan gelap yang turun ke lantai bawah.
  ctx.fillStyle = '#030405';
  ctx.fillRect(30, 230, 230, 460);
  ctx.fillStyle = vertical(ctx, 230, 690, [
    [0, '#05080b'],
    [1, '#0d141b'],
  ]);
  ctx.fillRect(44, 244, 202, 436);
  poly(ctx, [[44, 560], [246, 640], [246, 680], [44, 680]], 'rgba(120,150,180,0.06)');
  line(ctx, 30, 520, 270, 520, '#1b130d', 12);
  for (let x = 44; x < 262; x += 36) line(ctx, x, 520, x, 690, '#150e0a', 8);
  line(ctx, 262, 230, 262, 690, '#1b130d', 14);
  ctx.fillStyle = '#10151a';
  ctx.fillRect(244, 676, 60, 14);

  door(ctx, 380, 230, 190, 430);
  door(ctx, 700, 210, 230, 450);
  // Selot besi baru di sisi luar pintu kamar Raka, catnya lebih terang dari kayunya.
  ctx.fillStyle = '#3a3d3f';
  ctx.fillRect(522, 340, 40, 12);
  ctx.fillStyle = '#1a1c1d';
  ctx.fillRect(536, 336, 8, 20);
  // Papan nama di pintu ruang kerja.
  ctx.fillStyle = '#4a3a22';
  ctx.fillRect(784, 262, 62, 20);
  ctx.fillStyle = 'rgba(210,190,150,0.35)';
  ctx.fillRect(790, 270, 50, 3);

  coldWindow(ctx, 1080, 130, 230, 290);
  poly(ctx, [[1090, 440], [1300, 440], [1420, 690], [1000, 690]], 'rgba(110,140,175,0.045)');

  // Meja kecil dengan pesawat telepon.
  ctx.fillStyle = '#25190f';
  ctx.fillRect(1130, 560, 260, 14);
  ctx.fillRect(1148, 574, 14, 116);
  ctx.fillRect(1358, 574, 14, 116);
  ctx.fillStyle = '#130d08';
  ctx.fillRect(1140, 614, 230, 8);
  poly(ctx, [[1200, 560], [1320, 560], [1304, 516], [1216, 516]], '#16191c');
  ellipse(ctx, 1260, 520, 46, 8, '#1d2125');
  ellipse(ctx, 1260, 536, 20, 10, '#0a0c0e');
  poly(ctx, [[1190, 508], [1330, 508], [1322, 496], [1198, 496]], '#1a1e22');
  ellipse(ctx, 1196, 502, 12, 6, '#101316');
  ellipse(ctx, 1324, 502, 12, 6, '#101316');
  line(ctx, 1340, 540, 1392, 604, '#0b0d0f', 3);

  // Bingkai-bingkai di antara pintu, satu di antaranya kosong.
  for (const [fx, fy, fw, fh, empty] of [[610, 260, 56, 76, false], [990, 250, 62, 84, true]] as const) {
    ctx.fillStyle = '#1a120d';
    ctx.fillRect(fx, fy, fw, fh);
    ctx.fillStyle = empty ? '#07090b' : '#4a4034';
    ctx.fillRect(fx + 7, fy + 7, fw - 14, fh - 14);
  }
  // Karpet panjang.
  poly(ctx, [[360, 780], [1180, 780], [1260, H], [280, H]], '#1b0e10');
  poly(ctx, [[392, 796], [1148, 796], [1210, H], [330, H]], '#140a0c');
  ctx.strokeStyle = 'rgba(180,140,90,0.14)';
  ctx.lineWidth = 3;
  ctx.strokeRect(430, 806, 740, 5);
}

// ------------------------------------------------------------ kamar Raka

function paintKamarRaka(ctx: CanvasRenderingContext2D): void {
  const rng = seededRng(8802);
  const floorY = 700;
  upstairsShell(ctx, rng, floorY);

  coldWindow(ctx, 600, 150, 240, 250);
  poly(ctx, [[610, 420], [830, 420], [980, 800], [480, 800]], 'rgba(110,140,175,0.05)');

  // Tempat tidur tanpa seprai di kiri.
  ctx.fillStyle = '#0d0907';
  ctx.fillRect(90, 470, 14, 250);
  ctx.fillRect(400, 500, 14, 220);
  ctx.fillRect(90, 440, 330, 20);
  poly(ctx, [[104, 560], [400, 560], [420, 620], [90, 620]], '#2e2d2a');
  poly(ctx, [[104, 540], [400, 540], [400, 562], [104, 562]], '#3a3935');
  ctx.fillStyle = '#15110e';
  ctx.fillRect(100, 600, 310, 22);
  ellipse(ctx, 160, 528, 46, 14, '#3d3b37');
  for (let i = 0; i < 5; i++) line(ctx, 120 + i * 62, 566, 130 + i * 62, 614, 'rgba(0,0,0,0.2)', 2);

  // Meja belajar di bawah jendela, buku-buku tersusun rapi, lampu belajar padam.
  ctx.fillStyle = '#2a1d13';
  ctx.fillRect(500, 560, 380, 16);
  ctx.fillStyle = '#18100a';
  ctx.fillRect(516, 576, 16, 124);
  ctx.fillRect(848, 576, 16, 124);
  ctx.fillRect(532, 600, 316, 70);
  line(ctx, 690, 600, 690, 670, 'rgba(0,0,0,0.4)', 3);
  for (const [bx, bw, bh, c] of [[540, 26, 70, '#2b3a44'], [568, 22, 58, '#4a2a22'], [592, 30, 76, '#26352a'], [624, 20, 64, '#403a26']] as const) {
    ctx.fillStyle = c;
    ctx.fillRect(bx, 560 - bh, bw, bh);
  }
  poly(ctx, [[760, 560], [820, 560], [800, 540], [770, 540]], '#1a1d1f');
  line(ctx, 790, 540, 770, 500, '#1a1d1f', 5);
  poly(ctx, [[740, 500], [790, 488], [800, 508], [756, 516]], '#232629');
  ctx.fillStyle = '#6a6254';
  ctx.fillRect(660, 546, 70, 14);
  // Kursi diletakkan rapi di bawah meja.
  ctx.fillStyle = '#1a120c';
  ctx.fillRect(600, 598, 160, 14);
  ctx.fillRect(610, 612, 10, 88);
  ctx.fillRect(740, 612, 10, 88);

  // Lemari pakaian kayu di kanan tengah.
  ctx.fillStyle = '#0c0907';
  ctx.fillRect(966, 366, 290, 344);
  ctx.fillStyle = vertical(ctx, 380, 700, [
    [0, '#2c1f16'],
    [1, '#1b120c'],
  ]);
  ctx.fillRect(980, 380, 262, 310);
  line(ctx, 1111, 380, 1111, 690, '#0a0705', 4);
  for (const x of [992, 1122]) {
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.fillRect(x, 396, 108, 120);
    ctx.fillRect(x, 536, 108, 140);
  }
  ellipse(ctx, 1098, 540, 6, 6, '#7a5d34');
  ellipse(ctx, 1124, 540, 6, 6, '#7a5d34');
  ctx.fillStyle = '#0a0705';
  ctx.fillRect(966, 690, 290, 24);

  // Pintu keluar di kanan; sisi dalamnya penuh goresan di bagian bawah, setinggi anak-anak.
  ctx.fillStyle = '#0a0806';
  ctx.fillRect(1284, 176, 254, 500);
  ctx.fillStyle = vertical(ctx, 190, 676, [
    [0, '#281c14'],
    [1, '#19110b'],
  ]);
  ctx.fillRect(1300, 190, 222, 486);
  ctx.fillStyle = 'rgba(0,0,0,0.26)';
  ctx.fillRect(1318, 210, 186, 190);
  ctx.fillRect(1318, 424, 186, 230);
  ellipse(ctx, 1334, 440, 7, 7, '#7a5d34');
  for (let i = 0; i < 26; i++) {
    const gx = 1330 + rng() * 160;
    const gy = 500 + rng() * 150;
    line(ctx, gx, gy, gx + (rng() - 0.5) * 22, gy + 16 + rng() * 40, `rgba(215,190,150,${0.1 + rng() * 0.16})`, 1.5);
  }
  // Satu garis yang lebih dalam dan lurus dari engsel ke gagang.
  line(ctx, 1342, 470, 1496, 520, 'rgba(210,180,140,0.18)', 2);
  poly(ctx, [[1300, 676], [1522, 676], [1600, 760], [1260, 760]], 'rgba(120,155,185,0.04)');
}

// ------------------------------------------------------------ ruang kerja

/** `night`: ruang kerja seperti diingat rumah dari malam itu (lampu meja menyala, laci ditarik, kursi bergeser). */
function paintRuangKerja(ctx: CanvasRenderingContext2D, night = false): void {
  const rng = seededRng(8803);
  const floorY = 710;
  upstairsShell(ctx, rng, floorY);
  // Dinding diberi panel kayu gelap, ruangan seorang yang dihormati.
  for (let x = 0; x < W; x += 110) {
    ctx.fillStyle = 'rgba(40,26,16,0.5)';
    ctx.fillRect(x + 6, 90, 98, floorY - 260);
    ctx.fillStyle = 'rgba(255,220,180,0.03)';
    ctx.fillRect(x + 6, 90, 98, 4);
  }

  coldWindow(ctx, 650, 130, 300, 270);
  poly(ctx, [[660, 420], [940, 420], [1160, 820], [450, 820]], 'rgba(110,140,175,0.05)');

  // Pintu keluar di kiri.
  door(ctx, 30, 200, 180, 460, true);

  // Piagam dan foto berjejer di dinding kanan.
  const frames: [number, number, number, number, string][] = [
    [1170, 150, 120, 84, '#6e6552'],
    [1310, 150, 130, 84, '#5c5a52'],
    [1170, 252, 70, 60, '#3a4650'],
    [1262, 252, 178, 60, '#6a6252'],
  ];
  for (const [fx, fy, fw, fh, c] of frames) {
    ctx.fillStyle = '#1d140d';
    ctx.fillRect(fx - 6, fy - 6, fw + 12, fh + 12);
    ctx.fillStyle = c;
    ctx.fillRect(fx, fy, fw, fh);
    for (let i = 0; i < 4; i++) line(ctx, fx + 10, fy + 14 + i * (fh / 5), fx + fw - 10 - rng() * 30, fy + 14 + i * (fh / 5), 'rgba(40,30,20,0.35)', 2);
  }
  // Satu foto kosong dengan bekas bingkai yang diambil.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(1130, 120, 8, 8);

  // Lemari arsip besi.
  ctx.fillStyle = '#0a0d0f';
  ctx.fillRect(1180, 340, 280, 380);
  ctx.fillStyle = vertical(ctx, 350, 710, [
    [0, '#2c3236'],
    [1, '#1a1e21'],
  ]);
  ctx.fillRect(1194, 352, 252, 356);
  for (let i = 0; i < 4; i++) {
    const y = 360 + i * 88;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(1204, y, 232, 80);
    ctx.fillStyle = '#4a5054';
    ctx.fillRect(1290, y + 20, 60, 8);
    ctx.fillStyle = '#9a9a8c';
    ctx.fillRect(1296, y + 40, 48, 22);
    ctx.fillStyle = '#c8c4b0';
    ctx.fillRect(1299, y + 43, 42, 16);
  }

  // Meja kerja besar, kursi berlengan, dan pemutar kaset kecil di sudutnya.
  ctx.fillStyle = '#2a1c12';
  ctx.fillRect(470, 530, 660, 22);
  ctx.fillStyle = '#18100a';
  ctx.fillRect(490, 552, 620, 150);
  ctx.fillRect(490, 552, 24, 168);
  ctx.fillRect(1086, 552, 24, 168);
  line(ctx, 800, 556, 800, 700, 'rgba(0,0,0,0.5)', 3);
  line(ctx, 470, 531, 1130, 531, 'rgba(255,220,180,0.1)', 2);
  ctx.fillStyle = '#1d1d1d';
  ctx.fillRect(520, 506, 120, 24);
  ctx.fillStyle = '#5a5648';
  ctx.fillRect(700, 516, 130, 14);
  ctx.fillStyle = '#6a6252';
  ctx.fillRect(860, 508, 80, 22);
  ctx.fillStyle = '#9a9484';
  ctx.fillRect(1010, 498, 82, 32);
  ctx.fillStyle = '#262626';
  ctx.fillRect(1018, 506, 66, 16);
  ellipse(ctx, 1036, 514, 5, 5, '#0c0c0c');
  ellipse(ctx, 1066, 514, 5, 5, '#0c0c0c');
  // Kursi pemilik ruangan, menghadap ke jendela. Pada ingatan malam itu kursinya terdorong ke samping.
  const cdx = night ? -110 : 0;
  ctx.fillStyle = '#120c08';
  ctx.fillRect(710 + cdx, 410, 120, 150);
  ctx.fillStyle = '#1b130d';
  ctx.fillRect(696 + cdx, 400, 148, 26);
  line(ctx, 770 + cdx, 560, 770 + cdx, 700, '#0b0705', 8);
  poly(ctx, [[460, H], [1140, H], [1060, 790], [540, 790]], '#1a0f10');

  if (night) {
    // Laci kanan ditarik keluar, selembar kertas menyembul dari dalamnya.
    poly(ctx, [[812, 552], [1080, 552], [1100, 598], [792, 598]], '#3a2718');
    ctx.fillStyle = '#0b0705';
    ctx.fillRect(812, 552, 268, 12);
    poly(ctx, [[858, 548], [930, 538], [942, 562], [868, 568]], 'rgba(222,206,170,0.75)');
    // Lampu meja berkap hijau dan kolam cahaya hangat di atas meja dan dinding.
    const pool = ctx.createRadialGradient(610, 520, 10, 610, 520, 420);
    pool.addColorStop(0, 'rgba(255,196,120,0.34)');
    pool.addColorStop(1, 'rgba(255,196,120,0)');
    ctx.fillStyle = pool;
    ctx.fillRect(160, 200, 900, 640);
    ellipse(ctx, 650, 546, 230, 20, 'rgba(255,205,140,0.16)');
    ellipse(ctx, 572, 528, 28, 6, '#120d07');
    line(ctx, 572, 526, 590, 474, '#1a140c', 6);
    poly(ctx, [[560, 442], [644, 464], [628, 500], [558, 480]], '#2b5a44');
    poly(ctx, [[566, 452], [640, 470], [630, 486], [564, 470]], 'rgba(255,214,150,0.5)');
  }
}

// ------------------------------------------------------------ kamar Nadia

function paintKamarNadia(ctx: CanvasRenderingContext2D): void {
  const rng = seededRng(8804);
  const floorY = 700;
  upstairsShell(ctx, rng, floorY);

  // Pintu keluar di kiri.
  door(ctx, 30, 210, 190, 450, true);
  // Poster pudar di dinding antara pintu dan meja rias.
  ctx.fillStyle = '#272a26';
  ctx.fillRect(290, 300, 120, 160);
  ctx.fillStyle = '#323830';
  ctx.fillRect(300, 312, 100, 100);
  line(ctx, 300, 312, 400, 412, 'rgba(0,0,0,0.25)', 2);

  // Meja rias dengan cermin dan lampu kecil.
  ctx.fillStyle = '#0b0807';
  ctx.fillRect(490, 210, 330, 330);
  const glass = ctx.createLinearGradient(0, 220, 0, 530);
  glass.addColorStop(0, '#18242d');
  glass.addColorStop(1, '#0e171e');
  ctx.fillStyle = glass;
  ctx.fillRect(502, 224, 306, 300);
  line(ctx, 520, 240, 640, 510, 'rgba(180,210,235,0.06)', 18);
  line(ctx, 700, 240, 780, 400, 'rgba(180,210,235,0.04)', 12);
  ctx.fillStyle = '#2b1e15';
  ctx.fillRect(480, 560, 350, 20);
  ctx.fillStyle = '#18100a';
  ctx.fillRect(496, 580, 14, 120);
  ctx.fillRect(796, 580, 14, 120);
  ctx.fillRect(510, 590, 286, 42);
  ellipse(ctx, 650, 612, 6, 6, '#7a5d34');
  poly(ctx, [[600, 560], [660, 560], [650, 526], [610, 526]], '#2a2118');
  ellipse(ctx, 740, 548, 14, 12, '#2d3a40');
  ctx.fillStyle = '#3a2b24';
  ctx.fillRect(540, 546, 14, 14);
  ctx.fillRect(560, 540, 10, 20);
  // Kotak kayu kecil di lantai, di bawah meja rias.
  ctx.fillStyle = '#1f150d';
  ctx.fillRect(540, 710, 260, 70);
  ctx.fillStyle = '#2d2016';
  ctx.fillRect(540, 706, 260, 16);
  ctx.fillStyle = '#6a6040';
  ctx.fillRect(660, 722, 20, 14);
  // Kain penutup yang tersampir di atas kotak.
  poly(ctx, [[536, 706], [804, 706], [790, 732], [700, 746], [600, 738], [548, 730]], '#2a3038');
  line(ctx, 620, 708, 612, 736, 'rgba(0,0,0,0.3)', 3);
  line(ctx, 720, 708, 726, 744, 'rgba(0,0,0,0.3)', 3);
  // Foto polaroid terselip di cermin meja rias.
  ctx.fillStyle = '#c7c1b0';
  ctx.fillRect(706, 470, 36, 42);
  ctx.fillStyle = '#4a4a44';
  ctx.fillRect(710, 474, 28, 28);

  coldWindow(ctx, 890, 150, 190, 260);
  poly(ctx, [[900, 430], [1070, 430], [1180, 760], [790, 760]], 'rgba(110,140,175,0.04)');

  // Rak buku tinggi di kanan, buku-bukunya tersusun terlalu rapi.
  ctx.fillStyle = '#0b0807';
  ctx.fillRect(1090, 190, 380, 470);
  ctx.fillStyle = '#1c130c';
  ctx.fillRect(1104, 204, 352, 442);
  for (let r = 0; r < 4; r++) {
    const y = 214 + r * 108;
    ctx.fillStyle = '#2a1c12';
    ctx.fillRect(1104, y + 94, 352, 14);
    let x = 1114;
    while (x < 1440) {
      const bw = 12 + Math.floor(rng() * 16);
      const bh = 64 + Math.floor(rng() * 28);
      const c = ['#2b3a44', '#4a2a22', '#26352a', '#403a26', '#3a2a40', '#463a30'][Math.floor(rng() * 6)];
      ctx.fillStyle = c;
      ctx.fillRect(x, y + 94 - bh, bw, bh);
      x += bw + 1;
    }
  }
  // Satu buku bersampul gelap menonjol sedikit dari deretan kedua.
  ctx.fillStyle = '#251c16';
  ctx.fillRect(1260, 326, 22, 84);
  ctx.fillStyle = '#7a6a3c';
  ctx.fillRect(1266, 400, 10, 6);

  // Tempat tidur tunggal di dasar dinding tengah.
  ctx.fillStyle = '#16100c';
  ctx.fillRect(880, 600, 170, 100);
  poly(ctx, [[880, 590], [1050, 590], [1060, 620], [870, 620]], '#38403a');
  poly(ctx, [[1100, 706], [1470, 706], [1540, 780], [1030, 780]], '#16100c');
  poly(ctx, [[450, 800], [1150, 800], [1220, H], [380, H]], '#1a1210');
}

// ------------------------------------------------------------ rumah Pak Hadi (nomor 5)

function paintRumahHadi(ctx: CanvasRenderingContext2D): void {
  const rng = seededRng(5005);

  // Dinding papan yang hangat: satu-satunya ruangan yang tidak dingin.
  ctx.fillStyle = vertical(ctx, 0, 700, [
    [0, '#1c160f'],
    [0.5, '#2c2217'],
    [1, '#22190f'],
  ]);
  ctx.fillRect(0, 0, W, 700);
  for (let x = 0; x < W; x += 46) line(ctx, x, 80, x, 700, 'rgba(0,0,0,0.22)', 2);
  grain(ctx, rng, 0, 0, W, 700, 1100, 'rgba(255,230,190,0.025)');
  ctx.fillStyle = '#120d08';
  ctx.fillRect(0, 0, W, 96);
  line(ctx, 0, 96, W, 96, 'rgba(255,220,170,0.08)', 3);

  // Lantai papan dan tikar anyaman di bawah kursi.
  ctx.fillStyle = vertical(ctx, 700, H, [
    [0, '#2a1d12'],
    [1, '#160f09'],
  ]);
  ctx.fillRect(0, 700, W, 200);
  for (let x = -200; x <= W + 200; x += 130) line(ctx, 800 + (x - 800) * 0.6, 700, x, H, 'rgba(0,0,0,0.35)', 2);
  poly(ctx, [[440, 760], [920, 760], [980, 880], [380, 880]], '#3b2b1b');
  for (let i = 0; i < 9; i++) line(ctx, 460 + i * 56, 764, 410 + i * 66, 876, 'rgba(0,0,0,0.2)', 2);

  // Lampu bohlam yang menggantung.
  line(ctx, 650, 96, 650, 160, '#0a0705', 3);
  ellipse(ctx, 650, 172, 15, 17, '#ffe2a8');
  ellipse(ctx, 650, 172, 46, 50, 'rgba(255,214,140,0.14)');

  // Rak buku jaga di kiri: dua belas buku saku bersampul plastik, satu jilid per tahun.
  ctx.fillStyle = '#0e0a06';
  ctx.fillRect(110, 180, 340, 520);
  ctx.fillStyle = '#20160d';
  ctx.fillRect(122, 192, 316, 496);
  for (let r = 0; r < 3; r++) {
    const top = 204 + r * 150;
    ctx.fillStyle = '#34261a';
    ctx.fillRect(122, top + 130, 316, 16);
    for (let k = 0; k < 4; k++) {
      const year = 2015 + r * 4 + k;
      const bx = 138 + k * 74;
      ctx.fillStyle = ['#3b4a52', '#4a4338', '#33463c', '#4a3a3a'][(r + k) % 4];
      ctx.fillRect(bx, top + 14, 64, 116);
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fillRect(bx + 4, top + 18, 8, 108);
      ctx.fillStyle = '#cfc6a8';
      ctx.fillRect(bx + 14, top + 56, 40, 20);
      ctx.fillStyle = '#3a342a';
      ctx.font = 'bold 12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(year), bx + 34, top + 71);
    }
  }
  ctx.fillStyle = '#2a1d12';
  ctx.fillRect(140, 660, 280, 26);

  // Kursi rotan dan Pak Hadi yang duduk menghadap jendela.
  ctx.fillStyle = '#4a3320';
  poly(ctx, [[560, 346], [720, 346], [732, 580], [548, 580]], '#3d2a1a');
  for (let i = 0; i < 9; i++) {
    line(ctx, 566 + i * 18, 352, 560 + i * 19, 574, 'rgba(0,0,0,0.3)', 2);
    line(ctx, 556, 360 + i * 24, 724, 360 + i * 24, 'rgba(0,0,0,0.25)', 2);
  }
  ctx.fillStyle = '#2d2013';
  ctx.fillRect(540, 580, 200, 22);
  ctx.fillRect(552, 602, 14, 108);
  ctx.fillRect(716, 602, 14, 108);
  ellipse(ctx, 640, 418, 34, 38, '#2b2622');
  ellipse(ctx, 640, 396, 34, 22, '#8a877f');
  poly(ctx, [[586, 560], [594, 466], [686, 466], [698, 560]], '#3f4a42');
  poly(ctx, [[596, 560], [588, 640], [692, 640], [686, 560]], '#26201a');
  line(ctx, 604, 480, 590, 560, 'rgba(0,0,0,0.35)', 12);
  line(ctx, 678, 480, 692, 560, 'rgba(0,0,0,0.35)', 12);

  // Jendela menghadap rumah nomor 7: dinding dapur, kanopi seng, dan jendela kamar di atasnya.
  ctx.fillStyle = '#0c0805';
  ctx.fillRect(808, 160, 284, 290);
  ctx.fillStyle = vertical(ctx, 176, 440, [
    [0, '#58697a'],
    [1, '#94a4ae'],
  ]);
  ctx.fillRect(822, 174, 256, 266);
  poly(ctx, [[846, 300], [1000, 300], [1000, 440], [846, 440]], '#161d23');
  poly(ctx, [[836, 304], [1010, 304], [1010, 322], [830, 322]], '#262f36');
  poly(ctx, [[870, 380], [990, 380], [1000, 372], [866, 372]], '#2c353c');
  ctx.fillStyle = '#26323c';
  ctx.fillRect(912, 330, 52, 38);
  ctx.fillStyle = '#0e1318';
  ctx.fillRect(922, 252, 40, 46);
  line(ctx, 950, 174, 950, 440, '#0c0805', 8);
  line(ctx, 822, 307, 1078, 307, '#0c0805', 6);
  for (let i = 0; i < 18; i++) line(ctx, 830 + rng() * 240, 180 + rng() * 40, 828 + rng() * 240, 214 + rng() * 120, 'rgba(210,225,235,0.09)', 2);
  poly(ctx, [[822, 174], [868, 174], [850, 440], [822, 440]], '#6b5236');
  poly(ctx, [[1078, 174], [1036, 174], [1052, 440], [1078, 440]], '#6b5236');

  // Meja kecil di bawah jendela: teko, dua cangkir, radio mati, dan buku saku.
  ctx.fillStyle = '#2f2114';
  ctx.fillRect(790, 616, 300, 22);
  ctx.fillRect(806, 638, 14, 74);
  ctx.fillRect(1060, 638, 14, 74);
  ellipse(ctx, 850, 596, 24, 19, '#7b8a8a');
  ctx.fillStyle = '#5d6a6a';
  ctx.fillRect(868, 586, 22, 6);
  ellipse(ctx, 920, 604, 12, 11, '#c8c2b0');
  ellipse(ctx, 952, 604, 12, 11, '#c8c2b0');
  ctx.fillStyle = '#2a3238';
  ctx.fillRect(1000, 568, 56, 46);
  ellipse(ctx, 1018, 592, 10, 10, '#171c20');
  line(ctx, 1036, 580, 1048, 580, '#555e64', 3);
  ctx.fillStyle = '#4a3a3a';
  ctx.fillRect(962, 606, 28, 10);

  // Kalender kertas dengan satu angka yang dilingkari.
  ctx.fillStyle = '#d8d0b8';
  ctx.fillRect(1140, 200, 170, 260);
  ctx.fillStyle = '#34463a';
  ctx.fillRect(1140, 200, 170, 70);
  ctx.fillStyle = '#e8e0c8';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('NOVEMBER', 1225, 252);
  ctx.textAlign = 'center';
  ctx.font = '12px Georgia, serif';
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 7; c++) {
      const day = r * 7 + c + 1;
      if (day > 30) continue;
      const x = 1152 + c * 21;
      const y = 292 + r * 32;
      ctx.fillStyle = '#3a342a';
      ctx.fillText(String(day), x + 8, y + 17);
      // Hari-hari sebelum tanggal sembilan dicoret, tanggal sembilan dilingkari merah.
      if (day < 9) line(ctx, x + 1, y + 4, x + 15, y + 20, 'rgba(60,40,30,0.6)', 2);
    }
  }
  ctx.beginPath();
  ctx.arc(1152 + 1 * 21 + 8, 292 + 1 * 32 + 12, 14, 0, Math.PI * 2);
  ctx.strokeStyle = '#8a2a22';
  ctx.lineWidth = 3;
  ctx.stroke();
  ellipse(ctx, 1225, 204, 4, 4, '#1a120c');

  // Jam dinding kecil di atas pintu.
  ellipse(ctx, 1480, 180, 30, 30, '#cfc6a8');
  ellipse(ctx, 1480, 180, 24, 24, '#2a251c');
  line(ctx, 1480, 180, 1480, 162, '#cfc6a8', 3);
  line(ctx, 1480, 180, 1492, 186, '#cfc6a8', 3);

  // Pintu ke jalan di kanan, payung tergantung di sampingnya.
  ctx.fillStyle = '#0c0805';
  ctx.fillRect(1368, 214, 224, 486);
  ctx.fillStyle = vertical(ctx, 230, 690, [
    [0, '#4a3722'],
    [1, '#2c1f12'],
  ]);
  ctx.fillRect(1384, 226, 192, 464);
  ctx.fillStyle = 'rgba(120,140,155,0.55)';
  ctx.fillRect(1420, 262, 120, 150);
  line(ctx, 1480, 262, 1480, 412, '#2a1c10', 5);
  line(ctx, 1420, 337, 1540, 337, '#2a1c10', 5);
  ellipse(ctx, 1404, 470, 8, 8, '#8a6a3a');
  line(ctx, 1344, 300, 1344, 470, '#14100c', 6);
  poly(ctx, [[1344, 300], [1318, 340], [1370, 340]], '#14100c');
  poly(ctx, [[1336, 470], [1352, 470], [1360, 520], [1328, 520]], '#14100c');
}

// ------------------------------------------------------------ ruang di bawah tangga

function paintRuangRahasia(ctx: CanvasRenderingContext2D): void {
  const rng = seededRng(8805);

  // Dinding kayu tua dan langit-langit miring (di bawah anak tangga).
  ctx.fillStyle = vertical(ctx, 0, H, [
    [0, '#07090b'],
    [0.5, '#12151a'],
    [1, '#0b0d10'],
  ]);
  ctx.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 54) {
    ctx.fillStyle = 'rgba(190,210,240,0.025)';
    ctx.fillRect(x, 0, 22, 740);
  }
  grain(ctx, rng, 0, 0, W, H, 1500, 'rgba(255,255,255,0.02)');
  poly(ctx, [[0, 0], [W, 0], [W, 240], [0, 70]], '#040506');
  for (let i = 0; i < 9; i++) {
    line(ctx, i * 200, 70 + i * 21, i * 200 + 90, 70 + i * 21 + 12, 'rgba(255,255,255,0.03)', 3);
  }
  poly(ctx, [[0, 70], [W, 240], [W, 262], [0, 92]], 'rgba(0,0,0,0.7)');

  // Lantai papan, bersih dari debu di bagian tengah.
  ctx.fillStyle = vertical(ctx, 740, H, [
    [0, '#1c1511'],
    [1, '#0e0a08'],
  ]);
  ctx.fillRect(0, 740, W, 160);
  for (let x = 0; x <= W; x += 120) line(ctx, x, 740, x - 60, H, 'rgba(0,0,0,0.4)', 3);
  line(ctx, 0, 740, W, 740, 'rgba(255,255,255,0.05)', 2);
  ellipse(ctx, 840, 760, 420, 28, 'rgba(160,185,210,0.05)');

  // Rak kayu di kiri dengan kotak kardus.
  ctx.fillStyle = '#0a0806';
  ctx.fillRect(110, 400, 400, 340);
  ctx.fillStyle = '#1b130d';
  ctx.fillRect(122, 412, 376, 14);
  ctx.fillRect(122, 600, 376, 14);
  ctx.fillRect(122, 728, 376, 12);
  ctx.fillStyle = '#4a4036';
  ctx.fillRect(150, 480, 320, 120);
  ctx.fillStyle = '#5a5044';
  ctx.fillRect(150, 470, 320, 14);
  line(ctx, 310, 470, 310, 600, 'rgba(0,0,0,0.3)', 3);
  ctx.fillStyle = '#8a8070';
  ctx.fillRect(280, 520, 60, 34);
  ctx.fillStyle = '#2b2620';
  ctx.fillRect(170, 628, 110, 100);
  ctx.fillRect(300, 650, 90, 78);
  for (let i = 0; i < 6; i++) line(ctx, 160, 436 + i * 5, 190 + rng() * 70, 436 + i * 5, 'rgba(255,255,255,0.05)', 2);

  // Dinding tengah penuh goresan hitungan, kelompok lima-lima.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(440, 190, 520, 300);
  const marks = 21;
  for (let i = 0; i < marks; i++) {
    const g = Math.floor(i / 5);
    const k = i % 5;
    const gx = 470 + (g % 6) * 80;
    const gy = 230 + Math.floor(g / 6) * 100;
    if (k < 4) line(ctx, gx + k * 12, gy, gx + k * 12 + 1, gy + 46, 'rgba(215,195,160,0.32)', 2);
    else line(ctx, gx - 6, gy + 38, gx + 52, gy + 6, 'rgba(215,195,160,0.32)', 2);
  }
  // Sebuah tangan kecil tergores di bagian bawah, tinggi anak yang duduk.
  for (let i = 0; i < 7; i++) line(ctx, 520 + i * 9, 430, 524 + i * 9 + (rng() - 0.5) * 5, 462 + rng() * 14, 'rgba(215,195,160,0.18)', 2);

  // Selimut tebal terlipat setengah di lantai, bantal tipis di dekat dinding.
  poly(ctx, [[640, 742], [1100, 742], [1150, 800], [600, 800]], '#2c3a46');
  poly(ctx, [[640, 742], [1100, 742], [1090, 760], [650, 760]], '#38495a');
  poly(ctx, [[700, 780], [1040, 780], [1070, 806], [670, 806]], '#24303a');
  for (let i = 0; i < 6; i++) line(ctx, 660 + i * 80, 746, 650 + i * 84, 800, 'rgba(0,0,0,0.25)', 3);
  ellipse(ctx, 700, 738, 52, 16, '#46505a');
  // Senter kecil dan kemasan makanan kosong di samping selimut.
  ctx.fillStyle = '#25282b';
  ctx.fillRect(1130, 770, 44, 14);
  ellipse(ctx, 1176, 777, 8, 8, '#2f3438');
  ctx.fillStyle = '#4a4538';
  ctx.fillRect(1198, 776, 36, 20);

  // Bukaan papan di kanan, tempat Arka masuk: celah terang redup dari kaki tangga.
  ctx.fillStyle = '#030405';
  ctx.fillRect(1350, 230, 230, 520);
  ctx.fillStyle = vertical(ctx, 250, 740, [
    [0, '#0f1a25'],
    [1, '#1b2b3a'],
  ]);
  ctx.fillRect(1372, 252, 190, 488);
  poly(ctx, [[1372, 252], [1440, 252], [1372, 740]], 'rgba(0,0,0,0.5)');
  poly(ctx, [[1372, 740], [1562, 740], [1380, 900], [1160, 900]], 'rgba(120,150,180,0.05)');
  ctx.fillStyle = '#16110d';
  ctx.fillRect(1350, 230, 22, 520);
  ellipse(ctx, 1361, 520, 5, 5, '#7a5d34');
}

// ------------------------------------------------------------ Bab 5: ruangan yang sama, isi berbeda

/** Bab 5: pagi tidak masuk. Jendela ruang tamu kembali hitam seperti tengah malam. */
function paintRuangTamuGelap(ctx: CanvasRenderingContext2D): void {
  paintRuangTamu(ctx, true);
  ctx.fillStyle = vertical(ctx, 142, 426, [
    [0, '#040506'],
    [1, '#080a0c'],
  ]);
  ctx.fillRect(584, 142, 232, 284);
  line(ctx, 700, 142, 700, 426, '#0c0a09', 8);
  line(ctx, 584, 284, 816, 284, '#0c0a09', 8);
}

/** Bab 5: lorong yang terasa lebih panjang. Ujung lama tertutup gelap dan lorong terus menyempit ke dalam. */
function paintLorongPanjang(ctx: CanvasRenderingContext2D): void {
  paintLorong(ctx, true);
  const rng = seededRng(5530);
  ctx.fillStyle = '#050403';
  ctx.fillRect(620, 300, 360, 300);
  const cx = 800;
  const cy = 450;
  const box = (k: number): [number, number, number, number] => {
    const scale = Math.pow(0.62, k);
    const w = 360 * scale;
    const h = 300 * scale;
    return [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2];
  };
  for (let k = 0; k < 4; k++) {
    const [x0, y0, x1, y1] = box(k);
    const [a0, b0, a1, b1] = box(k + 1);
    const dim = Math.max(0, 0.9 - k * 0.2);
    const shade = (r: number, g: number, b: number): string =>
      `rgb(${Math.round(r * dim)},${Math.round(g * dim)},${Math.round(b * dim)})`;
    poly(ctx, [[x0, y0], [x1, y0], [a1, b0], [a0, b0]], shade(16, 12, 9));
    poly(ctx, [[x0, y1], [x1, y1], [a1, b1], [a0, b1]], shade(28, 19, 13));
    poly(ctx, [[x0, y0], [a0, b0], [a0, b1], [x0, y1]], shade(24, 18, 14));
    poly(ctx, [[x1, y0], [a1, b0], [a1, b1], [x1, y1]], shade(24, 18, 14));
    // Pintu-pintu kecil di dinding lanjutan, selalu satu tingkat lebih jauh dari yang bisa dijangkau.
    const midY = (y0 + y1) / 2;
    const dh = (y1 - y0) * 0.5;
    const dw = (a0 - x0) * 0.46;
    for (const side of [-1, 1]) {
      const wallX = side < 0 ? x0 + (a0 - x0) * 0.22 : x1 + (a1 - x1) * 0.22;
      ctx.fillStyle = `rgba(4,3,2,${0.9 - k * 0.12})`;
      ctx.fillRect(side < 0 ? wallX : wallX - dw, midY - dh * 0.1, dw, dh * 0.6);
    }
    // Karpet melanjut ke dalam.
    poly(ctx, [[cx - 92 * Math.pow(0.62, k), y1], [cx + 92 * Math.pow(0.62, k), y1], [cx + 92 * Math.pow(0.62, k + 1), b1], [cx - 92 * Math.pow(0.62, k + 1), b1]], `rgba(36,16,16,${dim})`);
  }
  // Di paling dalam, ambang dengan cahaya dingin yang tidak pernah terasa lebih dekat.
  const [fx0, fy0, fx1, fy1] = box(4);
  ctx.fillStyle = '#1a2431';
  ctx.fillRect(fx0, fy0, fx1 - fx0, fy1 - fy0);
  ctx.fillStyle = 'rgba(120,150,180,0.12)';
  ctx.fillRect(fx0 - 6, fy0 - 6, fx1 - fx0 + 12, fy1 - fy0 + 12);
  grain(ctx, rng, 620, 300, 360, 300, 260, 'rgba(255,255,255,0.025)');
}

/** Bab 5: meja disiapkan untuk lima orang. Kursi kelima di ujung kanan ditarik setengah jengkal. */
function paintDapurTamu(ctx: CanvasRenderingContext2D): void {
  paintDapur(ctx, true);
  // Taplak pucat dan lima piring yang hangat (uap tipis naik).
  poly(ctx, [[440, 706], [1160, 706], [1260, 800], [340, 800]], 'rgba(235,228,215,0.07)');
  const plates: [number, number, number][] = [
    [640, 736, 52],
    [960, 736, 52],
    [500, 772, 62],
    [1100, 772, 62],
    [1196, 790, 56],
  ];
  for (const [px, py, rx] of plates) {
    ellipse(ctx, px, py, rx, rx * 0.2, 'rgba(228,224,208,0.34)');
    ellipse(ctx, px, py, rx * 0.62, rx * 0.12, 'rgba(20,14,10,0.35)');
    for (const dx of [-0.25, 0.1, 0.35]) {
      ctx.beginPath();
      ctx.moveTo(px + dx * rx, py - 4);
      ctx.bezierCurveTo(px + dx * rx - 12, py - 28, px + dx * rx + 14, py - 50, px + dx * rx, py - 74);
      ctx.strokeStyle = 'rgba(225,230,235,0.09)';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
  }
  // Sendok piring kelima terbalik.
  line(ctx, 1170, 784, 1226, 790, 'rgba(210,205,190,0.5)', 5);
  ellipse(ctx, 1160, 783, 10, 6, 'rgba(210,205,190,0.5)');
  // Kursi kelima, ditarik keluar ke arah pemain.
  ctx.save();
  ctx.translate(1318, 770);
  ctx.rotate(0.12);
  ctx.scale(0.82, 0.82);
  ctx.fillStyle = '#3a2a1c';
  ctx.fillRect(-100, -130, 18, 210);
  ctx.fillRect(82, -130, 18, 210);
  ctx.fillRect(-100, -140, 200, 18);
  ctx.fillRect(-92, -96, 184, 12);
  ctx.fillRect(-92, -58, 184, 12);
  ctx.fillStyle = '#4a3624';
  ctx.fillRect(-110, -8, 220, 30);
  ctx.fillStyle = 'rgba(255,230,190,0.2)';
  ctx.fillRect(-110, -8, 220, 5);
  ctx.fillStyle = '#3a2a1c';
  ctx.fillRect(-100, 22, 16, 112);
  ctx.fillRect(84, 22, 16, 112);
  ctx.restore();
}

// ------------------------------------------------------------ Bab 6: papan terbuka dan ruang di bawahnya

/** Bab 6: papan lantai di bawah selimut sudah longgar. Selimut tergeser, dan di bawahnya ada lubang gelap bertangga. */
function paintRuangRahasiaTerbuka(ctx: CanvasRenderingContext2D): void {
  paintRuangRahasia(ctx);
  // Selimut terdorong ke kiri, lipatannya masih rapi.
  poly(ctx, [[540, 742], [650, 742], [640, 792], [520, 792]], '#2c3a46');
  poly(ctx, [[540, 742], [650, 742], [646, 756], [544, 756]], '#38495a');
  // Lubang di lantai dan papan yang terangkat sejengkal di sisi belakang.
  poly(ctx, [[670, 742], [1110, 742], [1150, 806], [630, 806]], '#010203');
  poly(ctx, [[690, 722], [1090, 722], [1110, 742], [670, 742]], '#2a2018');
  line(ctx, 690, 722, 1090, 722, 'rgba(255,255,255,0.08)', 2);
  poly(ctx, [[640, 806], [1140, 806], [1160, 840], [620, 840]], 'rgba(120,150,180,0.06)');
  for (let i = 0; i < 4; i++) line(ctx, 740 + i * 90, 746, 730 + i * 96, 802, 'rgba(120,150,180,0.12)', 2);
}

/** Ruang di bawah papan lantai: sempit, langit-langit rendah, tanpa debu. Di sinilah Raka dulu menghitung. */
function paintRuangBawah(ctx: CanvasRenderingContext2D): void {
  const rng = seededRng(6006);
  ctx.fillStyle = vertical(ctx, 0, H, [
    [0, '#040506'],
    [0.5, '#0d1013'],
    [1, '#07090b'],
  ]);
  ctx.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 46) {
    ctx.fillStyle = 'rgba(190,210,240,0.022)';
    ctx.fillRect(x, 0, 18, 780);
  }
  grain(ctx, rng, 0, 0, W, H, 1200, 'rgba(255,255,255,0.018)');
  // Langit-langit rendah: papan lantai di atas, dengan balok melintang.
  poly(ctx, [[0, 0], [W, 0], [W, 120], [0, 160]], '#030405');
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = '#120d09';
    ctx.fillRect(i * 210 + 20, 128 + (i % 2) * 5, 170, 16);
  }
  // Lantai bersih.
  ctx.fillStyle = vertical(ctx, 770, H, [
    [0, '#17120e'],
    [1, '#0a0706'],
  ]);
  ctx.fillRect(0, 770, W, 130);
  for (let x = 0; x <= W; x += 130) line(ctx, x, 770, x - 50, H, 'rgba(0,0,0,0.4)', 3);
  line(ctx, 0, 770, W, 770, 'rgba(255,255,255,0.05)', 2);

  // Dinding kiri: nama-nama yang digores dengan paku, dan satu huruf yang dicoret sampai kayunya cekung.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(160, 200, 350, 400);
  for (let i = 0; i < 12; i++) {
    const y = 240 + i * 26;
    line(ctx, 190, y, 190 + 60 + rng() * 120, y + (rng() - 0.5) * 6, 'rgba(215,195,160,0.16)', 2);
  }
  ellipse(ctx, 330, 520, 46, 30, 'rgba(0,0,0,0.35)');
  line(ctx, 306, 500, 306, 542, 'rgba(215,195,160,0.34)', 3);
  line(ctx, 306, 500, 342, 512, 'rgba(215,195,160,0.34)', 3);
  line(ctx, 306, 520, 346, 530, 'rgba(215,195,160,0.34)', 3);

  // Peti kayu dengan pemutar kaset kecil.
  ctx.fillStyle = '#2a1f16';
  ctx.fillRect(500, 690, 360, 90);
  ctx.fillStyle = '#3a2c20';
  ctx.fillRect(490, 676, 380, 18);
  ctx.fillStyle = '#1d2024';
  ctx.fillRect(590, 616, 190, 62);
  ctx.fillStyle = '#0c0d0f';
  ctx.fillRect(610, 628, 150, 30);
  ellipse(ctx, 650, 643, 11, 11, '#2a2c2f');
  ellipse(ctx, 720, 643, 11, 11, '#2a2c2f');
  ctx.fillStyle = '#3a3126';
  ctx.fillRect(534, 646, 28, 30);
  line(ctx, 548, 646, 548, 636, '#14100c', 3);

  // Rak rendah dengan gelas seng dan dua baterai.
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(950, 650, 290, 16);
  ctx.fillRect(970, 666, 14, 110);
  ctx.fillRect(1200, 666, 14, 110);
  ctx.fillStyle = '#7a8088';
  ctx.fillRect(1010, 598, 48, 52);
  ellipse(ctx, 1034, 598, 24, 7, '#9aa0a8');
  ctx.fillStyle = '#3a4a3a';
  ctx.fillRect(1100, 610, 24, 40);
  ctx.fillRect(1134, 610, 24, 40);

  // Tangga miring ke papan di atas, dan celah cahaya dingin.
  poly(ctx, [[1290, 170], [1560, 170], [1560, 780], [1290, 780]], '#07090b');
  ctx.fillStyle = 'rgba(150,175,200,0.22)';
  ctx.fillRect(1360, 150, 170, 26);
  for (let i = 0; i < 7; i++) {
    const y = 700 - i * 78;
    ctx.fillStyle = '#1b130d';
    ctx.fillRect(1330 + i * 14, y, 190 - i * 14, 14);
  }
}

export const ROOM_ART: Record<string, Painter> = {
  teras: (ctx) => paintTeras(ctx, false),
  teras_fajar: (ctx) => paintTeras(ctx, true),
  ruang_tamu: (ctx) => paintRuangTamu(ctx, false),
  ruang_tamu_padam: (ctx) => paintRuangTamu(ctx, true),
  ruang_tamu_gelap: paintRuangTamuGelap,
  tangga: (ctx) => paintTangga(ctx, false),
  tangga_padam: (ctx) => paintTangga(ctx, true),
  lorong: (ctx) => paintLorong(ctx, false),
  lorong_padam: (ctx) => paintLorong(ctx, true),
  lorong_panjang: paintLorongPanjang,
  dapur: (ctx) => paintDapur(ctx, false),
  dapur_padam: (ctx) => paintDapur(ctx, true),
  dapur_tamu: paintDapurTamu,
  lantai_atas: paintLantaiAtas,
  kamar_raka: paintKamarRaka,
  ruang_kerja: (ctx) => paintRuangKerja(ctx, false),
  ruang_kerja_malam: (ctx) => paintRuangKerja(ctx, true),
  kamar_nadia: paintKamarNadia,
  ruang_rahasia: paintRuangRahasia,
  ruang_rahasia_terbuka: paintRuangRahasiaTerbuka,
  ruang_bawah: paintRuangBawah,
  rumah_hadi: paintRumahHadi,
};

export const ROOM_ART_IDS: string[] = Object.keys(ROOM_ART);
