// Shared validation for the admin product APIs.
import { z } from "zod";

/** Absolute http(s) URL (R2) or a local file served from /public (/uploads, /demo). */
export const ImageUrl = z
  .string()
  .max(2000)
  .refine(
    (v) =>
      /^https?:\/\/\S+$/.test(v) || (/^\/(uploads|demo)\/[\w\-./]+$/.test(v) && !v.includes("..")),
    "Invalid image address",
  );

export const ProductTypeEnum = z.enum(["FABRIC", "READY_MADE", "CAP", "SHOE"]);
export const ProductStatusEnum = z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]);
