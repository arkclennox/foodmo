/** "Warung nasi" → "Warung Nasi" (only lowercase word starts change). */
export function titleCase(s: string): string {
  return s.replace(/(^|[\s/(-])(\p{Ll})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase());
}
