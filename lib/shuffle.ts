export const SESSION_SEED = Math.floor(Math.random() * 0x7fffffff);

export function seededShuffle<T>(items: T[], seed: number): T[] {
  const result = [...items];
  let s = seed >>> 0;
  for (let i = result.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
