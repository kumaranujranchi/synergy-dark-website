import { internalMutation } from "./_generated/server";
import {
  APPLICATION_RETENTION_MS,
  LEAD_RETENTION_MS,
  SESSION_TTL_MS,
} from "./lib/security";

/**
 * Daily DPDP Sec 8(7) storage-limitation & data-minimization cleanup:
 * - Removes expired admin sessions (24h TTL) and stale rate-limit windows
 * - Removes job applications & stored resume files older than 12 months
 * - Removes contact/chatbot leads older than 24 months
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

    const apps = await ctx.db.query("jobApplications").collect();
    let deletedApps = 0;
    for (const app of apps) {
      if (now - app.appliedAt > APPLICATION_RETENTION_MS) {
        if (app.resumeStorageId) {
          await ctx.storage.delete(app.resumeStorageId);
        }
        await ctx.db.delete(app._id);
        deletedApps++;
      }
    }

    const leads = await ctx.db.query("leads").collect();
    let deletedLeads = 0;
    for (const lead of leads) {
      if (now - lead._creationTime > LEAD_RETENTION_MS) {
        await ctx.db.delete(lead._id);
        deletedLeads++;
      }
    }

    return { deletedSessions, deletedLimits, deletedApps, deletedLeads };
  },
});
