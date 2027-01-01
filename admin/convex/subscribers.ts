import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import {
  CONSENT_NOTICE_VERSION,
  assertValidEmail,
  enforceRateLimit,
  requireAdmin,
} from "./lib/security";

// Add a new email subscriber (Public)
export const addSubscriber = mutation({
  args: {
    email: v.string(),
    consentGiven: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await enforceRateLimit(ctx, "subscribers_submit", 30, 60 * 60 * 1000);
    if (args.consentGiven !== true) {
      throw new Error("Consent is required to subscribe.");
    }
    assertValidEmail(args.email);
    const email = args.email.trim().toLowerCase();

    const existing = await ctx.db
      .query("subscribers")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();

    if (existing) return existing._id;

    return await ctx.db.insert("subscribers", {
      email,
      consentGiven: true,
      consentAt: Date.now(),
      consentNoticeVersion: CONSENT_NOTICE_VERSION,
      consentPurpose: "newsletter_updates",
    });
  },
});

// List all subscribers (Admin Panel - requires admin session)
export const listSubscribers = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    return await ctx.db.query("subscribers").order("desc").collect();
  },
});

// Delete / erase a subscriber (Admin only - DPDP erasure / withdrawal support)
export const deleteSubscriber = mutation({
  args: { token: v.string(), id: v.id("subscribers") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    await ctx.db.delete(args.id);
  },
});
