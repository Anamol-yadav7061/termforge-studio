<div align="center">
  <img src="./docs/hero-banner.svg" alt="TermForge Studio Banner" width="100%" />
</div>

<br />

<div align="center">
  <strong>Language / भाषा चुनें:</strong>&nbsp;
  <strong>English</strong> &nbsp;·&nbsp; <a href="./README.hi.md">हिन्दी (Hindi)</a>
</div>

<br />

<div align="center">
  <strong>TermForge Studio</strong> — A modern bilingual (English &amp; Hindi) <strong>cross-platform terminal &amp; picture customization studio</strong> built by <strong>Anmol Kumar Yadav</strong>.<br />
  Upload any PNG/JPG photo or draw directly on the built-in canvas, convert it into <code>#</code> or <strong>24-bit TrueColor ANSI ASCII art</strong>, and download ready-to-run <strong><code>.sh</code></strong> or <strong><code>.py</code></strong> scripts directly for Termux, Linux, Kali Linux, Windows, and macOS.
</div>

<br />

<div align="center">
  <a href="https://anamol-yadav7061.github.io/termforge-studio/">
    <img src="https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-10b981?style=flat-square&logo=githubpages&logoColor=white" alt="Live Demo" />
  </a>
  <a href="https://github.com/Anamol-yadav7061">
    <img src="https://img.shields.io/badge/GitHub-Anamol--yadav7061-0e1117?style=flat-square&logo=github&logoColor=white" alt="GitHub" />
  </a>
  <img src="https://img.shields.io/badge/OS-Termux%20%7C%20Linux%20%7C%20Kali%20%7C%20Windows%20%7C%20macOS-374151?style=flat-square" alt="Supported OS" />
  <img src="https://img.shields.io/badge/Exports-.sh%20%7C%20.py%20%7C%20.cpp%20%7C%20.ps1%20%7C%20.zip-4b5563?style=flat-square" alt="Export Formats" />
  <img src="https://img.shields.io/badge/Languages-English%20%7C%20%E0%A4%B9%E0%A4%BF%E0%A4%A8%E0%A5%8D%E0%A4%A6%E0%A5%80-6b7280?style=flat-square" alt="Languages" />
</div>

---

## Animated Walkthrough (How It Works)

This 20-second looping animation walks through every step — choosing your language and theme mode, uploading a photo or drawing on the canvas, converting it into TrueColor or `#` ASCII art, picking from 18 themes across 5 OS platforms, and running your direct `.sh` or `.py` download:

<div align="center">
  <img src="./docs/workflow-demo.svg" alt="TermForge Studio Animated Workflow Demo" width="100%" />
</div>

---

## Key Features

| Feature | Description |
| :--- | :--- |
| **Bilingual Interface (`EN` / `हिन्दी`)** | Switch seamlessly between **English** and **pure Hindi (Devanagari)** anywhere on the site and in the GitHub README (`README.md` ↔ `README.hi.md`). |
| **Neutral Dark & Light Mode** | Calm, steady Dark Charcoal Gray and opposite Light Mode toggle across the entire site. Hacker/Developer/Normal styles are included inside exported terminal files. |
| **Always-Open Picture & Drawing Studio** | Upload PNG/JPG/WebP images **or draw directly on the interactive HTML5 canvas**. |
| **Complete Drawing & Editing Tools** | Brush, Eraser, Line, Rectangle/Box, Circle, Text Stamp, Symbol Stamps (`★`, `◆`, `⚡`, `♥`, `>_`, `#`, `@`, `✦`, `♛`), Undo/Redo, Flip, and Rotate 90°. |
| **Real-Time Image Filters** | Brightness, Contrast, Invert, Grayscale, and direct **Save PNG** export. |
| **TrueColor ANSI & `#` ASCII Art** | `#` Hash, `█▓▒░` Block, `@%#*` Detailed, `01` Binary, plus **24-bit TrueColor RGB ANSI** rendering in preview and exports. |
| **18 Themes + 3D/1D Animations** | AMOLED, Cyber, Developer, and Minimal themes with 3D Isometric Bevel, Wireframe Cube, Matrix Rain, and 1D Plasma Wave. |
| **Direct `.sh` & `.py` Downloads** | One-click direct **`.sh`** and **`.py`** downloads without unzipping — plus `.cpp`, `.ps1`, and an optional **`.zip`** bundle containing `termforge.sh` & `termforge.py`. |
| **Device Info & Battery Gauge** | Battery percentage bar, OS, Kernel, RAM, Storage, CPU, and custom key-value fields across Termux, Linux, Kali, Windows, and macOS. |
| **100% Local & Private** | All image conversion, canvas drawing, and script generation run locally in your browser. Zero server uploads. |
| **Read-Only Owner Profile** | Visitors customize only their own terminal export; Anmol's bio, skills, and links stay protected. |

