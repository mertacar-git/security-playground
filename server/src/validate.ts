import { MAX_PAYLOAD_LENGTH } from "./config.js";

export type ValidationError = { error: string; code: string };

export function clampString(
  value: unknown,
  fieldLabel: string
): string | ValidationError {
  if (value === undefined || value === null) {
    return { error: `${fieldLabel} zorunludur`, code: "MISSING_FIELD" };
  }
  if (typeof value !== "string") {
    return { error: `${fieldLabel} metin (string) olmalıdır`, code: "INVALID_TYPE" };
  }
  if (value.length > MAX_PAYLOAD_LENGTH) {
    return {
      error: `${fieldLabel} en fazla ${MAX_PAYLOAD_LENGTH} karakter olabilir`,
      code: "PAYLOAD_TOO_LARGE",
    };
  }
  return value;
}

/** Boş veya kısaltılmış isteğe bağlı sorgu alanı. */
export function optionalString(value: unknown): string {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") return String(value);
  return value.slice(0, MAX_PAYLOAD_LENGTH);
}
