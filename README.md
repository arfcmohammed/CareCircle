# CareCircle — Medicine Reminder for Parents

A beginner-friendly health web app built to solve a real family challenge: **elderly parents forget doses, and children living away can’t check in easily**.

Works **100% as a static HTML/CSS/JS app** (via `localStorage` for GitHub Pages or opening `index.html` directly) **and** also includes an optional **Python + SQLite backend** (`server.py`) for local multi-device persistence.

## Features

### 👵 Parent View (Elderly-Friendly Mode)
- **Large, high-contrast cards** with an optional **Aa+ Large Text** toggle.
- **Needs Attention Now** section highlighting due or overdue medicines first, plus a full daily schedule grouped by **Morning, Afternoon, Evening, and Night**.
- **One-tap "I Took This"** logging with **Undo** and **Skip** support.
- **Voice Readout & Gentle Chime** using built-in Web Audio & Speech Synthesis (`🔊 Listen` / `🔊 Read Today's Schedule`).
- **One-tap Check-In Buttons**: `"I'm Okay ❤️"` and `"Request Medicine Refill 📦"` so parents can reassure or alert their family effortlessly.
- **Family Note Banner**: Warm encouragement notes or reminders sent by the child appear prominently at the top.

### 📱 Child Check-In Dashboard (Remote Caregiver Mode)
- **At-a-glance status**: Today's doses taken/due/missed, 7-day adherence %, and last parent activity timestamp.
- **Care Alerts**: Automatic overdue-dose detection (configurable grace window) and low-stock refill warnings, with `"Remind"` or `"Mark Taken"` on parent's behalf.
- **7-Day Adherence Chart**: Visual daily completion bars for the past week.
- **Medication Manager**: Add, edit, pause/resume, or delete medications, multiple daily times, meal timing, and pill inventory.
- **Time-of-Day Preview**: Built-in clock selector (`Live Time`, `Morning`, `Afternoon`, `Evening`) + `Reset Demo Data` button so you can test every state anytime.

## Live Demo Without a Server (GitHub Pages / Direct HTML)
1. Upload the repository files (`index.html`, `styles.css`, `app.js`, etc.) to GitHub.
2. In your GitHub repo go to **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**, choose **`main`** and **`/ (root)`**, then click **Save**.
4. Your live demo link will be ready at `https://<your-username>.github.io/<repo-name>/`.

You can also double-click `index.html` directly in your browser without running any server.

## Optional: Run with Python + SQLite Locally

```powershell
cd C:\Users\acyff\.gemini\antigravity\scratch\medicine-reminder-parents
python server.py
```

Then open **http://127.0.0.1:8080**.

## Running Tests

```powershell
python -m unittest discover -s tests -v
```
