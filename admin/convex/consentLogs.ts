import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import {
  CONSENT_NOTICE_VERSION,
  assertMaxLength,
  enforceRateLimit,
  requireAdmin,
} from "./lib/security";

const ALLOWED_ACTIONS = new Set([
  "accept_all",
  "reject_all",
  "save_preferences",
]);

const ALLOWED_LANGS = new Set(["en", "hi"]);

// Public anonymous consent log (stores no PII: no name, email, phone, or IP)
export const recordConsent = mutation({
  args: {
    consentId: v.string(),
    action: v.string(),
    language: v.string(),
    assistantPrefs: v.boolean(),
    analytics: v.boolean(),
    marketing: v.boolean(),
    pagePath: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await enforceRateLimit(ctx, "consent_log_write", 120, 60 * 60 * 1000);
    assertMaxLength(args.consentId, 64, "Consent ID");
    assertMaxLength(args.pagePath, 200, "Page path");

    if (!ALLOWED_ACTIONS.has(args.action)) {
      throw new Error("Invalid consent action.");
    }
    const language = ALLOWED_LANGS.has(args.language) ? args.language : "en";

    await ctx.db.insert("consentLogs", {
      consentId: args.consentId.trim(),
      action: args.action,
      language,
      noticeVersion: CONSENT_NOTICE_VERSION,
      essential: true,
      assistantPrefs: args.assistantPrefs,
      analytics: args.analytics,
      marketing: args.marketing,
      pagePath: args.pagePath?.slice(0, 200),
      createdAt: Date.now(),
    });

    return { ok: true };
  },
});

// Admin-only: view latest anonymous consent logs
export const listConsentLogs = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    return await ctx.db.query("consentLogs").order("desc").take(200);
  },
});
