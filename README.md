# Attendance Tracker

A simple attendance tracker made for college students. Add your subjects, mark your days, and always know where you stand. It works on phones, tablets and on Windows and Mac computers, and it installs like a normal app.

**Open the app:** [https://attendancetrack-two.vercel.app/](https://attendancetrack-two.vercel.app/)

## What it does
- Add your subjects and set the minimum attendance you need for each one (for example 75%).
- Mark attendance for one day or many days at once as Present, Absent, Holiday, Sick leave or Leave.
- Mark a holiday for all subjects in one go.
- See your attendance on an arc graph, split into present, absent, leave, sick leave and holiday.
- See how many days in a row you must attend to reach your minimum, or how many days you can still miss.
- Get a warning when a subject drops below your minimum, or when you forget to mark your days.
- Look back at past semesters, with a calendar of every day you marked.
- The app shows today's date and changes its look with the season and with big festivals like Eid, Diwali and Christmas. You can preview or switch this off with the **Theme** button.

## How the percentage works
Attendance % = present ÷ (present + absent).

Holidays, leave and sick leave are kept separate and are not counted for or against you.

## Ending a semester
Tap **End semester** on the Subjects tab. The app takes you through four steps:

1. Pick the date your semester ends.
2. Add your exam date sheet (date and optional time for each subject).
3. Add your holidays. If your college has not announced them yet, enter approximate dates and tick **Approximate**. You can change them later.
4. Name your next semester, and choose whether to keep the same subjects.

After that:
- **Exam tracker:** you see how many days are left for each exam. Tick each exam when it is done.
- **Holidays:** once every exam is ticked, the holiday page opens. Edit the dates whenever your college announces the real ones, and tick **Confirmed by college**.
- **Next semester:** it starts by itself after the last holiday day, or earlier if you tap **Start next semester now**.

Your finished semester is saved under **Past semesters & calendar**.

## Alerts and reminders
Tap **Alerts & reminders** on the Subjects tab to:
- Set the default minimum attendance for new subjects.
- Turn on notifications. They work best when the app is installed, and Chrome decides when they appear, so they are not guaranteed every day.
- Add a repeating daily reminder to your calendar to mark your attendance. This is the most reliable reminder.

## Keeping your data safe
Your data is saved inside your browser. If you clear your browser data, it is erased, so I recommend turning on GitHub sync:

1. Go to GitHub > Settings > Developer settings > Personal access tokens > Tokens (classic) and create a new token.
2. Tick **only** the `gist` permission and set a long expiry.
3. In the app, tap **Backup & sync**, paste the token and tap **Connect GitHub**.

Your data is then saved to a private gist on your own GitHub account after every change. On a new phone, or after clearing your data, paste the same token again to get everything back.

You can also copy or download a backup file from **Backup & sync** and restore it later.

## Privacy and security
- The app counts anonymous visits and page views with Vercel Web Analytics. It never sees your subjects or attendance.
- There are no accounts and no passwords. Your attendance stays on your phone, or in your own GitHub gist if you turn on sync.
- The gist is a "secret" gist: it is not listed publicly, but anyone who has its link can read it, and it is not encrypted. Don't share its link.
- Your GitHub token is saved only on your phone. Use a token with the `gist` permission only. The app warns you if your token can do more than that.
- Only restore a backup that you made yourself. Never paste a backup from someone you don't know.

## Keyboard shortcuts (computer)
Press **?** anywhere in the app to see this list.

| Key | What it does |
| --- | --- |
| 1, 2, 3 | Go to Subjects, Mark dates or Graph |
| Arrow keys | Move around the calendar |
| Enter or Space | Select or unselect a date |
| Shift + click | Select a whole range of dates |
| P, A, H, S, L | Mark the selected dates Present, Absent, Holiday, Sick leave or Leave |
| C | Clear the selected dates |
| Page Up / Page Down | Previous or next month |
| Esc | Close a window, or clear your selection |

## Install it as an app
- **Android phone:** open the app in Chrome. Tap **Install app** on the Subjects tab, or open Chrome's menu (three dots) and choose **Install app** or **Add to Home screen**.
- **Windows or Mac with Chrome or Edge:** click **Install app** on the Subjects tab, or the install icon at the right end of the address bar.
- **Mac with Safari:** choose **File > Add to Dock**.

Once installed, it opens in its own window or full screen and works offline.
