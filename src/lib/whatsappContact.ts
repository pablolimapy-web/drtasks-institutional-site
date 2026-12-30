// Accept a configured international number, never a recipient-less wa.me link.
export function normalizeWhatsAppNumber(value?: string): string {
  const input = value?.trim() ?? "";
  if (!/^\+?[\d ()-]+$/.test(input)) return "";
  const digits = input.replace(/\D/g, "");
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : "";
}
