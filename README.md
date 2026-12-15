# Dewstep

**A little closer, every day.** A personal goal planner for iPhone and Android that works in airplane mode.

“Dew” suggests a fresh morning and “step” is the small action that moves a goal forward. It also sounds like “due”, a nod to reminders. This is a working name. Check store and trademark availability before a public launch.

## Running the first implementation

Run `npm ci` and `npm run build:web`, then open `dist/Dewstep.html` in your browser. This standalone offline build starts empty. The [original interactive concept](./Preview.html) has sample data. The [project plan](./Dewstep-Plan.pdf) and the sections below describe the longer-term design.

The first version uses React Native, Expo and TypeScript. All four tabs are connected. Create a goal and add a step, or add a task directly in Today. Turn on **Reserve a time block** to choose a start time, duration and alert. Select weekdays for a weekly routine. Tap a task's title to edit or delete it. Tap the water label to set a target, glass size, interval and waking hours.

Use Node 24 LTS and npm in this directory. Run `npm ci` once after cloning.

| Command | Purpose |
| --- | --- |
| `npm run web` | Run the development version in the browser. |
| `npm start` | Start Metro for an Expo-compatible development client. |
| `npm run android` | Build and run on an Android device or emulator with the Android SDK and JDK installed. |
| `npm run build:apk` | Create `builds/Dewstep-arm64.apk` for a personal ARM64 phone. This local release variant uses the Expo template's debug key for testing. It runs without Metro. Use your own release signing credentials for distribution. |
| `npm run ios` | Build locally with Xcode on a Mac. |
| `npm test` and `npm run typecheck` | Test the calendar, scheduler, reminders and SQLite statements, then check the TypeScript project. |
| `npm run test:offline` | Exercise the built web app in Chromium with networking disabled. Run `npx playwright-core install chromium` once if needed, then `npm run build:web` before the test. |
| `npm run build` | Export Android and iOS JavaScript bundles and create `dist/Dewstep.html`. Use `npm run build:web` for only the browser version. |

### Current behavior and limits

- Each phone has its own versioned SQLite snapshot. The browser uses local storage for the current origin or file. Changing the browser, profile, file path or URL can give you a different copy. There is no sync, recovery service or backup export yet. Avoid using this early build as your only copy of important dates.
- The four tabs use local state and shared components in `src/ui`. The device theme selects the palette. The tab bar uses iOS glass where available with blur and solid fallbacks. Generated native projects are ignored by Git. The Expo configuration and plugins are in `app.json`.
- Blocks use local calendar days and minutes. A block may end at midnight. Split overnight work into two blocks. A series uses selected weekdays from its start date. The weekday pattern stays fixed after creation. Edit one occurrence or split the active series from that occurrence forward. Previous exceptions keep their original identity. Only individual tasks count toward goal progress.
- Mobile reminders use a queue of up to 48 notification times. It covers up to 31 calendar days plus distant tasks and upcoming series starts. Reopening the app refreshes the queue. The browser only stores the preferences. Notification actions, absolute deadlines, encrypted backup and the desktop MCP companion are future work.

### Device checks before relying on reminders

1. Install a standalone test build. Create a task five minutes ahead, allow notifications, enable airplane mode and lock the screen. Record when the alert arrives.
2. Reopen offline, verify the saved task, and move one recurring block. Check that its old alert is removed while the following week's time stays unchanged.
3. Test permission denial, restarting the phone, changing time zone, reaching the water target, undoing a glass and reopening after midnight.

---

## Product roadmap

## The daily experience

Start with one question each morning. **What can I do today that moves a goal forward?** Choose up to three priorities, find time for them around existing commitments, and see the next action on the first screen.

| Screen | What it does |
| --- | --- |
| **Today** | Shows the next block, today's tasks and water progress. Check off a task, snooze a reminder or log a glass in one tap. Keep overdue work visible until reviewed. |
| **Schedule** | Switch between a day timeline and a week timetable. Repeat classes, work and workouts on chosen weekdays. Show open gaps and warn about overlaps. |
| **Goals** | Give a goal a target and optional date. Break it into milestones, link tasks and schedule the next step. Count completed steps or manually logged units. |
| **Review** | See the last seven days, progress by goal and tasks left open. Pick what to move, drop or do next. Keep the review optional. |

**One example** · Set a goal to publish a portfolio with four milestones. Two are complete. Put “Draft case study” in a 45-minute slot at 10 am and set a 10-minute heads-up. Check it off once and the goal moves from 2/4 to 3/4. Moving the block only changes its time.

### Visual direction

Use a blue dawn sky, a warm horizon and a single indigo accent. A frosted tab bar floats above the page. Reserve strong glass effects for controls and sheets. Give task text a quiet, high-contrast background. A droplet and check mark form the app icon.

