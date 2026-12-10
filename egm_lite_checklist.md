# Checklist: calm todo page

## Task

A simple todo webpage for one person that shows visually what needs doing and
in what priority. Long-term, weekly and daily tasks, each with an optional
deadline. Saves locally. A visual calendar. No logins, no hosting. It should
not be stress inducing.

Decided: a plain web page (not Electron), one file
([options compared](egm_lite_alternatives.md)). A daily task is a one-off.

## Changes

All in one new file, `todo/index.html` (HTML, CSS and JavaScript, no
libraries, opened by double-click).

- [ ] **Saved shape:** `{version, tasks: [{id, title, when, priority,
  deadline, done, doneDate, periodDate}]}`, dates as local `YYYY-MM-DD`,
  `deadline` and `doneDate` may be `null`. `periodDate` is the day the task
  belongs to: set on add, reset only when "when" changes. `doneDate` is set on
  done and cleared on undo. Stored under the `localStorage` key `calm-todo`.
  Allowed values: `version: 1`, `when`: `"today" | "week" | "long"`,
  `priority`: `"focus" | "soon" | "whenever"`, dates matching `YYYY-MM-DD`.
  The same check runs on load and on Import.
- [ ] **Finished tasks:** a finished Today task is hidden after the day it was
  done, a finished weekly task after that week. Finished long-term tasks stay,
  faded.
- [ ] **Two tabs:** on the window `storage` event, reload tasks and re-render,
  so a stale tab can't overwrite newer tasks.
- [ ] **Past midnight:** work out "today" at each render, and re-render on
  `visibilitychange`.
- [ ] **Add a task:** title (required, blank is rejected), when (Today, This
  week, Long term), priority (Focus, Soon, Whenever), optional deadline.
- [ ] **Manage a task:** mark done or undo, edit, delete (asks first).
- [ ] **Task view:** three sections, Today largest. Within a section, sort by
  priority, then deadline. Priority shows as a word as well as a colour.
  Finished tasks fade and move to the bottom. Empty sections show a friendly
  line.
- [ ] **Carried over:** an unfinished Today task from an earlier day, an
  unfinished weekly task from an earlier week (weeks start Monday), or any
  unfinished task past its deadline stays visible with a soft "carried over"
  note. A deadline of today or later overrides this: the task is not carried
  over.
- [ ] **Calendar:** month grid with previous and next buttons, today marked, a
  dot on days with unfinished deadlines. Clicking a day lists its tasks.
- [ ] **Calm design:** soft colours, plenty of space, no red, no "overdue",
  no counters of unfinished tasks.
- [ ] **Saving:** store tasks in `localStorage` on every change. If saved data
  can't be read, or saving fails, show a message and do not overwrite what is
  there. While saved data is unreadable, adding and editing are disabled; only
  a confirmed Import may replace it. If a save fails, the change stays on
  screen with a lasting "not saved, use Export" message, and Export includes it.
- [ ] **Backup:** Export downloads a JSON file. Import checks the file against
  the saved shape, rejects bad files without changing anything, and asks before
  replacing tasks.
- [ ] **Safety and access:** task text is inserted as text, never as HTML.
  Controls have labels and work by keyboard.
- [ ] **Date self-check:** opening the page with `?test` runs a few asserts on
  the carried-over and calendar date logic, using local dates (not UTC).

## Tests

- [ ] Open `todo/index.html?test`: the console ends with
  "date checks: N/N passed". The checks cover Sunday to Monday, a month and
  year change, and a deadline of today (not carried over). With a made-up
  "today", they also check that a finished Today task is hidden the next day, a
  finished weekly task the next week, unfinished ones show "carried over", and a
  new future deadline clears it.
- [ ] In the console, run
  `Storage.prototype.setItem = () => { throw new Error() }`, then add a task:
  it stays on screen, the "not saved" message shows, and Export includes it.
- [ ] In the console, set the `calm-todo` key to `{bad` and reload: a message
  appears, editing is disabled, and the stored value is unchanged.
- [ ] Add a task titled `<img src=x onerror=alert(1)>`: it shows as plain text
  and no alert appears.
- [ ] Add a task with a blank title: it is refused.
- [ ] Mark one task done, edit another, delete a third, reload: all three
  changes are still there.
- [ ] Add one task in each section: each appears in the right place, and the
  one with a deadline gets a calendar dot.
- [ ] `[⏳ ACK]` Close the browser completely and reopen the file: the tasks
  are still there. (Browser storage for a double-clicked file is assumed to
  persist; not yet proven.)
- [ ] Export, delete a task, import: the task comes back.
- [ ] Import a text file that isn't a backup: it is refused and tasks are
  unchanged.
- [ ] Set a task's deadline to yesterday: it shows "carried over", with no red.

## Left out on purpose

Electron, logins, sync, hosting, reminders, repeating tasks, streaks, drag and
drop, search, calendar libraries.

## Review points rejected

- Sort order for undated tasks and the contents of a calendar day: the obvious
  behaviour applies (undated tasks sort last; a day lists tasks due that day)
  and is cheap to change later.

## Known risks

- Tasks live in one browser on one computer. Clearing browser data erases them;
  Export is the only backup.
- Moving or renaming the file may, in some browsers, lose access to saved tasks.

---

### 🔍 Assumption Lifecycle Legend:

- `[⚠️ UNVERIFIED]`: Siloed external contract. Requires indisputable evidence
  to verify.
- `[⏳ ACK]`: Acknowledged assumption. Factual evidence unavailable; risk
  accepted and opaque-box empirical test strictly scheduled.
