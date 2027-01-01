import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import {
  assertValidEmail,
  enforceRateLimit,
  requireAdmin,
} from "./lib/security";

// Add a new email subscriber (Public)
export const addSubscriber = mutation({
  args: {
    email: v.string(),
  },
  handler: async (ctx, args) => {
    await enforceRateLimit(ctx, "subscribers_submit", 30, 60 * 60 * 1000);
    assertValidEmail(args.email);
    const email = args.email.trim().toLowerCase();

    const existing = await ctx.db
      .query("subscribers")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();

    if (existing) return existing._id;

    return await ctx.db.insert("subscribers", { email });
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
