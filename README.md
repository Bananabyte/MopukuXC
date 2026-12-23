<div align="center">
  <img src="docs/logo-horizontal.svg" alt="MopukuXC" width="650" height="*" />

<p align="center">
  <img src="https://img.shields.io/badge/version-v1.0.1-f59e0b?style=flat-square" alt="Version v1.0.1">
  <img src="https://img.shields.io/badge/Platform-Linux-FCC624?style=flat-square&logo=linux&logoColor=black" alt="Linux">
  <img src="https://img.shields.io/badge/i18n-EN%20%7C%20PT--BR-3b82f6?style=flat-square" alt="i18n">
  <img src="https://img.shields.io/badge/License-Apache_2.0-D22128?style=flat-square" alt="License Apache 2.0">
</p>


  
  <p><strong>Batch image processor for Ubuntu and Debian</strong> with a compact dark interface inspired by NotepadLX, smart framing/crop, transparency, and direct export to local folders, ZIP, FTP/FTPS/SFTP, and Google Drive.</p>
  <p>
    <sub>
      <strong>[English]</strong> · <a href="docs/pt/README.md">[Português (PT-BR)]</a> · 
      <a href="docs/en/USERSMANUAL.md">[User Manual (EN)]</a> · <a href="docs/pt/MANUAL_DO_USUARIO.md">[Manual do Usuário (PT-BR)]</a>
    </sub>  
  </p>
</div>

<p align="center">
  <img src="docs/screenshot01.png" alt="NotepadLX screenshot" width="900">
</p>

<p><br></p>
<h1>Why Mopuku?</h1>
<p>
<b>Mopuku</b> is a word of Indigenous origin (from the Tupi / Nheengatu language family) formed by the causative prefix mo- ("to make", "to render") and the root puku ("long", "extended").<br>
In practice, the term takes on two main meanings depending on the linguistic context:<br>
<ul>
  <li><b>Old Tupi / Conceptual construction:</b> It means "to lengthen", "to extend", or "to make long" (to give something extension).</li>
  <li><b>Nheengatu (Amazonian General Language):</b> In historical records of Indigenous vocabulary, the verb mopuku is also translated as "to take time" or "to prolong" in time.</li>
</ul>
</p>



<p><br></p>

<h1>Features</h1>

- **Drag-and-drop batch queue** — live Canvas preview with **Before / After** comparison slider and estimated output size.
- **Aspect ratios and exact dimensions**:
  - `Original`, `1:1`
  - **Landscape**: `16:9`, `4:3`, `5:4`, `1.9:1`
  - **Portrait**: `9:16`, `3:4`, `4:5`
  - **Custom**: custom aspect ratio (`:`) **or** exact size in **Pixels (`px`)** (`×`, integers `1–8192`), with a quick **Landscape ↔ Portrait** swap button.
- **Framing and background modes**:
  - Automatic crop with focal point (3×3 grid)
  - Adaptive mirrored border
  - Adjustable ambient blur
  - AI gradient (optional focal-point & palette analysis powered by `gemini-helium`)
  - Solid color
- **Supported formats** (import and export): `WebP`, `JPEG`, `PNG`, `GIF`, `AVIF`, `HEIC`, `JXL`, and `SVG`.
  - **Transparency & Chroma Key** for `PNG`, `GIF`, and `SVG` (background color removal with adjustable tolerance).
  - *Note on SVG:* exported `.svg` files embed the processed lossless RGBA PNG inside an exact `<svg viewBox="0 0 W H">` wrapper (no vector path tracing).
  - *Note on JXL:* requires `libjxl-tools` on the system (supported locally via the generated script in the **Linux CLI** tab).
- **Export destinations**:
  - Direct local folder (File System Access API on Chrome/Chromium) or **ZIP** archive
  - Remote **SFTP / FTP / FTPS** server (blocks private/loopback/local addresses)
  - **Google Drive** (pick or create folders and upload directly)
- **Local history (IndexedDB)** — thumbnails, dimensions, format/destination filters, and total space saved in the browser.
- **Linux CLI script generator** — generates a ready-to-run Bash (`imagemagick`) script and `.desktop` launcher for Ubuntu/Debian using your current settings.
- **Multi-language UI (7 languages)** — globe selector in the top-right corner: **Português (PT)**, **English (EN)**, **Deutsch (DE)**, **Español (ES)**, **Français (FR)**, **Italiano (IT)**, and **Русский (RU)**.

<p><br></p>

<h1>Documentation</h1>

| Language | README | User Manual |
| --- | --- | --- |
| English | [README.md](README.md) | [docs/en/USERSMANUAL.md](docs/en/USERSMANUAL.md) |
| Português (BR) | [docs/pt/README.md](docs/pt/README.md) | [docs/pt/MANUAL_DO_USUARIO.md](docs/pt/MANUAL_DO_USUARIO.md) |

