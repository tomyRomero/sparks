/** Character widths of Bricolage Grotesque at its boldest, space to tilde, in thousandths of an em. */
const advances = [
  203, 268, 350, 614, 575, 948, 697, 184, 251, 251, 455, 461, 193, 314, 240, 255, 596, 308, 556, 585, 609, 565, 591,
  500, 611, 601, 250, 236, 451, 471, 452, 403, 936, 666, 608, 631, 621, 539, 509, 649, 637, 243, 317, 622, 460, 822,
  694, 661, 586, 665, 615, 589, 525, 628, 633, 926, 626, 582, 559, 292, 346, 293, 530, 527, 283, 543, 576, 539, 577,
  537, 376, 549, 562, 234, 252, 541, 234, 860, 562, 567, 576, 575, 400, 517, 368, 557, 535, 803, 546, 541, 494, 285,
  218, 285, 485,
];
const curly: Record<string, number> = { "’": 195, "‘": 193, "“": 382, "”": 384, "…": 750 };
const FIRST = " ".charCodeAt(0);
/** In ems. */
export const TRACKING = -0.035;

/** In ems. Unknown letters count as average, ideographs as a full square. */
export function woodWidth(text: string): number {
  return [...text.normalize("NFD").replace(/\p{M}/gu, "")].reduce((width, char) => {
    const known = curly[char] ?? advances[char.charCodeAt(0) - FIRST];
    return width + (known ?? (/\p{Lo}|\p{Extended_Pictographic}/u.test(char) ? 1000 : 600)) / 1000 + TRACKING;
  }, 0);
}

export type WoodLine = { text: string; /** Type size that fills a measure 1 wide. */ size: number };

/**
 * Breaks text into lines of like length, each as large as the width allows. It works from letter widths, not the
 * screen, and the server sets the same lines.
 */
export function lockUp(text: string, { maxSize = Infinity, tall = false } = {}): WoodLine[] {
  const words = text.trim().split(/\s+/);
  // About as many lines as make a square, or a taller block.
  const wanted = Math.max(1, Math.round(Math.sqrt(text.length / (tall ? 1.6 : 2.75))));
  return breakEvenly(words, Math.min(wanted, words.length)).map((line) => ({
    text: line,
    size: Math.min(maxSize, 1 / woodWidth(line)),
  }));
}

function breakEvenly(words: string[], count: number): string[] {
  const space = woodWidth(" ");
  const starts = [0];
  for (const word of words) starts.push(starts.at(-1)! + woodWidth(word) + space);
  const width = (from: number, to: number) => starts[to] - starts[from] - space;
  const even = width(0, words.length) / count;
  // best[to] is the cheapest way to set the first `to` words so far.
  let best: ({ cost: number; breaks: number[] } | null)[] = [{ cost: 0, breaks: [] }];
  for (let line = 1; line <= count; line++) {
    best = Array.from({ length: words.length + 1 }, (_, to) => {
      let cheapest: { cost: number; breaks: number[] } | null = null;
      for (let from = line - 1; from < to; from++) {
        const before = best[from];
        if (!before) continue;
        const cost = before.cost + (width(from, to) - even) ** 2;
        if (!cheapest || cost < cheapest.cost) cheapest = { cost, breaks: [...before.breaks, to] };
      }
      return cheapest;
    });
  }
  const breaks = best[words.length]!.breaks;
  return breaks.map((to, index) => words.slice(breaks[index - 1] ?? 0, to).join(" "));
}
