export function rupees(n: number): string {
  return "₹" + n.toLocaleString("en-IN");
}

/** "919876543210" -> "+91 98765 43210" */
export function formatPhone(raw: string): string {
  const d = raw.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) return `+91 ${d.slice(2, 7)} ${d.slice(7)}`;
  return d ? `+${d}` : raw;
}