Brand assets and logos are stored in [`docs/`](docs/) (starting with `docs/mopukuxc.svg`).

<p><br></p>

<h1>Installation on Ubuntu / Debian (`.deb`)</h1>

1. Download `mopukuxc_<version>_amd64.deb` from the repository **Releases** page.
2. Install it with:

```bash
sudo apt update
sudo apt install ./mopukuxc_*_amd64.deb
```

3. Launch **MopukuXC** from your applications menu or from a terminal:

```bash
mopukuxc
```

<h2>Recommended dependencies</h2>

```bash
sudo apt install -y imagemagick curl nodejs libheif-examples libjxl-tools chromium
```

> The `/usr/bin/mopukuxc` launcher locates `node` in `PATH`, `/usr/local/bin/node`, or `nvm` and opens an isolated browser profile (`~/.config/mopukuxc/browser-profile`), keeping the local server running while the window is open. Startup logs are written to `/tmp/mopukuxc.log`.

<h2>Building a new `.deb` Release via GitHub Actions</h2>

1. Open the **Actions** tab and select **Build Ubuntu/Debian .deb**.
2. Click **Run workflow**.
3. Enter a version (e.g., `1.0.1`) and keep `publish_release` checked.
4. When finished, the `.deb` package will be attached to the new **Release** (`v1.0.1`) and uploaded as an *Artifact*.

To upgrade an existing installation:

```bash
sudo apt install --reinstall ./mopukuxc_1.0.1_amd64.deb
```

<p><br></p>

<h1>Optional AI Configuration (local / `.deb`)</h1>

All core features work with zero API keys. To enable optional AI focal-point and gradient-palette analysis, create `~/.config/mopukuxc/.env`:

```env
GEMINI_API_KEY="your_key_here"
```

<p><br></p>

<h1>Local Development</h1>

```bash
# 1. Install dependencies
npm install

# 2. (Optional) Copy environment variables template
cp .env.example .env

# 3. Start development server (Express + Vite at http://localhost:3000)
npm run dev
```

<h2>Available scripts</h2>

| Command | Description |
| --- | --- |
| `npm run dev` | Starts Express with Vite middleware in development mode |
| `npm run build` | Builds the frontend bundle with Vite into `dist/` |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`) |

<p><br></p>

<h1>Project Structure</h1>

```text
├── .github/workflows/build-deb.yml   # GitHub Actions .deb build & Release pipeline
├── docs/
│   ├── mopukuxc.svg                  # Shared app logo / icon for docs
│   ├── en/
│   │   └── USERSMANUAL.md            # Full user manual (English)
│   └── pt/
│       ├── README.md                 # README (Portuguese)
│       └── MANUAL_DO_USUARIO.md      # Full user manual (Portuguese)
├── packaging/mopukuxc.svg            # Icon packaged into the .deb (.desktop/hicolor)
├── server.ts                         # Express backend (ImageMagick, FTP/SFTP, AI analysis)
├── src/
│   ├── App.tsx                       # Main shell, menu bar, toolbar, filmstrip & status bar
│   ├── types.ts                      # Shared TypeScript types
│   ├── components/
│   │   ├── InspectorSidebar.tsx      # Batch processing controls panel
│   │   ├── RemoteDrawer.tsx          # Quick drawer for local folder, FTP/SFTP & Drive
│   │   ├── PreviewCanvas.tsx         # Live preview and before/after comparator
│   │   ├── HistoryView.tsx           # Local IndexedDB history with filters
│   │   ├── DestinationsView.tsx      # Full export destinations setup
│   │   ├── LinuxCliView.tsx          # Bash & .desktop script generator
│   │   └── MopukuLogo.tsx            # Inline SVG logo component
│   └── lib/
│       ├── i18n.ts                   # Dictionaries for PT, EN, DE, ES, FR, IT & RU
│       ├── imageProcessor.ts         # Canvas engine, chroma key, SVG wrapper & conversions
│       ├── historyDb.ts              # Local persistence via IndexedDB
│       ├── firebaseAuth.ts           # Google Drive OAuth integration
│       └── linuxScript.ts            # Ubuntu/Debian CLI script generator
```

<p><br></p>

<h1> Security & Privacy</h1>

- **FTP / FTPS / SFTP** passwords stay in memory for the current session only and are never written to browser storage or disk.
- The backend blocks remote connections targeting private, loopback, or local IP ranges (SSRF protection).
- Google Drive OAuth tokens remain strictly in memory (never stored in `localStorage` or `sessionStorage`).
- History and preferences stay local in your browser (`IndexedDB` and `localStorage`).
