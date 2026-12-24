/** "0812-3456-7890" or "+62 812…" → "6281234567890"; null when it cannot be a WhatsApp number. */
export function nomorWhatsapp(raw: string | null | undefined): string | null {
  let n = (raw ?? '').replace(/\D/g, '');
  if (n.startsWith('0')) n = `62${n.slice(1)}`;
  return /^62\d{8,13}$/.test(n) ? n : null;
}
