const SIDE = 24;
/** Colours closer than this in all three channels together look like one cloth. */
const APART = 90;

/** Up to four colours a picture is made of, the commonest first, none too near another. */
export function mainColors(pixels: Uint8ClampedArray, wanted = 4): string[] {
  const bins = new Map<number, { count: number; sum: [number, number, number] }>();
  for (let index = 0; index < pixels.length; index += 4) {
    const [r, g, b] = pixels.subarray(index, index + 3);
    const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    const bin = bins.get(key) ?? { count: 0, sum: [0, 0, 0] };
    bin.count += 1;
    bin.sum = [bin.sum[0] + r, bin.sum[1] + g, bin.sum[2] + b];
    bins.set(key, bin);
  }

  const chosen: number[][] = [];
  for (const { count, sum } of [...bins.values()].sort((a, b) => b.count - a.count)) {
    const color = sum.map((channel) => Math.round(channel / count));
    const near = chosen.some((other) => other.reduce((gap, value, at) => gap + Math.abs(value - color[at]), 0) < APART);
    if (!near) chosen.push(color);
    if (chosen.length === wanted) break;
  }
  return chosen.map((color) => `rgb(${color.join(" ")})`);
}

/** The cloths in a loaded picture. None where the browser won't let its pixels be read. */
export function clothsOf(image: HTMLImageElement): string[] {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIDE;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return [];
  try {
    context.drawImage(image, 0, 0, SIDE, SIDE);
    return mainColors(context.getImageData(0, 0, SIDE, SIDE).data);
  } catch {
    return [];
  }
}
