import { internalAction, mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { assertSafeUrl, assertValidSlug, requireAdmin } from "./lib/security";

// Add new content (Admin only)
export const addContent = mutation({
  args: {
    token: v.string(),
    title: v.string(),
    slug: v.string(),
    body: v.string(),
    imageUrl: v.optional(v.string()),
    imageAltText: v.optional(v.string()),
    metaTitle: v.optional(v.string()),
    metaDescription: v.optional(v.string()),
    type: v.string(), // "blog" or "news"
    author: v.string(),
    isPublished: v.boolean(),
    tags: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    const { token: _token, ...fields } = args;
    assertValidSlug(fields.slug);
    assertSafeUrl(fields.imageUrl, "Image URL");

    const id = await ctx.db.insert("content", {
      ...fields,
      publishedAt: Date.now(),
    });
    if (fields.isPublished) {
      await ctx.scheduler.runAfter(0, internal.content.triggerNetlifyBuild);
    }
    return id;
  },
});

// Get published content by slug (Public)
export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const item = await ctx.db
      .query("content")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();
    if (!item || !item.isPublished) return null;
    return item;
  },
});

// List published content by type (Public)
export const listPublished = query({
  args: { type: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("content")
      .withIndex("by_type", (q) => q.eq("type", args.type))
      .filter((q) => q.eq(q.field("isPublished"), true))
      .order("desc")
      .collect();
  },
});

// List all (Admin Panel only)
export const listAll = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    return await ctx.db.query("content").order("desc").collect();
  },
});

// Get single content by ID (Admin Panel only)
export const getById = query({
  args: { token: v.string(), id: v.id("content") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    return await ctx.db.get(args.id);
  },
});

// Update existing content (Admin only)
export const updateContent = mutation({
  args: {
    token: v.string(),
    id: v.id("content"),
    title: v.string(),
    slug: v.string(),
    body: v.string(),
    imageUrl: v.optional(v.string()),
    imageAltText: v.optional(v.string()),
    metaTitle: v.optional(v.string()),
    metaDescription: v.optional(v.string()),
    type: v.string(),
    author: v.string(),
    isPublished: v.boolean(),
    tags: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    const { token: _token, id, ...fields } = args;
    assertValidSlug(fields.slug);
    assertSafeUrl(fields.imageUrl, "Image URL");

    await ctx.db.patch(id, fields);
    await ctx.scheduler.runAfter(0, internal.content.triggerNetlifyBuild);
  },
});

// Delete content (Admin only)
export const deleteContent = mutation({
  args: { token: v.string(), id: v.id("content") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    const content = await ctx.db.get(args.id);
    const wasPublished = content?.isPublished;
    await ctx.db.delete(args.id);
    if (wasPublished) {
      await ctx.scheduler.runAfter(0, internal.content.triggerNetlifyBuild);
    }
  },
});

// Toggle publish status (Admin only)
export const togglePublish = mutation({
  args: { token: v.string(), id: v.id("content"), isPublished: v.boolean() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    await ctx.db.patch(args.id, { isPublished: args.isPublished });
    await ctx.scheduler.runAfter(0, internal.content.triggerNetlifyBuild);
  },
});

// Get Next/Prev published content (Public)
export const getAdjacent = query({
  args: { currentId: v.id("content"), type: v.string() },
  handler: async (ctx, args) => {
    const all = await ctx.db
      .query("content")
      .withIndex("by_type", (q) => q.eq("type", args.type))
      .filter((q) => q.eq(q.field("isPublished"), true))
      .order("desc")
      .collect();

    const currentIndex = all.findIndex((item) => item._id === args.currentId);

    return {
      prev: currentIndex > 0 ? all[currentIndex - 1] : null,
      next: currentIndex < all.length - 1 ? all[currentIndex + 1] : null,
    };
  },
});

// Internal Action to trigger Netlify Build Hook
export const triggerNetlifyBuild = internalAction({
  args: {},
  handler: async () => {
    const hookUrl = process.env.NETLIFY_BUILD_HOOK;
    if (!hookUrl) {
      console.log("NETLIFY_BUILD_HOOK is not configured.");
      return;
    }

    try {
      const response = await fetch(hookUrl, { method: "POST" });
      if (!response.ok) {
        console.error("Failed to trigger Netlify Build Hook:", response.status);
      }
    } catch {
      console.error("Error triggering Netlify Build Hook.");
    }
  },
});
