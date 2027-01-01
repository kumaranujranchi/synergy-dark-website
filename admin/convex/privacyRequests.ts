import { action, internalMutation, mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import {
  assertMaxLength,
  assertValidEmail,
  enforceRateLimit,
  requireAdmin,
  verifyTurnstile,
} from "./lib/security";

const ALLOWED_REQUEST_TYPES = new Set([
  "access",
  "correction",
  "erasure",
  "withdraw_consent",
  "grievance",
  "nomination",
]);

const ALLOWED_STATUSES = new Set([
  "received",
  "in_progress",
  "resolved",
  "rejected",
]);

function generateRequestRef(): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
  return `DPDP-${hex}`;
}

export const createRequestInternal = internalMutation({
  args: {
    requestType: v.string(),
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    details: v.string(),
  },
  handler: async (ctx, args) => {
    await enforceRateLimit(ctx, "privacy_requests_submit", 20, 60 * 60 * 1000);
    if (!ALLOWED_REQUEST_TYPES.has(args.requestType)) {
      throw new Error("Invalid request type.");
    }
    assertMaxLength(args.name, 120, "Name");
    assertValidEmail(args.email);
    assertMaxLength(args.phone, 30, "Phone");
    assertMaxLength(args.details, 3000, "Details");

    const now = Date.now();
    const requestRef = generateRequestRef();

    await ctx.db.insert("privacyRequests", {
      requestRef,
      requestType: args.requestType,
      name: args.name.trim(),
      email: args.email.trim().toLowerCase(),
      phone: args.phone?.trim() || undefined,
      details: args.details.trim(),
      status: "received",
      createdAt: now,
      updatedAt: now,
    });

    return { requestRef, createdAt: now };
  },
});

// Public Turnstile-protected action for Data Principals to submit DPDP requests
export const submitRequest = action({
  args: {
    requestType: v.string(),
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    details: v.string(),
    turnstileToken: v.string(),
  },
  handler: async (
    ctx,
    args
  ): Promise<{ requestRef: string; createdAt: number }> => {
    const ok = await verifyTurnstile(args.turnstileToken);
    if (!ok) {
      throw new Error(
        "Security verification failed. Please complete the check and try again."
      );
    }
    return await ctx.runMutation(
      internal.privacyRequests.createRequestInternal,
      {
        requestType: args.requestType,
        name: args.name,
        email: args.email,
        phone: args.phone,
        details: args.details,
      }
    );
  },
});

// Admin-only: list all DPDP requests
export const listRequests = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    return await ctx.db.query("privacyRequests").order("desc").collect();
  },
});

// Admin-only: update status & resolution notes
export const updateRequest = mutation({
  args: {
    token: v.string(),
    id: v.id("privacyRequests"),
    status: v.string(),
    resolutionNotes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    if (!ALLOWED_STATUSES.has(args.status)) {
      throw new Error("Invalid status.");
    }
    assertMaxLength(args.resolutionNotes, 3000, "Resolution notes");
    const now = Date.now();
    await ctx.db.patch(args.id, {
      status: args.status,
      resolutionNotes: args.resolutionNotes?.trim() || undefined,
      updatedAt: now,
      resolvedAt:
        args.status === "resolved" || args.status === "rejected"
          ? now
          : undefined,
    });
  },
});

// Admin-only: delete a DPDP request record
export const deleteRequest = mutation({
  args: {
    token: v.string(),
    id: v.id("privacyRequests"),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    await ctx.db.delete(args.id);
  },
});
