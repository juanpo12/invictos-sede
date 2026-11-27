/**
 * Best-effort Argentine mobile normalization for wa.me links:
 * "11 15 2345-6789" / "011 2345 6789" / "+54 9 11 2345 6789" → "5491123456789".
 */
export function whatsappNumber(raw: string) {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("549")) return d;
  if (d.startsWith("54")) return `549${d.slice(2)}`;
  if (d.startsWith("0")) d = d.slice(1);
  // Drop the local "15" mobile prefix after a 2–4 digit area code.
  d = d.replace(/^(\d{2,4})15(\d{6,8})$/, "$1$2");
  return `549${d}`;
}

export function telHref(raw: string) {
  return `tel:${raw.replace(/[^\d+]/g, "")}`;
}
