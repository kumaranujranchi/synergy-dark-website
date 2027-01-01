import { internal } from "../_generated/api";
import type { ActionCtx, MutationCtx, QueryCtx } from "../_generated/server";

export const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
export const CONSENT_NOTICE_VERSION = "2027-01-v1";
export const LEAD_RETENTION_MS = 730 * 24 * 60 * 60 * 1000; // 24 months
export const APPLICATION_RETENTION_MS = 365 * 24 * 60 * 60 * 1000; // 12 months

export const ALLOWED_RESUME_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export const MAX_RESUME_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Cryptographically secure 32-byte hex session token.
 * No Math.random() fallback.
 */
export function generateSecureToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Constant-time string comparison to prevent timing side-channels.
 */
export function timingSafeEqual(a: string, b: string): boolean {
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i++) {
    const ca = i < a.length ? a.charCodeAt(i) : 0;
    const cb = i < b.length ? b.charCodeAt(i) : 0;
    diff |= ca ^ cb;
  }
  return diff === 0;
}

/**
 * Verifies an admin session token in a query or mutation.
 */
export async function requireAdmin(
  ctx: QueryCtx | MutationCtx,
  token: string | undefined
): Promise<void> {
  if (!token || typeof token !== "string" || token.length < 16) {
    throw new Error("Unauthorized");
  }

  const session = await ctx.db
    .query("sessions")
    .withIndex("by_token", (q) => q.eq("token", token))
    .first();

  if (!session) {
    throw new Error("Unauthorized");
  }

  const expiresAt = session.expiresAt ?? session.createdAt + SESSION_TTL_MS;
  if (Date.now() > expiresAt) {
    throw new Error("Session expired");
  }
}

/**
 * Verifies an admin session token in an action.
 */
export async function requireAdminAction(
  ctx: ActionCtx,
  token: string | undefined
): Promise<void> {
  const valid = await ctx.runQuery(internal.auth.verifySessionInternal, {
    token,
  });
  if (!valid) {
    throw new Error("Unauthorized");
  }
}

/**
 * Simple fixed-window rate limiter stored in Convex.
 */
export async function enforceRateLimit(
  ctx: MutationCtx,
  key: string,
  maxRequests: number,
  windowMs: number
): Promise<void> {
  const now = Date.now();
  const existing = await ctx.db
    .query("rateLimits")
    .withIndex("by_key", (q) => q.eq("key", key))
    .first();

  if (!existing || now >= existing.resetAt) {
    if (existing) {
      await ctx.db.patch(existing._id, {
        count: 1,
        resetAt: now + windowMs,
      });
    } else {
      await ctx.db.insert("rateLimits", {
        key,
        count: 1,
        resetAt: now + windowMs,
      });
    }
    return;
  }

  if (existing.count >= maxRequests) {
    throw new Error("Too many requests. Please try again later.");
  }

  await ctx.db.patch(existing._id, {
    count: existing.count + 1,
  });
}

/**
 * Fail-closed Cloudflare Turnstile verification for Convex actions.
 */
export async function verifyTurnstile(token: string | undefined): Promise<boolean> {
  const secretKey = process.env.TURNSTILE_SECRET_KEY;
  if (!secretKey) {
    console.error("TURNSTILE_SECRET_KEY is not configured.");
    return false;
  }
  if (!token || typeof token !== "string") {
    return false;
  }

  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: `secret=${encodeURIComponent(secretKey)}&response=${encodeURIComponent(token)}`,
    });
    if (!res.ok) {
      return false;
    }
    const data = await res.json();
    return Boolean(data && data.success === true);
  } catch {
    console.error("Turnstile verification request failed.");
    return false;
  }
}

export function assertMaxLength(
  value: string | undefined,
  max: number,
  fieldName: string
): void {
  if (value !== undefined && value.length > max) {
    throw new Error(`${fieldName} exceeds maximum allowed length of ${max}.`);
  }
}

export function assertValidEmail(email: string): void {
  const trimmed = email.trim();
  if (
    trimmed.length === 0 ||
    trimmed.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)
  ) {
    throw new Error("Please provide a valid email address.");
  }
}

export function assertSafeUrl(
  url: string | undefined,
  fieldName: string
): void {
  if (!url || url.trim() === "") return;
  const trimmed = url.trim();
  if (trimmed.length > 2048) {
    throw new Error(`${fieldName} is too long.`);
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`${fieldName} must be a valid http(s) URL.`);
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error(`${fieldName} must use http or https protocol.`);
  }
}

export function assertValidSlug(slug: string): void {
  const trimmed = slug.trim();
  if (
    trimmed.length === 0 ||
    trimmed.length > 120 ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(trimmed)
  ) {
    throw new Error(
      "Invalid slug. Use only lowercase letters, numbers, and hyphens."
    );
  }
}
