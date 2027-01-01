const hour = 3_600_000;

// After three failures allow only a single probe every twelve hours until
// success. Never retry in the same invocation or shorten a Retry-After delay.
export function pollingFailure(
  now: Date,
  failures: number,
  retryAfter?: string,
) {
  const delay = failures >= 3 ? 12 * hour : failures * hour;
  let retryAt = now.getTime() + delay;
  if (retryAfter) {
    const deadline = /^\d+$/.test(retryAfter)
      ? now.getTime() + Number(retryAfter) * 1000
      : Date.parse(retryAfter);
    if (Number.isFinite(new Date(deadline).getTime())) {
      retryAt = Math.max(retryAt, deadline);
    }
  }
  return { failures, retryAt: new Date(retryAt) };
}
