// apps/web/lib/storage/r2.ts
// Cloudflare R2 (S3-compatible) — presigned direct uploads from the admin's browser.
import { AwsClient } from "aws4fetch";
import crypto from "crypto";

export const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15MB (client already compresses)

function env(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`Image storage is not configured (${name} missing)`);
  return v;
}

export function isR2Configured() {
  return [
    "R2_ACCOUNT_ID",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_ACCESS_KEY",
    "R2_BUCKET",
    "R2_PUBLIC_BASE_URL",
  ].every((k) => !!process.env[k]);
}

let client: AwsClient | null = null;
function r2() {
  if (!client) {
    client = new AwsClient({
      accessKeyId: env("R2_ACCESS_KEY_ID"),
      secretAccessKey: env("R2_SECRET_ACCESS_KEY"),
      service: "s3",
      region: "auto",
    });
  }
  return client;
}

export function buildObjectKey(folder: string, contentType: string) {
  const ext = ALLOWED_IMAGE_TYPES[contentType] ?? "bin";
  const d = new Date();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${folder}/${d.getUTCFullYear()}/${mm}/${crypto.randomUUID()}.${ext}`;
}

export function publicUrlFor(key: string) {
  return `${env("R2_PUBLIC_BASE_URL").replace(/\/+$/, "")}/${key}`;
}

/** Returns a short-lived URL the browser can PUT the file to directly. */
export async function presignPut(key: string, expiresSeconds = 600) {
  const url = new URL(
    `https://${env("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com/${env("R2_BUCKET")}/${key}`,
  );
  url.searchParams.set("X-Amz-Expires", String(expiresSeconds));
  const signed = await r2().sign(new Request(url, { method: "PUT" }), {
    aws: { signQuery: true },
  });
  return signed.url;
}
