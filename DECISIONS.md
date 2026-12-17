# Decisions

This file explains the choices I made while building the app. It covers the open
decisions from the brief, a few other choices worth explaining, the improvements I
added, and what I would build next. For each rule, I point to the exact place in the
database where it is enforced, so the explanation can be checked against the code.

---

## Part 1 — The open decisions

### 1. How the invoice is calculated, and how hours are counted

The invoice amount is `hours_purchased × student_rate`. A student buys one package of
hours per class and is charged for it up front. This is the simplest and clearest way
to bill for a package.

The rate is saved onto the enrollment at the moment of purchase
(`enrollments.student_rate_snapshot`, set by `enroll_in_class`). Because the price is
frozen at that point, changing the class rate later never re-bills someone who already
paid.

Hours are counted as "used" only after a lesson has actually ended, and only for lessons
that happen after the student paid. The `enrollment_balances` view counts a lesson when
it is `scheduled`, its end time has passed, the invoice is paid, and the lesson ended
after the payment date. A cancelled lesson is never counted.

`hours_remaining` is calculated live (`hours_purchased − hours_used`) instead of being
stored. This means the number is always correct and there is no separate counter that
could drift out of sync.

The reason for counting only lessons after payment is fairness: a student should not
lose package hours for lessons that happened before their payment arrived.

A lesson that is still in the future does not reduce the balance. Hours are only spent
once the teaching has actually happened. This matters when a lesson is cancelled: the
student keeps those hours, because nothing was ever deducted for a lesson that had not
taken place yet.

The stored lesson status is only `scheduled` or `cancelled`. There is no `ended` value,
and nothing rewrites a lesson's status when its end time passes. The database records
only the decision a person actually made, which is whether the lesson was cancelled.
Whether a lesson has finished is a question about the clock, so it is answered by
comparing the end time to the current time.

This has one consequence worth naming. A lesson that has already taken place is still
stored as `scheduled`, while the hours calculation already counts it as used. Showing
the stored status as-is would label a lesson that finished in the morning "Scheduled",
sitting next to a balance that has already gone down, which reads as a bug. The screens
therefore display "Completed" once a lesson's end time has passed (`lib/lessons.ts`).
This is a label only. Nothing is written back to the database.

The student screen also shows hours bought, hours used, and hours left side by side, so
the subtraction is visible rather than something to be worked out.

### 2. What happens to already-paid students when a class changes

All class changes go through one admin-only function, `update_class`, which applies them
together so the data stays consistent.

- **Rate change:** does not affect anyone already enrolled, because their price was
  frozen at purchase. Only new enrollments use the new rate. The edit screen says this
  clearly so the admin knows what to expect.
- **Capacity change:** can be raised at any time, but cannot be set below the number of
  students already enrolled. `update_class` rejects that, so no enrolled student is ever
  pushed out.
- **Tutor change:** allowed. New lessons go to the new tutor, and earnings already
  recorded for past lessons are left exactly as they were.

### 3. What happens when a student runs out of hours, or a lesson is cancelled

A cancelled lesson is marked as `cancelled`. It uses up no student hours and pays the
tutor nothing, because earnings only ever come from logbook entries, and an entry can
only be written for a lesson that has already ended.

For running out of hours, the remaining balance is shown everywhere the student and
admin look, and it is also enforced. A lesson cannot be scheduled if it would commit
more hours than a paid student has left. The tutor is told which student is short and
by how much, and that student has to buy more hours before the lesson can be booked.

The check counts every lesson that is still `scheduled` and ends after the student paid,
including lessons in the future, not only lessons that have already ended. Counting only
past lessons would let a tutor schedule a year of lessons in one sitting and discover
the shortfall one lesson at a time, which is exactly the problem this prevents.

A group class is limited by its smallest remaining package. A lesson is one event for
everybody in the class, so it cannot run for some students and not others. The
alternative was to let the class continue and allow the short student's balance to go
negative, which means teaching that nobody has paid for. Blocking is the safer default:
it fails loudly, at the moment someone can still do something about it.

This runs as a database trigger on `lessons`, not as a check inside the server action,
so it holds for any caller: the screen, the API, or SQL.

### 4. What happens when the admin finds a problem in a submitted logbook

A logbook moves through three states: `draft`, `submitted`, and `approved`, with one way
back from `submitted` to `draft`.

- If something is wrong, the admin can send the logbook back to `draft`
  (`reject_logbook`). The tutor fixes it and submits again.
- Approving a logbook (`approve_logbook`) is the only step that locks it as read-only
  and pays the tutor. The lock is enforced by a database trigger.
- A logbook can only be approved from `submitted`, and only sent back from `submitted`.
  Because of this, there is no way to pay a tutor twice or to edit a logbook after it is
  approved.

### 5. How an invoice becomes Paid, and whether it can be undone

Payment is simulated; there is no real payment gateway. A student can pay their own
invoice, and an admin can pay any invoice. Both go through one function, `pay_invoice`,
which checks who is calling and records who paid and when.

Undoing a payment is admin-only (`mark_invoice_unpaid`), so a mistaken payment can be
corrected but a student cannot un-pay their way back out. A database rule keeps the paid
status and the payment date in step, so an invoice can never be left half-paid.

---

## Part 2 — Other choices worth explaining

