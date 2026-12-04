/**
 * Dibujos vectoriales de la carta (coronas, estrella de Oriente, copos, acebo, lacre y adornos).
 * Devuelven rutas SVG en texto para que el PDF (@react-pdf) y la vista previa (SVG del navegador)
 * dibujen exactamente lo mismo.
 */

const r2 = (n: number) => Math.round(n * 100) / 100;
type Pt = [number, number];
const poly = (pts: Pt[], close = true) => "M" + pts.map(([x, y]) => `${r2(x)} ${r2(y)}`).join(" L") + (close ? " Z" : "");

export const PALETTE = {
  reyes: { ink: "#3A2414", accent: "#9C7426", accentSoft: "#C9A85A", deep: "#7A1F2B", night: "#1F2B55", seal: "#8E1B24", sealDark: "#5E0F17" },
  noel: { ink: "#2B1B14", accent: "#A8822E", accentSoft: "#CFAE62", deep: "#A3202A", night: "#1E5A3A", seal: "#A3202A", sealDark: "#66121A" },
} as const;
export type World = keyof typeof PALETTE;

export const PAPER = { light: "#FCF5E3", mid: "#F5E8C8", edge: "#E6CF9F" };

/** Estrella de n puntas centrada en (cx, cy). */
export function star(cx: number, cy: number, r: number, points = 5, inner = 0.45, rot = -Math.PI / 2): string {
  const pts: Pt[] = [];
  for (let i = 0; i < points * 2; i++) {
    const a = rot + (Math.PI / points) * i;
    const rr = i % 2 ? r * inner : r;
    pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
  }
  return poly(pts);
}

/** Corona de tres picos. (cx, cy) es el centro de la base; w el ancho. */
export function crown(cx: number, cy: number, w: number): { body: string; band: string; jewels: [number, number, number][] } {
  const s = w / 100;
  const P = (x: number, y: number): Pt => [cx + x * s, cy + y * s];
  const body = poly([P(-50, 0), P(-50, -42), P(-27, -22), P(-14, -58), P(0, -26), P(14, -58), P(27, -22), P(50, -42), P(50, 0)]);
  const band = poly([P(-52, 0), P(-52, -12), P(52, -12), P(52, 0)]);
  const jewels: [number, number, number][] = [
    [...P(-50, -46), 5 * s],
    [...P(-14, -62), 5.5 * s],
    [...P(14, -62), 5.5 * s],
    [...P(50, -46), 5 * s],
  ] as [number, number, number][];
  return { body, band, jewels };
}

/** Cola de cometa (forma afilada) que sale de (x, y) hacia la izquierda y abajo. */
export function cometTail(x: number, y: number, len: number): string {
  const w = len * 0.11;
  return `M${r2(x)} ${r2(y - w)} Q${r2(x - len * 0.55)} ${r2(y - w * 0.2)} ${r2(x - len)} ${r2(y + len * 0.32)} Q${r2(x - len * 0.5)} ${r2(y + w * 1.2)} ${r2(x)} ${r2(y + w)} Z`;
}

/** Copo de nieve (solo trazos): úsalo con stroke. */
export function snowflake(cx: number, cy: number, r: number): string {
  const parts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    const ex = cx + r * Math.cos(a), ey = cy + r * Math.sin(a);
    parts.push(`M${r2(cx)} ${r2(cy)} L${r2(ex)} ${r2(ey)}`);
    for (const t of [0.45, 0.72]) {
      const px = cx + r * t * Math.cos(a), py = cy + r * t * Math.sin(a), l = r * (t === 0.45 ? 0.3 : 0.2);
      for (const d of [-0.7, 0.7]) parts.push(`M${r2(px)} ${r2(py)} L${r2(px + l * Math.cos(a + d))} ${r2(py + l * Math.sin(a + d))}`);
    }
  }
  return parts.join(" ");
}

