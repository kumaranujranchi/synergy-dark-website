import { mutation } from "./_generated/server";
import { v } from "convex/values";
import { enforceRateLimit, requireAdmin } from "./lib/security";

// Admin-only upload URL (blogs, projects, case studies)
export const generateUploadUrl = mutation({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    return await ctx.storage.generateUploadUrl();
  },
});

// Public rate-limited upload URL strictly for job application resumes.
// File MIME type and size are verified server-side in jobs:submitApplication.
export const generateResumeUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await enforceRateLimit(ctx, "resume_upload", 20, 60 * 60 * 1000);
    return await ctx.storage.generateUploadUrl();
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
