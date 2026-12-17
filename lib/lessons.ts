/**
 * The `lesson_status` enum only has 'scheduled' and 'cancelled'. There is no
 * 'ended' value and nothing flips a lesson to one -- "scheduled" really means
 * "not cancelled".
 *
 * Hours, however, are consumed by the clock: `enrollment_balances` counts a
 * lesson as used once `ends_at <= now()`. So a lesson that finished this
 * morning is still stored as 'scheduled' while already being billed against
 * the student's hours.
 *
 * Rendering the raw status therefore shows a lesson as "Scheduled" after it has
 * happened, which makes hours bought, hours used and the schedule look like
 * they disagree. This derives the status a reader expects instead.
 */
export function lessonDisplayStatus(
  status: string,
  endsAt: string,
  nowMs: number,
): string {
  if (status === "scheduled" && new Date(endsAt).getTime() <= nowMs) {
    return "completed";
  }
  return status;
}
