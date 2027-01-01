import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import {
  ALLOWED_RESUME_MIME_TYPES,
  CONSENT_NOTICE_VERSION,
  MAX_RESUME_SIZE_BYTES,
  assertMaxLength,
  assertSafeUrl,
  assertValidEmail,
  enforceRateLimit,
  requireAdmin,
} from "./lib/security";

// Post a new job (Admin only)
export const postJob = mutation({
  args: {
    token: v.string(),
    title: v.string(),
    department: v.string(),
    location: v.string(),
    type: v.string(),
    description: v.string(),
    salaryRange: v.optional(v.string()),
    isActive: v.boolean(),
    customQuestions: v.optional(
      v.array(
        v.object({
          question: v.string(),
          required: v.boolean(),
        })
      )
    ),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    const { token: _token, ...jobFields } = args;
    return await ctx.db.insert("jobs", {
      ...jobFields,
      postedAt: Date.now(),
    });
  },
});

// List jobs (Public returns active only; Admin with valid token receives all)
export const listJobs = query({
  args: { token: v.optional(v.string()) },
  handler: async (ctx, args) => {
    if (args.token) {
      await requireAdmin(ctx, args.token);
      return await ctx.db.query("jobs").order("desc").collect();
    }
    return await ctx.db
      .query("jobs")
      .withIndex("by_active", (q) => q.eq("isActive", true))
      .order("desc")
      .collect();
  },
});

// Get a job by ID (Public returns active only; Admin with valid token receives any)
export const getJobById = query({
  args: { id: v.id("jobs"), token: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const job = await ctx.db.get(args.id);
    if (!job) return null;
    if (!job.isActive) {
      await requireAdmin(ctx, args.token);
    }
    return job;
  },
});

// Toggle job status (Admin only)
export const toggleJobStatus = mutation({
  args: { token: v.string(), id: v.id("jobs"), isActive: v.boolean() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    await ctx.db.patch(args.id, { isActive: args.isActive });
  },
});

// Submit a job application (Public with validation & rate limit)
export const submitApplication = mutation({
  args: {
    jobId: v.id("jobs"),
    name: v.string(),
    email: v.string(),
    phone: v.string(),
    resumeUrl: v.optional(v.string()),
    resumeStorageId: v.optional(v.id("_storage")),
    portfolioUrl: v.optional(v.string()),
    message: v.optional(v.string()),
    answers: v.optional(
      v.array(
        v.object({
          question: v.string(),
          answer: v.string(),
        })
      )
    ),
    consentGiven: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await enforceRateLimit(ctx, "applications_submit", 20, 60 * 60 * 1000);
    if (args.consentGiven !== true) {
      throw new Error("Consent is required to submit your application.");
    }
    assertMaxLength(args.name, 120, "Name");
    assertValidEmail(args.email);
    assertMaxLength(args.phone, 30, "Phone");
    assertMaxLength(args.message, 5000, "Message");
    assertSafeUrl(args.portfolioUrl, "Portfolio URL");
    assertSafeUrl(args.resumeUrl, "Resume URL");

    if (args.answers && args.answers.length > 20) {
      throw new Error("Too many answers submitted.");
    }
    if (args.answers) {
      for (const a of args.answers) {
        assertMaxLength(a.question, 500, "Question");
        assertMaxLength(a.answer, 2000, "Answer");
      }
    }

    const job = await ctx.db.get(args.jobId);
    if (!job || !job.isActive) {
      throw new Error("This job posting is no longer accepting applications.");
    }

    let savedStorageId = args.resumeStorageId;
    if (args.resumeStorageId) {
      const metadata = await ctx.storage.getMetadata(args.resumeStorageId);
      if (!metadata) {
        throw new Error("Uploaded resume file not found.");
      }
      if (
        !metadata.contentType ||
        !ALLOWED_RESUME_MIME_TYPES.has(metadata.contentType)
      ) {
        await ctx.storage.delete(args.resumeStorageId);
        throw new Error("Only PDF, DOC, and DOCX resume files are allowed.");
      }
      if (metadata.size > MAX_RESUME_SIZE_BYTES) {
        await ctx.storage.delete(args.resumeStorageId);
        throw new Error("Resume file size must be 5 MB or less.");
      }
    }

    return await ctx.db.insert("jobApplications", {
      ...args,
      name: args.name.trim(),
      email: args.email.trim(),
      phone: args.phone.trim(),
      resumeStorageId: savedStorageId,
      status: "pending",
      appliedAt: Date.now(),
      consentGiven: true,
      consentAt: Date.now(),
      consentNoticeVersion: CONSENT_NOTICE_VERSION,
      consentPurpose: "recruitment_evaluation",
    });
  },
});

// List applications (Admin only - resolves resumeStorageId URLs while preserving legacy resumeUrl)
export const listApplications = query({
  args: { token: v.string(), jobId: v.optional(v.id("jobs")) },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    const apps = args.jobId
      ? await ctx.db
          .query("jobApplications")
          .withIndex("by_job", (q) => q.eq("jobId", args.jobId!))
          .collect()
      : await ctx.db.query("jobApplications").order("desc").collect();

    return await Promise.all(
      apps.map(async (app) => ({
        ...app,
        resumeUrl: app.resumeStorageId
          ? (await ctx.storage.getUrl(app.resumeStorageId)) || app.resumeUrl
          : app.resumeUrl,
      }))
    );
  },
});

// Update job application status (Admin only)
export const updateApplicationStatus = mutation({
  args: {
    token: v.string(),
    id: v.id("jobApplications"),
    status: v.string(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    const allowed = new Set(["pending", "reviewed", "interviewing", "hired", "rejected"]);
    if (!allowed.has(args.status)) {
      throw new Error("Invalid application status.");
    }
    return await ctx.db.patch(args.id, { status: args.status });
  },
});

// Update job application notes (Admin only)
export const updateApplicationNotes = mutation({
  args: {
    token: v.string(),
    id: v.id("jobApplications"),
    notes: v.string(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    assertMaxLength(args.notes, 10000, "Notes");
    return await ctx.db.patch(args.id, { notes: args.notes });
  },
});

// Delete a job application (Admin only)
export const deleteApplication = mutation({
  args: {
    token: v.string(),
    id: v.id("jobApplications"),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    return await ctx.db.delete(args.id);
  },
});
