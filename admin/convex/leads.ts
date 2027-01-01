import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import {
  CONSENT_NOTICE_VERSION,
  assertMaxLength,
  assertValidEmail,
  enforceRateLimit,
  requireAdmin,
} from "./lib/security";

// Create a new lead (Called from the frontend contact form / chatbot)
export const addLead = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    subject: v.optional(v.string()),
    message: v.string(),
    chatSummary: v.optional(v.string()),
    chatTranscript: v.optional(v.string()),
    consentGiven: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await enforceRateLimit(ctx, "leads_submit", 30, 60 * 60 * 1000);
    if (args.consentGiven !== true) {
      throw new Error("Consent is required to submit your enquiry.");
    }
    assertMaxLength(args.name, 120, "Name");
    assertValidEmail(args.email);
    assertMaxLength(args.phone, 30, "Phone");
    assertMaxLength(args.subject, 200, "Subject");
    assertMaxLength(args.message, 5000, "Message");
    assertMaxLength(args.chatSummary, 5000, "Chat summary");
    assertMaxLength(args.chatTranscript, 25000, "Chat transcript");

    const leadId = await ctx.db.insert("leads", {
      name: args.name.trim(),
      email: args.email.trim(),
      phone: args.phone?.trim(),
      subject: args.subject?.trim(),
      message: args.message.trim(),
      chatSummary: args.chatSummary,
      chatTranscript: args.chatTranscript,
      status: "new",
      consentGiven: true,
      consentAt: Date.now(),
      consentNoticeVersion: CONSENT_NOTICE_VERSION,
      consentPurpose: args.chatTranscript
        ? "ai_chat_enquiry_followup"
        : "contact_enquiry_followup",
    });
    return leadId;
  },
});

// List all leads (For Admin Panel - requires admin session)
export const listLeads = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    return await ctx.db.query("leads").order("desc").collect();
  },
});

// Update lead status (For Admin Panel - requires admin session)
export const updateLeadStatus = mutation({
  args: {
    token: v.string(),
    id: v.id("leads"),
    status: v.string(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    const allowed = new Set(["new", "contacted", "qualified", "closed"]);
    if (!allowed.has(args.status)) {
      throw new Error("Invalid lead status.");
    }
    await ctx.db.patch(args.id, { status: args.status });
  },
});

// Delete / erase a lead (Admin only - DPDP erasure support)
export const deleteLead = mutation({
  args: {
    token: v.string(),
    id: v.id("leads"),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    await ctx.db.delete(args.id);
  },
});
