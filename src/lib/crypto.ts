import crypto from "node:crypto";

function getEncryptionKey(): Buffer {
  const raw = process.env.APP_ENCRYPTION_KEY || process.env.BETTER_AUTH_SECRET || "";
  if (!raw) {
    throw new Error("APP_ENCRYPTION_KEY não configurada no servidor.");
  }
  if (/^[0-9a-f]{64}$/i.test(raw)) {
    return Buffer.from(raw, "hex");
  }
  return crypto.createHash("sha256").update(raw).digest();
}

export function encryptSecret(plaintext: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1.${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptSecret(ciphertext: string): string {
  const parts = ciphertext.split(".");
  if (parts.length !== 4 || parts[0] !== "v1") {
    throw new Error("Formato de segredo criptografado inválido.");
  }
  const key = getEncryptionKey();
  const iv = Buffer.from(parts[1], "base64url");
  const tag = Buffer.from(parts[2], "base64url");
  const data = Buffer.from(parts[3], "base64url");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function maskSecretHint(secret: string): string {
  const clean = secret.trim();
  if (clean.length <= 8) return "••••";
  const prefix = clean.slice(0, Math.min(4, clean.length - 4));
  const suffix = clean.slice(-4);
  return `${prefix}••••${suffix}`;
}

export function generateMcpToken(): string {
  return `ah_mcp_${crypto.randomBytes(24).toString("base64url")}`;
}
