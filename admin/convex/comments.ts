import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import {
  CONSENT_NOTICE_VERSION,
  assertMaxLength,
  assertValidEmail,
  enforceRateLimit,
  requireAdmin,
} from "./lib/security";

// Add a comment (Public - defaults to pending moderation)
export const addComment = mutation({
  args: {
    contentId: v.id("content"),
    name: v.string(),
    email: v.string(),
    comment: v.string(),
    consentGiven: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await enforceRateLimit(ctx, "comments_submit", 20, 60 * 60 * 1000);
    if (args.consentGiven !== true) {
      throw new Error("Consent is required to post a comment.");
    }
    assertMaxLength(args.name, 100, "Name");
    assertValidEmail(args.email);
    assertMaxLength(args.comment, 2000, "Comment");

    const content = await ctx.db.get(args.contentId);
    if (!content || !content.isPublished) {
      throw new Error("Post not found.");
    }

    return await ctx.db.insert("comments", {
      contentId: args.contentId,
      name: args.name.trim(),
      email: args.email.trim(),
      comment: args.comment.trim(),
      isApproved: false,
      createdAt: Date.now(),
      consentGiven: true,
      consentAt: Date.now(),
      consentNoticeVersion: CONSENT_NOTICE_VERSION,
      consentPurpose: "moderated_public_comment",
    });
  },
});

// List approved comments for a post (Public)
export const listComments = query({
  args: { contentId: v.id("content") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("comments")
      .withIndex("by_content", (q) =>
        q.eq("contentId", args.contentId).eq("isApproved", true)
      )
      .order("desc")
      .collect();
  },
});

// List latest approved comments (Public global sidebar)
export const listRecentGlobal = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("comments")
      .withIndex("by_approved", (q) => q.eq("isApproved", true))
      .order("desc")
      .take(4);
  },
});

// Approve or reject a comment (Admin only)
export const setCommentApproval = mutation({
  args: {
    token: v.string(),
    id: v.id("comments"),
    isApproved: v.boolean(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    await ctx.db.patch(args.id, { isApproved: args.isApproved });
  },
});

// Delete / erase a comment (Admin only - DPDP erasure support)
export const deleteComment = mutation({
  args: {
    token: v.string(),
    id: v.id("comments"),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    await ctx.db.delete(args.id);
  },
});
