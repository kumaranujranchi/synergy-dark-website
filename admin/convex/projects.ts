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

// Add a new project (Admin only)
export const addProject = mutation({
  args: {
    token: v.string(),
    title: v.string(),
    description: v.string(),
    category: v.string(),
    imageUrl: v.string(),
    client: v.optional(v.string()),
    projectUrl: v.optional(v.string()),
    features: v.optional(v.array(v.string())),
    order: v.number(),
    displayPage: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    const { token: _token, ...project } = args;
    assertSafeUrl(project.projectUrl, "Project URL");
    if (project.imageUrl.startsWith("http")) {
      assertSafeUrl(project.imageUrl, "Image URL");
    }
    return await ctx.db.insert("projects", project);
  },
});

// List all projects (Public portfolio)
export const listProjects = query({
  handler: async (ctx) => {
    const projects = await ctx.db.query("projects").order("asc").collect();
    return Promise.all(
      projects.map(async (project) => ({
        ...project,
        imageUrl: project.imageUrl.startsWith("http")
          ? project.imageUrl
          : (await ctx.storage.getUrl(project.imageUrl as any)) || project.imageUrl,
      }))
    );
  },
});

// Delete a project (Admin only)
export const deleteProject = mutation({
  args: { token: v.string(), id: v.id("projects") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    await ctx.db.delete(args.id);
  },
});

// Get a single project by ID (Public portfolio)
export const getProject = query({
  args: { id: v.id("projects") },
  handler: async (ctx, args) => {
    const project = await ctx.db.get(args.id);
    if (!project) return null;
    return {
      ...project,
      imageUrl: project.imageUrl.startsWith("http")
        ? project.imageUrl
        : (await ctx.storage.getUrl(project.imageUrl as any)) || project.imageUrl,
      rawImageUrl: project.imageUrl,
    };
  },
});

// Update an existing project (Admin only)
export const updateProject = mutation({
  args: {
    token: v.string(),
    id: v.id("projects"),
    title: v.string(),
    description: v.string(),
    category: v.string(),
    imageUrl: v.string(),
    client: v.optional(v.string()),
    projectUrl: v.optional(v.string()),
    features: v.optional(v.array(v.string())),
    order: v.number(),
    displayPage: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    const { token: _token, id, ...updates } = args;
    assertSafeUrl(updates.projectUrl, "Project URL");
    if (updates.imageUrl.startsWith("http")) {
      assertSafeUrl(updates.imageUrl, "Image URL");
    }
    await ctx.db.patch(id, updates);
  },
});