---

## How Bilingual `README.md` Works on GitHub

GitHub renders **`README.md`** automatically on your repository homepage (in English here), and users who prefer Hindi simply click **`हिन्दी (Hindi)`** at the top to open **`README.hi.md`**.

- **`README.md`** → English homepage with animated banner & 5-step demo.
- **`README.hi.md`** → Complete pure-Hindi edition with the exact same animated demo & commands.
- **`docs/hero-banner.svg`** → Animated AMOLED hero banner rendered natively by GitHub.
- **`docs/workflow-demo.svg`** → Looping 20-second 5-scene walkthrough video/GIF-style SVG.

---

## How to Run Downloaded Files

### 1. Direct Bash Script (`.sh`) — Termux / Linux / Kali / macOS
```bash
chmod +x universal-terminal.sh
bash universal-terminal.sh
```
To run automatically every time your terminal opens:
```bash
echo "bash ~/universal-terminal.sh" >> ~/.bashrc
```

### 2. Direct Python 3 Script (`.py`) — Cross-Platform (Zero Dependencies)
```bash
python3 universal-terminal.py
```

### 3. Standalone C++17 Renderer (`.cpp`)
```bash
# Linux / Kali / macOS
g++ -O3 -std=c++17 universal-terminal.cpp -o termforge && ./termforge

# Termux (Android)
clang++ -O3 -std=c++17 universal-terminal.cpp -o termforge && ./termforge
```

### 4. Windows PowerShell (`.ps1`)
```powershell
powershell -ExecutionPolicy Bypass -File .\universal-terminal.ps1
```

### 5. Optional `.zip` Bundle
The `.zip` archive includes `termforge.sh`, `termforge.py`, `install.sh`, `install.ps1`, `src/fx.cpp`, animated SVG assets, and a full `README.md`.

---

## Run This Website Locally

```bash
# 1. Clone the repository
git clone https://github.com/Anamol-yadav7061/termforge-studio.git
cd termforge-studio

# 2. Install dependencies
npm install

# 3. Start development server
npm run dev

# 4. Build for production
npm run build
```

---

## About the Author & Links — Anmol Kumar Yadav

I build websites and mobile apps by day, and break them legally to find bugs and make them safer.

- **GitHub:** [github.com/Anamol-yadav7061](https://github.com/Anamol-yadav7061)
- **Email:** [anamolsir7061@gmail.com](mailto:anamolsir7061@gmail.com)
- **Telegram:** [t.me/AnamolKumarsir](https://t.me/AnamolKumarsir)
- **Instagram:** [instagram.com/anamol_7061](https://www.instagram.com/anamol_7061)
- **Discord:** [discord.gg/anamol_706153](https://discord.gg/anamol_706153)
- **YouTube:** [youtube.com/@anamolkumar-e1k](https://youtube.com/@anamolkumar-e1k)
- **X (Twitter):** [x.com/AnamolkumarXA](https://x.com/AnamolkumarXA)
- **Reddit:** [reddit.com/user/Devloper7061](https://reddit.com/user/Devloper7061)
- **Buy Me a Coffee:** [buymeacoffee.com/anamolsir7061](https://buymeacoffee.com/anamolsir7061)

---

<div align="center">
  <sub>TermForge Studio · Built by Anmol Kumar Yadav</sub>
</div>
