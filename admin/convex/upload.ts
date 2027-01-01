import { action, internalMutation, mutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { enforceRateLimit, requireAdmin, verifyTurnstile } from "./lib/security";

// Admin-only upload URL (blogs, projects, case studies)
export const generateUploadUrl = mutation({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    return await ctx.storage.generateUploadUrl();
  },
});

// Internal rate-limited upload URL generator invoked only after Turnstile passes
export const generateResumeUploadUrl = internalMutation({
  args: {},
  handler: async (ctx) => {
    await enforceRateLimit(ctx, "resume_upload", 20, 60 * 60 * 1000);
    return await ctx.storage.generateUploadUrl();
  },
});

// Public action for job applicants: verifies Turnstile before issuing an upload URL
export const requestApplicantResumeUploadUrl = action({
  args: { turnstileToken: v.string() },
  handler: async (ctx, args): Promise<string> => {
    const ok = await verifyTurnstile(args.turnstileToken);
    if (!ok) {
      throw new Error("Security verification failed. Please complete the check and try again.");
    }
    return await ctx.runMutation(internal.upload.generateResumeUploadUrl, {});
  },
});

// Admin-only file URL lookup
export const generateFileUrl = mutation({
  args: { token: v.string(), storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    return await ctx.storage.getUrl(args.storageId);
  },
});
