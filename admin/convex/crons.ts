import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.daily(
  "cleanup-expired-sessions-and-rate-limits",
  { hourUTC: 2, minuteUTC: 30 },
  internal.maintenance.cleanupExpiredOperationalData
);

export default crons;
