# Implementation Plan & Project Architecture

This document outlines the project structure, design decisions, and locations of the generated source files for the **BigQuery Release Notes Tracker & Tweet Broadcaster** web application.

---

## 📂 File Locations on Your System

All files have been generated directly inside your workspace directory:
`file:///Users/V9102233-Angad/Documents/Claude/build%20landing%20page%20without%20skills/agy-cli-projects/bq-release-notes`

Here are the direct clickable links to the files:

| File Name | Description | Link |
|:---|:---|:---|
| **`app.py`** | Flask backend server, XML feed fetching, caching, and item parsing. | [app.py](file:///Users/V9102233-Angad/Documents/Claude/build%20landing%20page%20without%20skills/agy-cli-projects/bq-release-notes/app.py) |
| **`index.html`** | Main HTML template with dashboard grid layout & tweet composer. | [templates/index.html](file:///Users/V9102233-Angad/Documents/Claude/build%20landing%20page%20without%20skills/agy-cli-projects/bq-release-notes/templates/index.html) |
| **`style.css`** | Premium CSS styling, light/dark themes, and responsive design layouts. | [static/css/style.css](file:///Users/V9102233-Angad/Documents/Claude/build%20landing%20page%20without%20skills/agy-cli-projects/bq-release-notes/static/css/style.css) |
| **`app.js`** | Frontend application logic, filters, state, dynamic tweet drafting. | [static/js/app.js](file:///Users/V9102233-Angad/Documents/Claude/build%20landing%20page%20without%20skills/agy-cli-projects/bq-release-notes/static/js/app.js) |
| **`requirements.txt`**| Python package dependencies required for runtime. | [requirements.txt](file:///Users/V9102233-Angad/Documents/Claude/build%20landing%20page%20without%20skills/agy-cli-projects/bq-release-notes/requirements.txt) |
| **`README.md`** | Comprehensive developer guide on setting up and running the app. | [README.md](file:///Users/V9102233-Angad/Documents/Claude/build%20landing%20page%20without%20skills/agy-cli-projects/bq-release-notes/README.md) |
| **`task.md`** | The roadmap tasks list and completion details tracker. | [task.md](file:///Users/V9102233-Angad/Documents/Claude/build%20landing%20page%20without%20skills/agy-cli-projects/bq-release-notes/task.md) |

---

## 🛠️ Architecture & Data Flow

```mermaid
graph TD
    A[Google Cloud Feed URL] -->|Fetch Atom XML| B(Flask App Server)
    B -->|Split entries by h3 headers| C[JSON API: /api/releases]
    C -->|Fetch & Cache| D[Frontend App JavaScript]
    D -->|Render UI| E[Interactive Feed UI]
    E -->|Select Update| F[Tweet Composer Panel]
    F -->|Template Injection| G[Draft Tweet Textarea]
    G -->|Post on X| H[Twitter Intent Popup Window]
```

### 1. Feed Fetching & Parsing (`app.py`)
- **Feed URL:** `https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`
- **Methodology:** We fetch the Atom XML using `requests`. Since Google groups all updates for a day inside a single `<entry>`, we load the CDATA HTML content of the entry into `BeautifulSoup` and split it on `<h3>` tags to extract individual updates.
- **Caching:** We store the results in an in-memory dictionary. If a request is received within 5 minutes, we return the cache. If it fails due to network problems, the cache is returned as a fallback with a warning flag.

### 2. Styling System (`style.css`)
- Uses **CSS Variables** defining theme values (`--bg-color`, `--surface-color`, `--primary-color`).
- Light/Dark mode changes are synced with browser memory (`localStorage`) and toggled via the standard `data-theme` attribute on the `<html>` root element.
- Employs Category badges mapping:
  - `Feature` -> Green (`#34A853`)
  - `Breaking` -> Red (`#EA4335`)
  - `Issue` -> Yellow/Amber (`#FBBC05`)
  - `Change` -> Blue (`#4285F4`)
  - `Announcement` -> Purple (`#9333EA`)

### 3. Tweet Composer Logic (`app.js`)
- Selecting any card marks it as active and loads the content into the side panel.
- Auto-generates a tweet using 3 templates:
  - **Dynamic (Rocket emoji):** `🚀 BigQuery Update (Date): Snippet. Check it out: Link #BigQuery #GCP`
  - **Professional (Megaphone emoji):** `📢 [Category] Release for Google Cloud BigQuery (Date): "Snippet" Read here: Link #BigQuery #GoogleCloud #GCP`
  - **Concise (Lightning emoji):** `⚡ BigQuery Category (Date): Snippet Link #BigQuery`
- Dynamically counts characters. It draws an SVG circle indicator which shifts colors (Blue -> Amber -> Red) as you approach the 280-character limit.
- **Copy:** Copies plain text to clipboard.
- **Post:** Opens X Web Intent `https://twitter.com/intent/tweet?text=ENCODED_TEXT` in a small popup window.

---

## 🚀 Execution & Setup Guide

### Running it locally:
1. Open your terminal in the workspace directory.
2. Activate your virtual environment and start Flask:
   ```bash
   source venv/bin/activate
   python3 app.py
   ```
3. Open `http://127.0.0.1:5000` in your browser.
