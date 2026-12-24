/** A positive 64-bit integer. Pages answer "abc" with a 404 without asking the API. */
export function isId(value: string): boolean {
  return /^[1-9]\d{0,17}$/.test(value);
}
