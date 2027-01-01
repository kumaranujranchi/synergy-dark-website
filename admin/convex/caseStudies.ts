import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { assertSafeUrl, requireAdmin } from "./lib/security";

// Generate upload URL for images (Admin only)
export const generateUploadUrl = mutation({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    return await ctx.storage.generateUploadUrl();
  },
});

// Add a new case study (Admin only)
export const addCaseStudy = mutation({
  args: {
    token: v.string(),
    title: v.string(),
    client: v.string(),
    category: v.string(),
    description: v.string(),
    imageUrl: v.string(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    const { token: _token, ...fields } = args;
    if (fields.imageUrl.startsWith("http")) {
      assertSafeUrl(fields.imageUrl, "Image URL");
    }
    return await ctx.db.insert("caseStudies", {
      ...fields,
      publishedAt: Date.now(),
    });
  },
});

// List all case studies (Public)
export const listCaseStudies = query({
  handler: async (ctx) => {
    const caseStudies = await ctx.db.query("caseStudies").order("desc").collect();
    return Promise.all(
      caseStudies.map(async (cs) => ({
        ...cs,
        imageUrl: cs.imageUrl.startsWith("http")
          ? cs.imageUrl
          : (await ctx.storage.getUrl(cs.imageUrl as any)) || cs.imageUrl,
      }))
    );
  },
});

// Delete a case study (Admin only)
export const deleteCaseStudy = mutation({
  args: { token: v.string(), id: v.id("caseStudies") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    await ctx.db.delete(args.id);
  },
});
