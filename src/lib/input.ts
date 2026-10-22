/** The calculation engine stores canonical numeric strings, never formatted currency. */
export function formatRupiahInput(value: string): string {
  if (!/^-?\d*(?:\.\d{0,2})?$/.test(value)) return value;
  const sign = value.startsWith("-") ? "-" : "";
  const [integer, fraction] = value.replace(/^-/, "").split(".");
  const grouped = integer
    ? integer.replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+(?!\d))/g, ".")
    : "";
  return `${sign}${grouped}${fraction !== undefined ? `,${fraction}` : ""}`;
}

export function parseRupiahEdit(value: string): string {
  const cleaned = value.replace(/^\s*Rp\s*/i, "").replace(/\s/g, "");
  if (!/^-?[\d.,]*$/.test(cleaned)) return value.slice(0, 30);
  const canonical = cleaned.replace(/\./g, "").replace(",", ".");
  if (!/^-?\d*(?:\.\d{0,2})?$/.test(canonical)) return value.slice(0, 30);
  const digits = canonical.replace(/\D/g, "");
  return digits.length > 15 ? value.slice(0, 30) : canonical;
}

/** Accept pasted Indonesian numbers and conventional international currency notation. */
export function parseRupiahPaste(value: string): string {
  const text = value
    .trim()
    .replace(/^Rp\s*/i, "")
    .replace(/\s/g, "");
  if (!/^-?[\d.,]+$/.test(text)) return value.slice(0, 30);
  const comma = text.lastIndexOf(",");
  const dot = text.lastIndexOf(".");
  if (comma >= 0 && dot >= 0) {
    const decimal = comma > dot ? "," : ".";
    const grouping = decimal === "," ? "." : ",";
    const [integer, fraction, extra] = text.split(decimal);
    const groupPattern =
      grouping === "." ? /^-?\d{1,3}(?:\.\d{3})+$/ : /^-?\d{1,3}(?:,\d{3})+$/;
    if (
      extra !== undefined ||
      !groupPattern.test(integer) ||
      !/^\d{1,2}$/.test(fraction)
    )
      return value.slice(0, 30);
    return `${integer.split(grouping).join("")}.${fraction}`;
  }
  if (/^-?\d{1,3}(?:[.,]\d{3})+$/.test(text)) return text.replace(/[.,]/g, "");
  if (/^-?\d+(?:[.,]\d{0,2})?$/.test(text)) return text.replace(",", ".");
  return value.slice(0, 30);
}

export function parseQuantityPaste(value: string): string {
  const text = value.trim().replace(/\s/g, "");
  if (/^-?\d{1,3}(?:\.\d{3})+(?:,\d*)?$/.test(text))
    return text.replace(/\./g, "").replace(",", ".");
  if (/^-?\d*(?:[.,]\d*)?$/.test(text)) return text.replace(",", ".");
  return value.trim().slice(0, 30);
}

export function caretFromLogicalPosition(
  display: string,
  logical: number,
): number {
  if (logical <= 0) return 0;
  let count = 0;
  for (let index = 0; index < display.length; index++) {
    if (/[\d,-]/.test(display[index])) count++;
    if (count >= logical) return index + 1;
  }
  return display.length;
}
