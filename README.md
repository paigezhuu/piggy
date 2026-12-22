# Top Planner

A lightweight macOS menu bar popover app (built with Electron + plain HTML/CSS/JS) to manage your day right from the top of your screen.

## Quick Start

1. **Double-click** `Launch Planner.command` in this folder, **or** run in Terminal:
   ```bash
   npm start
   ```
2. Look for the **calendar checkmark icon** in the top-right macOS menu bar.
3. Click the icon — or press **`⌘⇧P`** from any app — to toggle the planner popup.

## What's Included

- **Tasks & To-Dos**: Quick-add tasks with priorities (`High`, `Medium`, `Low`), due dates, reminder times, notes, and project filters (`Today`, `Upcoming`, `All`, `Done`).
- **Daily Schedule / Time Blocking + Google Calendar Two-Way Sync**: Visual 6 AM – 11 PM timeline with a live current-time line, one-click scheduling from your open tasks, and full two-way Google Calendar sync (view all-day & timed events, join Meet links, create/edit/delete events directly in Google Calendar, and get 5-minute meeting reminders).
- **Focus Timer (Pomodoro) & Reminders**: Circular progress ring, customizable Focus / Short Break / Long Break durations, live countdown right in your macOS menu bar, task linking, gentle chimes, and native macOS notifications for timers, task reminders, and time blocks.
- **Quick Notes & Scratchpad**: Instant auto-saving scratchpad at the top plus searchable, pinnable notes tagged by project.
- **Spotify Now Playing & Quick Controls**: Lightweight native macOS Spotify mini-bar showing your current song, artist, album art, and live progress with `⏮`, `▶/⏸`, `⏭` right at the bottom of the popup — click to expand for scrubbing, Shuffle, Repeat, and Volume controls.
- **Projects & Settings**: Customize projects (name, emoji, color), Dark/Light/System theme, accent colors, global shortcut, Launch at Login, and JSON backup export/import.

## Connecting Google Calendar (Two-Way Sync)

1. Go to [Google Cloud Console](https://console.cloud.google.com/), create or select a project, and enable the **Google Calendar API**.
2. Open **Google Auth Platform → Audience**, choose **External**, and add your Google email under **Test users**.
3. Open **Google Auth Platform → Clients → Create Client**, pick **Desktop app**, and click **Download JSON**.
4. In Top Planner, open **Settings (⚙) → Google Calendar**, click **Import client_secret.json**, then click **Sign in with Google**.

Your OAuth tokens are encrypted locally via macOS Keychain (`safeStorage`) and stored outside exported planner backups.

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `⌘⇧P` | Toggle planner popup from anywhere (customizable in Settings) |
| `⌘1`–`⌘4` | Switch between Tasks, Schedule, Focus, and Notes |
| `⌘,` | Open Projects & Settings |
| `Esc` | Close modal or hide popup (when unpinned) |

## Easy Customization

Because there is no build step, you can edit the UI directly and restart the app:
- **Colors, fonts & spacing**: Edit CSS variables at the top of `src/renderer/styles.css`
- **Layout & tabs**: Edit `src/renderer/index.html`
- **Views & behavior**: Edit `src/renderer/app.js` and `src/renderer/views/*.js`
- **Window size & tray behavior**: Edit `src/main/main.js`

For live DevTools while customizing, run:
```bash
npm run dev
```
