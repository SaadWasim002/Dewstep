<p align="center">
  <img src="assets/icon.png" width="88" alt="Dewstep droplet and check mark">
</p>

<h1 align="center">Dewstep</h1>
<p align="center"><strong>A little closer, every day.</strong></p>
<p align="center">An offline personal planner for Android and iOS, built with React Native, Expo and TypeScript.</p>

<p align="center">
  <a href="#quick-start">Quick start</a> &nbsp;·&nbsp;
  <a href="#run-on-a-phone">Mobile builds</a> &nbsp;·&nbsp;
  <a href="#how-it-works">How it works</a> &nbsp;·&nbsp;
  <a href="docs/roadmap.md">Roadmap</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screens/today-dark.png">
    <img width="24%" src="docs/screens/today-light.png" alt="Today with the next task, checklist and water tracker">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screens/schedule-dark.png">
    <img width="24%" src="docs/screens/schedule-light.png" alt="Weekly schedule with time blocks and open slots">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screens/goals-dark.png">
    <img width="24%" src="docs/screens/goals-light.png" alt="Portfolio goal with two of four steps completed">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screens/review-dark.png">
    <img width="24%" src="docs/screens/review-light.png" alt="Seven-day chart of completed tasks and open work">
  </picture>
</p>

<p align="center"><sub>Today · Schedule · Goals · Review &nbsp; | &nbsp; Browser build with sample data in <a href="docs/screens/today-light.png">light</a> and <a href="docs/screens/today-dark.png">dark</a> mode</sub></p>

Dewstep turns a goal into time on your calendar. For example, add **Draft case study** to a portfolio goal, reserve 45 minutes on Tuesday, and set a reminder for ten minutes before you start. Checking it off updates both your goal and your weekly review.

The planner runs on your device without an account, backend, subscription or AI service.

## What you can do

| Screen | Try it |
| --- | --- |
| **Today** | See your next block, check off tasks and log water. Tap the water label to change the target, glass size and reminder hours. |
| **Schedule** | Pick a weekday, find an open slot and add a recurring routine. Move one occurrence or change the series going forward. |
| **Goals** | Break a goal into steps and track completed work. Removing a goal keeps its tasks. |
| **Review** | Look back over seven days, see how many tasks you finished each day and reschedule unfinished work. |

## Quick start

Use **Node.js 24 LTS** and npm. To try the app in a browser, run the following commands.

```sh
git clone https://github.com/SaadWasim002/Dewstep.git
cd Dewstep
npm ci
npm run web
```

For a **standalone offline copy**, run `npm run build:web` and open `dist/Dewstep.html` in your browser. Once built, the file works without a development server. It starts with an empty planner.

## Run on a phone

| Target | Command | Requirements |
| --- | --- | --- |
| Android development | `npm run android` | Android SDK, compatible JDK and an emulator or phone |
| Android personal test APK | `npm run build:apk` | Android SDK and JDK. Produces `builds/Dewstep-arm64.apk` for ARM64 phones |
| iOS development | `npm run ios` | macOS and Xcode. A physical iPhone also needs signing |
| Existing development client | `npm start` | A compatible Expo client with the project's native modules |

The ARM64 test APK includes its JavaScript bundle and uses a debug signing key. Use your own release credentials for distribution. The iOS JavaScript bundle has been exported. Native iOS installation and locked-screen notification delivery on both platforms still need device testing.

## How it works

- **Local data.** Mobile uses [SQLite](src/services/storage.ts) to save a versioned snapshot. The browser uses [local storage](src/services/storage.web.ts). Each installation, browser profile and file location can hold a separate plan.
- **Scheduling.** The [scheduler](src/domain/planner.ts) checks overlapping time blocks, finds gaps and tracks exceptions by their original date. A task without a start time leaves your timetable open. Split overnight work into two blocks.
- **Reminders.** The [notification service](src/services/notifications.ts) asks for permission when you enable alerts. It queues up to 48 notification times and refreshes on changes or when the app reopens. Water reminders pause when you reach your daily target. Browser builds save reminder preferences only.
- **Interface.** The [design system](src/ui/design.tsx) follows your device theme, with native glass on supported iPhones and blur or solid surfaces elsewhere.

> [!IMPORTANT]
> This early version has no automatic sync or backup export. Clearing app data, deleting the app or losing your device can erase your plan. Keep a separate copy of important dates.

## Development and testing

| Command | What it checks or produces |
| --- | --- |
| `npm run typecheck` | Strict TypeScript checks |
| `npm test` | Recurrence, conflicts, daylight saving, reminder changes, hydration and SQLite persistence |
| `npm run build` | Android and iOS JavaScript bundles plus the standalone browser app |
| `npm run test:offline` | The built app in Chromium with the network disabled, including saves, reloads and series edits |

Run `npx playwright-core install chromium` once if Chromium is missing. Run `npm run build:web` before the offline test. Regenerate the screenshots with `node scripts/screenshots.mjs` using the bundled sample data in a fresh browser session.

<details>
<summary>Physical device checklist</summary>

1. Schedule a task five minutes ahead, allow notifications, enable airplane mode and lock the screen. Record when the alert arrives.
2. Reopen offline and verify the saved task. Move one occurrence of a recurring block and check that the old alert is gone while next week's time stays unchanged.
3. Test denied permissions, a device restart, a time zone change, reaching the water target, undoing a glass and reopening after midnight.

</details>

## Roadmap

The next milestones include encrypted backups, snooze actions and an optional **Model Context Protocol (MCP)** desktop companion. The proposed companion would read a snapshot you choose to share and return scheduling suggestions for approval on your phone.

[Read the full roadmap](docs/roadmap.md) · [View the illustrated plan](Dewstep-Plan.pdf) · [Explore the source](src)