Use system fonts, large titles, rounded corners, generous tap targets and subtle haptics. Support dark mode, larger text, screen readers, reduced motion and opaque surfaces. Pair color with text or icons. Keep Android back navigation and native date pickers.

## How reminders should behave

**Tasks and deadlines.** Quick Add needs only a title. Date, priority, reminder, goal and duration are optional. A due date is a deadline. A scheduled block reserves time. Let either exist without the other. Offer a reminder at a chosen time or before a block, with Done, Snooze and Reschedule actions.

**Timetable.** Start with one-off, daily and selected-weekday repeats. Give each occurrence its own identity. Moving Tuesday's class should leave next Tuesday untouched. Offer “Only this one” and “This and future” when editing. A moved block takes its relative reminder with it. Keep fixed deadlines unchanged.

**Water.** Let the user choose a daily target, glass size, waking hours and interval, or turn reminders off. Show the next reminder and let them log a glass, undo a mistake or pause for today. Cancel remaining water alerts once the target is reached. Reset the daily total at local midnight and retain history. The amounts in the preview are sample data.

**Evening review.** Group unfinished items once, at a time the user picks. Offer Tomorrow, Pick a day and Leave open. Never silently change a deadline or multiply recurring tasks. A weekly summary can suggest the next action for goals with no time booked.

### Delivery rules

