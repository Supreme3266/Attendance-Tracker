# Attendance Tracker

A simple, offline-friendly attendance tracker that runs in any browser (built for Android Chrome).

## Features
- Add subjects with a custom name and minimum attendance %
- Select multiple dates at once and mark them Present, Absent, Holiday, Sick leave or Leave
- Apply a status to all subjects at once (handy for holidays)
- Arc graph showing the split between present, leave, sick leave, absent and holiday
- Shows how many days in a row you must attend to reach your minimum (or how many you can still miss)
- Data stays in your browser (localStorage). No account, no server.

## How the percentage works
- Holidays are not counted.
- Leave counts as absent.
- Sick leave counts as absent by default; untick the option on the Subjects tab to leave it out.

## Run it
Open `index.html` in a browser. No build step, no dependencies.

## Host it free on GitHub Pages
1. Upload `index.html` and `README.md` to a new repository.
2. Go to **Settings > Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, pick `main` and `/ (root)`, then Save.
4. After a minute your app is live at `https://<your-username>.github.io/<repo-name>/`.

On Android, open that link in Chrome and choose **Add to Home screen**.
