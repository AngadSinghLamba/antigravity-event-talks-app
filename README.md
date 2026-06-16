# BigQuery Release Notes Tracker & Broadcaster

A Python Flask-based web application with a modern, dynamic frontend built using vanilla HTML, CSS, and JavaScript. The app retrieves the Google Cloud BigQuery Release Notes feed, breaks them down into individual updates (Features, Issues, Changes, Announcements, Breaking), and provides a workspace for drafting and posting updates to X (formerly Twitter).

## Features
- **Live Feed Fetching & Parsing:** Fetches and parses the official XML feed (`https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`) in real-time, decomposing day-by-day entries into individual category cards.
- **Smart In-Memory Caching:** Implements caching (5 minutes) to avoid rate limits and reduce page load latency, with standard fallback-to-cache mechanisms during network interruptions.
- **Visual Category Identifiers:** Maps release note classifications (Features, Issues, Changes, Announcements, Breaking) to distinct brand colors and interactive pills.
- **Dynamic Search & Filtering:** Instantly filters feed entries using free-text searches or category pills.
- **Tweet Broadcast Workspace:** Offers a sticky side panel (drawer on mobile) where developers can select any specific update to pre-fill customized tweet formats.
- **Tweet Presets:** Includes 3 templates (Dynamic, Concise, Professional) along with quick-inserts for hashtags (`#BigQuery`, `#GoogleCloud`, `#GCP`) and release-related emojis.
- **X Character Count Visualizer:** Circular progress indicator with amber warning limits (240 chars) and red lock boundaries (280+ chars) matching X/Twitter restrictions.
- **Dark/Light Themes:** Fully integrated CSS theme engine synced to local browser memory.
- **Aesthetic Developer Console:** Built using a glassy modern design framework with smooth hover states, timeline borders, and elegant animation cues.

## Directory Structure
```
├── app.py                  # Python Flask server & XML parser
├── templates/
│   └── index.html          # Main HTML template
├── static/
│   ├── css/
│   │   └── style.css       # Core styling & theme tokens
│   └── js/
│       └── app.js          # App state management & X integration
└── requirements.txt        # Package dependencies
```

## Getting Started

### 1. Install Dependencies
Make sure you have python 3.14 or later installed.
Create a virtual environment and install dependencies:
```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### 2. Run the Application
Start the development server:
```bash
python3 app.py
```
By default, the server runs on `http://127.0.0.1:5000`.

### 3. Open in Browser
Visit `http://127.0.0.1:5000/` in your web browser.
