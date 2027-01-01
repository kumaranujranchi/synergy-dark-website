import { internalMutation } from "./_generated/server";
import { SESSION_TTL_MS } from "./lib/security";

/**
 * Daily data-minimization cleanup: removes expired admin sessions and stale rate-limit records.
 */
export const cleanupExpiredOperationalData = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();

    const sessions = await ctx.db.query("sessions").collect();
    let deletedSessions = 0;
    for (const s of sessions) {
      const expiresAt = s.expiresAt ?? s.createdAt + SESSION_TTL_MS;
      if (now > expiresAt) {
        await ctx.db.delete(s._id);
        deletedSessions++;
      }
    }

    const limits = await ctx.db.query("rateLimits").collect();
    let deletedLimits = 0;
    for (const rl of limits) {
      if (now >= rl.resetAt) {
        await ctx.db.delete(rl._id);
        deletedLimits++;
      }
    }

    return { deletedSessions, deletedLimits };
  },
});