/** Hoja de acebo apuntando en el ángulo `a` (radianes) desde (x, y). */
export function hollyLeaf(x: number, y: number, len: number, a: number): string {
  const pts: Pt[] = [];
  const w = len * 0.32;
  const steps = 4;
  // Borde superior con picos y borde inferior con picos, en coordenadas locales (u a lo largo, v de lado).
  const local: Pt[] = [[0, 0]];
  for (let i = 1; i <= steps; i++) local.push([(len * (i - 0.5)) / steps, -w * (i % 2 ? 0.55 : 1) * Math.sin((Math.PI * i) / (steps + 1)) - w * 0.25]);
  local.push([len, 0]);
  for (let i = steps; i >= 1; i--) local.push([(len * (i - 0.5)) / steps, w * (i % 2 ? 0.55 : 1) * Math.sin((Math.PI * i) / (steps + 1)) + w * 0.25]);
  for (const [u, v] of local) pts.push([x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]);
  return poly(pts);
}

/** Borde irregular de un sello de lacre. */
export function sealBlob(cx: number, cy: number, r: number, seed = 1): string {
  const n = 36;
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n;
    const wob = 1 + 0.06 * Math.sin(i * 2.7 + seed) + 0.04 * Math.sin(i * 5.3 + seed * 2) + (i % 9 === 0 ? 0.07 : 0);
    pts.push([cx + r * wob * Math.cos(a), cy + r * wob * Math.sin(a)]);
  }
  return poly(pts);
}

/**
 * Adorno de esquina (volutas). (x, y) es la esquina; sx y sy (±1) indican hacia dónde crece.
 * Se dibuja con stroke.
 */
export function cornerFlourish(x: number, y: number, size: number, sx: 1 | -1, sy: 1 | -1): string {
  const s = size / 60;
  const P = (u: number, v: number) => `${r2(x + u * s * sx)} ${r2(y + v * s * sy)}`;
  return [
    // Brazo horizontal con voluta final
    `M${P(4, 4)} C${P(20, 4)} ${P(34, 2)} ${P(46, 8)} C${P(56, 13)} ${P(52, 24)} ${P(44, 21)} C${P(39, 19)} ${P(41, 13)} ${P(46, 14)}`,
    // Brazo vertical con voluta final
    `M${P(4, 4)} C${P(4, 20)} ${P(2, 34)} ${P(8, 46)} C${P(13, 56)} ${P(24, 52)} ${P(21, 44)} C${P(19, 39)} ${P(13, 41)} ${P(14, 46)}`,
    // Lazo interior
    `M${P(10, 10)} C${P(24, 12)} ${P(28, 22)} ${P(18, 26)} C${P(12, 28)} ${P(10, 20)} ${P(16, 18)}`,
  ].join(" ");
}

/** Divisor horizontal: línea con un rombo en el centro. */
export function divider(cx: number, y: number, w: number): { line: string; diamond: string } {
  const d = 4;
  return {
    line: `M${r2(cx - w / 2)} ${r2(y)} L${r2(cx - d * 2)} ${r2(y)} M${r2(cx + d * 2)} ${r2(y)} L${r2(cx + w / 2)} ${r2(y)}`,
    diamond: poly([[cx, y - d], [cx + d, y], [cx, y + d], [cx - d, y]]),
  };
}

/** Puntitos de estrellas dispersas para fondos (posiciones fijas, sin azar). */
export function sparkles(x0: number, y0: number, w: number, h: number, n: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const fx = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const fy = (Math.sin(i * 78.233) * 12345.678) % 1;
    out.push([x0 + Math.abs(fx) * w, y0 + Math.abs(fy) * h, 1.6 + (i % 3) * 1.1]);
  }
  return out;
}

/* ---------- Escenas: listas de formas que pintan igual el PDF y la vista previa ---------- */

export interface Shape {
  d: string;
  fill?: string;
  stroke?: string;
  sw?: number;
  op?: number;
}

export function circle(cx: number, cy: number, r: number): string {
  return `M${r2(cx - r)} ${r2(cy)} A${r2(r)} ${r2(r)} 0 1 0 ${r2(cx + r)} ${r2(cy)} A${r2(r)} ${r2(r)} 0 1 0 ${r2(cx - r)} ${r2(cy)} Z`;
}

