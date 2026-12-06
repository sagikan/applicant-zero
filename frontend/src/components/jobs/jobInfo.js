const FRESH_JOB_MS = 24 * 60 * 60 * 1000;
const GHOST_DAYS = 60;
const TIP_MARGIN = 8;

// Turns a match score into a level
export function scoreLevel(score) {
  if (score >= 70) return "high";
  if (score >= 45) return "mid";

  return "low";
}

// Counts whole days from a date (YYYY-MM-DD) to now
function daysSince(day, now = Date.now()) {
  const start = new Date(`${String(day).slice(0, 10)}T00:00:00`);

  return Math.max(0, Math.floor((now - start.getTime()) / 86_400_000));
}

// Describes how long ago a job was posted
export function postingAge(postedAt) {
  const days = daysSince(postedAt);
  const level = days <= 7 ? "fresh" : days <= 30 ? "aging" : "stale";
  const ago = days === 0 ? "today"
    : days === 1 ? "yesterday"
      : days < 14 ? `${days} days ago`
        : days < 60 ? `${Math.round(days / 7)} weeks ago`
          : `${Math.round(days / 30)} months ago`;

  return { level, label: `Posted ${ago}` };
}

// Checks whether a job was found by a search in the last day and hasn't been acted on
export function isFreshJob(job, now = Date.now()) {
  return job.state === "new" && job.source === "search" && now - new Date(job.created_at).getTime() < FRESH_JOB_MS;
}

// Explains why a job not yet applied to may be a ghost job (listed for months, or re-posted), or returns null
export function ghostHint(job, now = Date.now()) {
  if (job.state === "applied") {
    return null;
  }

  const days = job.listed_since ? daysSince(job.listed_since, now) : 0;
  const reposts = job.reposts || 0;
  const reasons = [];

  if (days >= GHOST_DAYS) reasons.push(`open for ${Math.floor(days / 7)} weeks`);
  if (reposts > 0) reasons.push(`re-posted ${reposts === 1 ? "once" : reposts === 2 ? "twice" : `${reposts} times`}`);

  return reasons.length ? `Possible ghost job: ${reasons.join(", ")}` : null;
}

// Returns how far to move a tip sideways to keep it inside the bounds, keeping its left edge in when it can't fit both
export function tipShift(tip, bounds, margin = TIP_MARGIN) {
  const fromRight = Math.min(0, bounds.right - margin - tip.right);
  const fromLeft = bounds.left + margin - tip.left;

  return Math.max(fromLeft, fromRight);
}
