import dotenv from "dotenv";

dotenv.config();

const port = Number(process.env.PORT) || 4000;
const nodeEnv = process.env.NODE_ENV ?? "development";

/** JSON gövdesi ve metin alanları için üst uzunluk (taşma senaryoları). */
export const MAX_PAYLOAD_LENGTH = 8192;

/**
 * Üretimde zafiyetli lab rotaları kapalıdır; açıkça VULN_LAB_ENABLED=true gerekir.
 * Geliştirmede lab açıktır; VULN_LAB_ENABLED=false ile kapatılabilir.
 */
export function isVulnLabEnabled(): boolean {
  if (process.env.VULN_LAB_ENABLED === "true") return true;
  if (process.env.VULN_LAB_ENABLED === "false") return false;
  return nodeEnv !== "production";
}

export const config = {
  port,
  nodeEnv,
};