1. Ask for notification permission when the first reminder is created. If declined, save the item, show its status in Today and offer a settings shortcut.
2. Save reminder intent in SQLite. Use [local notifications](https://docs.expo.dev/versions/latest/sdk/notifications/) scheduled with the phone's operating system. Skip push tokens and remote services. Use native repeat triggers for simple patterns when suitable and a bounded queue of upcoming occurrences for exceptions and water.
3. Give each alert a stable key based on the item, occurrence and offset. Cancel obsolete alerts on edits, completion or deletion. Refill on launch, resume, edits and handled actions. Recheck after a reboot, clock change, restore or permission change. Allow for native Android boot handling if tests require it.
4. Keep routines at local wall time when travelling. Store absolute deadlines as instants with the original time zone. Test daylight saving changes. Group simultaneous nudges and skip quiet-hour water reminders. Show a coverage date if the pending queue fills.

**Limit to communicate** · [iOS can deliver a scheduled alert while the app is closed](https://developer.apple.com/documentation/usernotifications/scheduling-a-notification-locally-from-your-app). [Android power settings and alarm permissions](https://developer.android.com/develop/background-work/services/alarms) may affect timing. Focus modes can silence alerts. A finite queue of one-off alerts can run out if the app stays closed. Avoid promises of exact or indefinite delivery.

## Storage and technology

**The phone holds the master copy.** The installed app should launch, save, search, calculate progress and schedule reminders without an account or a connection. No hosted database, analytics, paid APIs or cloud sync are required.

| Layer | Proposed choice and purpose |
| --- | --- |
| Mobile app | React Native with Expo, TypeScript and Expo Router. One shared codebase with native integration where needed. Bundle assets locally. |
| Interface | [Native glass on supported iOS 26+ devices](https://docs.expo.dev/versions/latest/sdk/glass-effect/), [Expo Blur](https://docs.expo.dev/versions/latest/sdk/blur-view/) or a tinted solid surface on older iOS and Android. Check performance and accessibility settings. |
| Planner logic | Pure TypeScript for recurrences, free slots, progress and conflict detection. Reuse these rules in the optional desktop tools. |
| Persistence | [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/) with migrations, foreign keys and transactions. Use app-private storage. Track notification registrations separately from reminder rules. |
| Device services | Expo Notifications for local alerts, system file pickers for backup and transfer, optional haptics. Test native builds on both platforms. |

### Data model

- **Goals → milestones → tasks.** A task may also stand alone. A block optionally links to a task. Only completion counts toward progress. Store dated progress entries for numeric goals.
- **Schedule → occurrences → reminders.** Keep repeat rules, exceptions, completion state and scheduled notification IDs separate. Index by local day, due time and active status.
- **Water and preferences.** Store each amount and timestamp with its local day. Derive totals from entries. Persist quiet hours, preferred units, theme, reminder settings and first day of week.
- **History and transfers.** Use stable IDs, revision numbers, schema versions and imported proposal IDs. Calculate reviews from event history without a separate reporting service.

### Backup and recovery

Offer a versioned, passphrase-encrypted backup using a maintained cryptography library. Save it through a file picker. Validate and preview counts before restoring. Make a recovery copy, restore in one transaction and rebuild notifications. Test on a clean phone, including Android-to-iPhone transfer. Keep backup files separate from assistant exports.

Without a saved backup, losing the phone or clearing app data can lose the plan. Two phones have independent copies. Document and test device backup behavior, including [Android Auto Backup](https://developer.android.com/identity/data/autobackup). Exclude planner data from automatic cloud backups where supported and warn when users choose a cloud file provider.

## MCP for a personal assistant

**Assumption** · MCP means Model Context Protocol. Use one optional desktop companion called `dewstep-mcp` with several tools. The planner runs independently. A compatible desktop client launches the local process using [MCP over standard input and output](https://modelcontextprotocol.io/specification/latest/basic/transports). No hosted endpoint or always-on phone service is required.

### Example request

> Find two free 45-minute slots before Friday for my portfolio. Keep evenings free and show me the changes first.

1. On the phone, choose a date range and what to share. Default to busy intervals with titles hidden. Include selected tasks or goals only by choice. Leave water logs and private notes out by default.
2. Move the snapshot to the computer using a cable or local file transfer. Open it in the companion. Show its creation time, time zone and date range. Unknown time outside the export is never treated as free.
3. The assistant checks gaps and prepares a small changes file. Transfer that file back. Dewstep shows the proposed times, conflicts and affected reminders before approval.
4. Apply only approved, current changes in a transaction. Rebuild affected alerts. Reject invalid revisions or duplicates and show which items need a fresh export.

| Tool | Contract |
| --- | --- |
| `get_day` | Read a selected date's blocks, tasks and reminder times within the snapshot's scope. |
| `find_free_slots` | Return gaps for a duration, hours and date range, excluding busy periods and quiet hours. |
| `get_goal_progress` | Return shared milestones, completed units and remaining steps. |
| `propose_task` | Stage a task with an optional goal, due date and reminder. |
| `propose_block` | Stage a new or moved time block and report conflicts. |
| `export_proposals` | Save reviewed suggestions with a snapshot ID, item revisions and unique operation IDs. |

**Boundaries** · Allow only the chosen snapshot and output location. Validate inputs and file sizes. Treat titles and notes as data. Do not expose raw SQL, arbitrary paths, deletions or silent writes. A snapshot can get stale. This workflow requires a manual transfer each way.

**Privacy and cost** · MCP supplies the tool interface. An AI model is separate. A hosted assistant may receive tool results and charge fees. For fully offline use, choose a compatible local client and model on suitable hardware, or skip AI entirely. A future live connection could use explicit, temporary pairing while the phone app is open.

## Build order and budget

Start with real reminders and local persistence on both platforms. For one developer familiar with Expo, allow roughly **4–6 full-time weeks** for the first personal release and **2–4 more** for MCP and device testing. This estimate assumes access to a Mac and both phones. Revisit it after the first device test.

| Stage | Scope | Ready when |
| --- | --- | --- |
| **1 · Device proof** | Native builds, local storage, accessible glass fallback, one scheduled task. | In airplane mode, relaunch and read the task, then receive its alert with the screen locked. |
| **2 · Daily planner** | Today, Quick Add, recurring timetable, reminders, water logging, quiet hours. | Move one recurring block, snooze a task and hit the water target. No stale alerts or unwanted repeats remain. |
| **3 · Goals and recovery** | Milestones, linked tasks, weekly review, backup and restore. | Complete a scheduled step once, restore to a fresh install and verify totals and reminders. This is the first personal release. |
| **4 · MCP companion** | Scoped exports, local read tools, proposed changes and approval. | The portfolio example works offline with a local client. Stale and repeated changes cannot overwrite newer work. |
| **5 · Polish** | Accessibility, dark mode, large text, battery checks and longer device trials. | Run for a week on both platforms. Test denied permissions, reboots, changing time zones, overlapping blocks and a broken backup. |

**Later, if useful** · Add reusable week templates, a focus timer linked to a block, home-screen widgets and habit tracking. Start by reusing recurring tasks for habits. Keep sign-in, shared workspaces and automatic sync out of this project.

### What stays free

- **Core app.** Budget zero for hosting, database, sync and notification services. Use local builds on existing hardware. No paid AI integration is required.
- **Android.** Develop on Windows and install a signed APK for personal use. [Android's limited distribution option](https://developer.android.com/developer-verification) is free for eligible small-scale use. A [Google Play developer account](https://support.google.com/googleplay/android-developer/answer/6112435?hl=en) has a US$25 one-time registration fee.
- **iPhone.** Use [Expo Go](https://docs.expo.dev/faq/) for early checks within its native library limits. For local native testing, arrange access to a [Mac with Xcode](https://docs.expo.dev/guides/local-app-development/). A [free Apple Personal Team](https://developer.apple.com/help/account/basics/about-your-developer-account) requires rebuilding and reinstalling after seven days. Standard [App Store membership](https://developer.apple.com/programs/) is US$99 per year.

**Recommendation** · Keep personal Android installation free and test iPhone compatibility from the first milestone. If zero spend is absolute, plan for weekly iPhone reprovisioning with access to a Mac. Store publication is a separate decision.
