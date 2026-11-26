export function formatUppercaseForTyping(value: string) {
  return value.replace(/^\s+/, "").replace(/ {2,}/g, " ").toUpperCase();
}

export function normalizeUppercaseText(value: string) {
  return formatUppercaseForTyping(value).trim();
}

export function caretAfterFormatting(value: string, caret: number) {
  return formatUppercaseForTyping(value.slice(0, caret)).length;
}

export function formatIndianPhoneInput(value: string) {
  const hasCountryPrefix = value.trimStart().startsWith("+");
  const digits = value.replace(/\D/g, "");
  return `${hasCountryPrefix ? "+" : ""}${digits}`;
}