# Attendance Tracker

A simple, offline-friendly attendance tracker that runs in any browser (built for Android Chrome).

## Features
- Add subjects with a custom name and minimum attendance %
- Select multiple dates at once and mark them Present, Absent, Holiday, Sick leave or Leave
- Apply a status to all subjects at once (handy for holidays)
- Arc graph showing the split between present, leave, sick leave, absent and holiday
- Shows how many days in a row you must attend to reach your minimum (or how many you can still miss)
- Data is stored in your browser and can be synced to a private GitHub gist. No server of your own needed.

## How the percentage works
Attendance % = present / (present + absent). Holidays, leave and sick leave are separate categories and are not counted.

## Keeping your data safe
Data is saved in your browser, so clearing site data would erase it. To protect it:
1. **GitHub sync (automatic):** in the app, tap *Backup & sync* and paste a GitHub token. Create one at GitHub > Settings > Developer settings > Personal access tokens > Tokens (classic), tick **only** `gist`, and set a long expiry. The app keeps your data in a private gist and saves to it after every change. On a new phone or after clearing data, paste the token again to get everything back.
2. **Manual backup:** *Backup & sync* also lets you download or copy a backup file and restore it later.

## Install it as an app (Android)
Open your hosted link in Chrome. Tap the **Install app** button on the Subjects tab, or Chrome's menu (three dots) > **Install app** / **Add to Home screen**. It then opens full-screen from your home screen and works offline. It needs these files in the same folder: `index.html`, `manifest.webmanifest`, `sw.js`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`.

## Run it
Open `index.html` in a browser. No build step, no dependencies.

## Host it free on Vercel or GitHub Pages
On Vercel: import the repo, leave the settings as they are, and deploy. Later pushes redeploy automatically.

### GitHub Pages option
1. Upload `index.html` and `README.md` to a new repository.
2. Go to **Settings > Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, pick `main` and `/ (root)`, then Save.
4. After a minute your app is live at `https://<your-username>.github.io/<repo-name>/`.

On Android, open that link in Chrome and choose **Add to Home screen**.
