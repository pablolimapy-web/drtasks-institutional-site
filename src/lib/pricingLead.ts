// Fields of the pricing dialogs. The lead is registered by /api/leads (same rules as the site's lead form);
// the WhatsApp message is only an optional way to continue the conversation.
export type LeadFields = { nome: string; email: string; whats: string; empresa: string };
const emailPattern = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;
const clean = (value: string) => value.replace(/\s+/g, " ").trim().slice(0, 120);

export function formatPhone(value: string): string {
  const d = value.replace(/\D/g, "").slice(0, 11);
  if (d.length > 7) return `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
  return d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
}
export function leadErrors(values: LeadFields, needsCompany: boolean): Partial<Record<keyof LeadFields, string>> {
  return {
    ...(clean(values.nome) ? {} : { nome: "Informe seu nome." }),
    ...(emailPattern.test(values.email.trim()) ? {} : { email: "Informe um e-mail válido." }),
    ...(values.whats.replace(/\D/g, "").length >= 10 ? {} : { whats: "Informe o WhatsApp com DDD." }),
    ...(!needsCompany || clean(values.empresa) ? {} : { empresa: "Informe o nome da empresa." }),
  };
}
export function leadMessage(values: LeadFields, plan: string): string {
  return ["Olá! Quero agendar uma demonstração do Dr. Tasks.", `Nome: ${clean(values.nome)}`, `WhatsApp: ${clean(values.whats)}`,
    clean(values.empresa) && `Empresa: ${clean(values.empresa)}`, plan && `Plano: ${plan}`].filter(Boolean).join("\n");
}
/** "Contrate agora": opens WhatsApp with the chosen period. Without a configured number it falls back to the contact page. */
export function hireLink(whatsapp: string, period: "a" | "m"): string {
  return whatsapp ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(`Olá! Quero contratar o Dr. Tasks. Plano: Essencial · ${period === "a" ? "anual" : "mensal"}.`)}` : "/contato";
}
