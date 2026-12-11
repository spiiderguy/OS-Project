#  OS Algorithm Simulator

Instructions on how to run the web page
---

## Project Structure

```
os-simulator/
├── index.html   ← Main application (all pages)
├── style.css    ← Light-theme styling
├── app.js       ← All algorithm logic + UI rendering
└── README.md    ← This file
```

---

## How to Run

> **No compilation or installation required.** This is a pure client-side web app.
If you received this project as a `.zip` archive, **extract all files into a single folder first** so that `index.html`, `style.css`, and `app.js` stay together in the same directory.

### Method 1 — Double-Click `index.html` (Easiest)

1. Open the `os-simulator` folder in **File Explorer** (Windows), **Finder** (macOS), or your file manager (Linux)
2. Double-click **`index.html`** — it will open in your default browser (Chrome, Edge, Safari, or Firefox)
   *(You can also drag and drop `index.html` into an open browser window, or right-click → **Open With** → select your browser.)*

### Method 2 — Open from Terminal / Command Prompt

Navigate into the folder containing `index.html` and run the command for your OS:

```bash

cd path/to/os-simulator

```

- **macOS:** `open index.html`
- **Windows:** `start index.html`
- **Linux:** `xdg-open index.html`

### Method 3 — Local Web Server (Optional)

If you prefer running over `http://localhost`:

```bash

cd path/to/os-simulator


python3 -m http.server 8000

```

Then visit `http://localhost:8000` in your browser.


---