### Tutors never see any rate — blocked in the database, not just hidden in the screen

This is the choice I thought about most. Database access rules work row by row, not
column by column, so I put the sensitive money in its own table, `class_rates`, which
only the admin can read. The main `classes` table has no rates in it, so tutors and
paying students can still read a class for ownership checks without ever seeing a price.

Because of this:

- A tutor reading `class_rates` gets nothing back.
- A tutor reading `enrollments` (which holds the frozen student price) also gets nothing
  back, because that table only shows rows to the student who owns them or to an admin.
- The student catalog function shows the student rate only to students and admins, and
  never shows the tutor rate to anyone.

Tutors still see their own earnings (the calculated amount), just never the rate behind
it. I checked this through the raw API, not only the screens.

### Business rules live in the database

Every important rule is enforced in the database itself — through access policies,
triggers, constraints, and functions that check who is calling. This means the rules
still hold even if a request skips the app and talks to the API directly. The app layer
is there for a smooth experience and friendly messages, not for security.

- No duplicate enrollment — a check inside `enroll_in_class` plus a unique constraint.
- No going over capacity — a trigger on enrollments.
- No overlapping lessons for one tutor — a database exclusion constraint; end time must
  be after start time.
- Earnings cannot be paid twice — each lesson can appear in earnings only once, and
  approving a logbook again simply does nothing.

### Money and time

Money is stored as whole Rupiah (no decimals), so totals are always exact. Times are
stored in UTC but entered and displayed in WIB (Jakarta time), and the logbook month is
matched in WIB, since that is the time zone the business runs in.

---

## Part 3 — Improvements I added

The brief asks for depth over quantity, so I focused on improvements that solve the real
problems described in "How the business works".

1. **Earnings preview before approval.** The admin can see exactly what a tutor will be
   paid before approving the month's logbook. This removes the monthly back-and-forth of
   tutors asking what they will earn. Who it helps: admin and tutor. Why this over the
   alternative: approving first and sorting out the number later is where disagreements
   start. Left out: exporting a payout history.

2. **Profit margin per class.** The admin class page shows the margin per hour per
   student (student rate minus tutor rate), which answers "is this class making money?"
   at a glance. Who it helps: admin. Why this over the alternative: full business
   reporting would be too much for the stated need. Left out: company-wide reports and
   charts.

3. **An admin dashboard of the numbers that matter.** The overview shows unpaid invoices
   and the total owed, money collected, and how many logbooks are waiting for approval;
   each class page shows how many hours every student has left. Who it helps: admin. Why
   this over the alternative: these are the exact things the brief says the admin chases
   today. Left out: date filters and trend lines.

4. **Revenue by month, with a drill-down into where it came from.** "Collected revenue"
   is no longer a single number. It is broken down by the month the invoice was paid (in
   WIB), and clicking a month opens a page showing which classes the money came from and
   every individual payment behind it — student, class, when it was paid, and who marked
   it paid. Who it helps: admin. Why this over the alternative: one lifetime total cannot
   answer "how did we do this month?" or "which class brings the money in?", while a full
   reporting tool would be far more than the business needs. Left out: charts, date-range
   filters, and export.

5. **A review queue, so approving a month is one pass instead of one page per logbook.**
   The logbooks page now opens with a "Needs review" queue listing every submitted
   logbook *together with the payout it will create*, a running total of what is about to
   be paid, and a single "Approve selected & pay" action. Who it helps: the admin, and
   tutors who get paid sooner. Why this over the alternative: approval work grows with
   the number of classes, and having to open every logbook just to click one button is
   the kind of chore that makes a month's approvals slip. This weakens no rule: approval
   is still admin-only, earnings are still previewed before approving, and an approved
   logbook is still read-only. Auto-approval was deliberately rejected, because the brief
   requires an admin to approve. Left out: a note explaining why a logbook was sent back,
   and filtering the queue by tutor or class.

6. **Class descriptions and cover images.** An admin can give a class a short description
   and upload a cover image, which students see in the catalogue before they enroll. Who
   it helps: students choosing a class, and the admin presenting them. Why this over the
   alternative: a bare class name gives a student nothing to decide on, and simply pasting
   an image URL is not something an admin would realistically do. Images upload straight
   to Supabase Storage from the browser into a dedicated bucket that is **public to read
   but admin-only to write**, enforced by a storage policy rather than by hiding the
   button. Left out: multiple images per class, cropping, and any optimisation beyond a
   2 MB limit.

---

## Part 4 — What I would build next

- **A low-hours warning and a top-up flow.** Scheduling past a student's balance is now
  blocked, but the block is the first warning anyone gets. The next step is to warn the
  student and the admin while the hours are merely running low, and to let a student buy
  more hours for a class they are already in, so a class is never held up waiting for
  someone to top up.
- **An audit trail for payments.** Since a payment can be undone, it would be safer to
  record each undo as well. Today the app records who paid and when, but not the reversal.
- **A note on a rejected logbook,** so the tutor can see why it was sent back, not just
  that it was.

---

## Part 5 — Known limitations

These are honest trade-offs for a one-day build:

- Payments are simulated. There is no real gateway, confirmation, or refund.
- There is no sign-up flow, by design. Accounts are seeded, as the brief requires.