/** Marco doble con adornos en las esquinas para una página de w × h. */
export function frame(w: number, h: number, world: World, inset = 18, fl = 62): Shape[] {
  const c = PALETTE[world];
  const rect = (i: number) => poly([[i, i], [w - i, i], [w - i, h - i], [i, h - i]]);
  const k = inset + fl / 6;
  return [
    { d: rect(inset), stroke: c.accent, sw: 2.2 },
    { d: rect(inset + 5), stroke: c.accent, sw: 0.6 },
    { d: cornerFlourish(k, k, fl, 1, 1), stroke: c.accent, sw: 1.1 },
    { d: cornerFlourish(w - k, k, fl, -1, 1), stroke: c.accent, sw: 1.1 },
    { d: cornerFlourish(k, h - k, fl, 1, -1), stroke: c.accent, sw: 1.1 },
    { d: cornerFlourish(w - k, h - k, fl, -1, -1), stroke: c.accent, sw: 1.1 },
  ];
}

/** Emblema de cabecera: estrella de Oriente sobre tres coronas, o copo con acebo. Centrado en (cx, cy). */
export function emblem(world: World, cx: number, cy: number, scale = 1): Shape[] {
  const c = PALETTE[world];
  const s = scale;
  if (world === "reyes") {
    const out: Shape[] = [
      { d: cometTail(cx - 4 * s, cy - 30 * s, 70 * s), fill: c.accentSoft, op: 0.55 },
      { d: star(cx, cy - 32 * s, 13 * s, 8, 0.38), fill: c.accent },
      { d: star(cx, cy - 32 * s, 6 * s, 4, 0.4, 0), fill: "#FFF6DC" },
    ];
    for (const [dx, w, col] of [[-34, 26, c.deep], [0, 30, c.night], [34, 26, c.deep]] as const) {
      const cr = crown(cx + dx * s, cy + 12 * s, w * s);
      out.push({ d: cr.body, fill: c.accent }, { d: cr.band, fill: col });
      for (const [x, y, r] of cr.jewels) out.push({ d: circle(x, y, r), fill: c.accent });
    }
    return out;
  }
  cy -= 14 * s;
  const out: Shape[] = [{ d: snowflake(cx, cy - 10 * s, 22 * s), stroke: c.night, sw: 2 * s }];
  for (const [a, dx] of [[Math.PI * 0.92, -10], [Math.PI * 0.08, 10]] as const) out.push({ d: hollyLeaf(cx + dx * s, cy + 18 * s, 34 * s, a), fill: c.night });
  for (const [dx, dy] of [[-5, 16], [5, 16], [0, 22]]) out.push({ d: circle(cx + dx * s, cy + dy * s, 4.2 * s), fill: c.deep });
  return out;
}

/** Sello de lacre (sin la letra, que se pone encima como texto). */
export function seal(world: World, cx: number, cy: number, r: number, seed = 1): Shape[] {
  const c = PALETTE[world];
  const out: Shape[] = [
    { d: sealBlob(cx + r * 0.04, cy + r * 0.05, r, seed), fill: c.sealDark, op: 0.5 },
    { d: sealBlob(cx, cy, r, seed), fill: c.seal },
    { d: circle(cx, cy, r * 0.72), stroke: c.sealDark, sw: r * 0.06 },
    { d: circle(cx, cy, r * 0.62), stroke: "#E9A3A3", sw: r * 0.015, op: 0.6 },
  ];
  if (world === "reyes") out.push({ d: star(cx, cy - r * 0.42, r * 0.13, 8, 0.4), fill: "#F2C7B4", op: 0.9 });
  else out.push({ d: snowflake(cx, cy - r * 0.42, r * 0.12), stroke: "#F2C7B4", sw: r * 0.025 });
  // Brillo
  out.push({ d: `M${r2(cx - r * 0.55)} ${r2(cy - r * 0.35)} Q${r2(cx - r * 0.45)} ${r2(cy - r * 0.62)} ${r2(cx - r * 0.12)} ${r2(cy - r * 0.68)}`, stroke: "#FFFFFF", sw: r * 0.05, op: 0.35 });
  return out;
}

/** Letras del sello: iniciales de quien firma. */
export function sealMonogram(signatures: readonly string[]): string {
  if (signatures.length === 3) return "M · G · B";
  return signatures[0] === "Papá Noel" ? "P N" : signatures[0].charAt(0);
}
