import { internalQuery, mutation, query } from "./_generated/server";
import { v } from "convex/values";
import {
  SESSION_TTL_MS,
  enforceRateLimit,
  generateSecureToken,
  timingSafeEqual,
} from "./lib/security";

// Log in the user by checking the password against the Convex environment variable
export const login = mutation({
  args: { password: v.string() },
  handler: async (ctx, args) => {
    // Brute-force protection: max 10 login attempts per 15 minutes
    await enforceRateLimit(ctx, "admin_login", 10, 15 * 60 * 1000);

    const adminPassword = process.env.ADMIN_PASSWORD;
    if (!adminPassword) {
      throw new Error("Admin authentication is not configured.");
    }

    if (args.password.length > 256 || !timingSafeEqual(args.password, adminPassword)) {
      throw new Error("Incorrect password.");
    }

    const token = generateSecureToken();
    const now = Date.now();

    await ctx.db.insert("sessions", {
      token,
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS,
    });

    return token;
  },
});

async function isSessionValid(ctx: any, token: string | undefined): Promise<boolean> {
  if (!token || typeof token !== "string" || token.length < 16) return false;

  const session = await ctx.db
    .query("sessions")
    .withIndex("by_token", (q: any) => q.eq("token", token))
    .first();

  if (!session) return false;

  const expiresAt = session.expiresAt ?? session.createdAt + SESSION_TTL_MS;
  return Date.now() <= expiresAt;
}

// Verify if a token is valid (client-facing)
export const verifySession = query({
  args: { token: v.optional(v.string()) },
  handler: async (ctx, args) => {
    return await isSessionValid(ctx, args.token);
  },
});

// Internal query used by actions to verify admin sessions
export const verifySessionInternal = internalQuery({
  args: { token: v.optional(v.string()) },
  handler: async (ctx, args) => {
    return await isSessionValid(ctx, args.token);
  },
});

// Log out the user by deleting their session
export const logout = mutation({
  args: { token: v.optional(v.string()) },
  handler: async (ctx, args) => {
    if (!args.token) return;

    const session = await ctx.db
      .query("sessions")
      .withIndex("by_token", (q) => q.eq("token", args.token!))
      .first();

    if (session) {
      await ctx.db.delete(session._id);
    }
  },
});
