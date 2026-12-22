<div align="center">
  <img src="../mopukuxc.svg" alt="MopukuXC" width="76" height="76" />
  <h1>User Manual — Mopuku<span>XC</span></h1>
  <p>Complete guide to batch processing, exports, Linux CLI automation, and troubleshooting.</p>
  <p>
    <a href="../../README.md">README (EN)</a> · <a href="../pt/README.md">README (PT-BR)</a> · <a href="../pt/MANUAL_DO_USUARIO.md">Manual do Usuário (PT-BR)</a>
  </p>
</div>

---

## 1. Interface Overview

MopukuXC uses a compact dark layout inspired by NotepadLX:

1. **Top menu bar (`30px`)** — MopukuXC branding, quick menus, and the language selector (globe icon on the right).
2. **Toolbar (`34px`)** — quick actions to add images, process the batch, save to folder/ZIP, and clear the queue.
3. **Activity rail (`44px`)** — switches between the main views:
   - **Batch** (editing and live preview)
   - **History** (local IndexedDB log)
   - **Destinations** (local folder, ZIP, FTP/FTPS/SFTP, and Google Drive)
   - **Linux CLI** (Bash script + `.desktop` generator)
4. **Inspector sidebar (`248px`)** — controls for aspect ratio, pixel dimensions, framing, background, transparency, format, quality, suffix, and quick destination access.
5. **Tabs & preview canvas** — live rendering of the active image with a **Before / After** slider and estimated output size.
6. **Bottom filmstrip (`88px`)** — loaded image thumbnails with status badges (`Ready`, `Analyzing`, `Processing`, `Saved`, or `Error`).
7. **Status bar (`24px`)** — compact summary of the current batch state.

---

## 2. Importing Images

Add one or multiple images in either way:

- **Drag and drop** files directly onto the preview canvas or the filmstrip queue.
- Click the **open / add files** action in the toolbar.

Accepted input formats: `WebP`, `JPEG`, `PNG`, `GIF`, `AVIF`, `HEIC`, `JXL`, and `SVG`.

> When **Auto-save on drop** is enabled, newly dropped files are processed and sent immediately to the active destination.

---

## 3. Aspect Ratios & Exact Pixel Dimensions

In the inspector sidebar, pick:

- **`Original`**: keeps the source aspect ratio.
- **`1:1`**: square output.
- **Landscape**: `16:9`, `4:3`, `5:4`, or `1.9:1`.
- **Portrait**: `9:16`, `3:4`, or `4:5`.
- **`Custom`**: switch between two units:
  - **Ratio (`:`)**: custom aspect ratio (e.g., `21:9` or `4:5`), paired with the max-width resize preset.
  - **Pixels (`px`)**: exact **width × height** integers from `1` to `8192`. This mode overrides the resize preset to guarantee exact output resolution.

Use the **orientation swap** button beside the inputs to toggle quickly between **Landscape ↔ Portrait**.

### Max-width resize presets (when not using exact `px`)

- `Original`, `3840px` (4K), `1920px` (Full HD), `1280px` (HD), `1080px`, or custom max width.

---

## 4. Framing & Background Modes

When the output ratio differs from the source image, choose how to frame it:

- **Auto crop (`crop`)**: fills the entire frame by cropping edges. Click the **3×3 focal grid** to keep subjects aligned (for example, top-aligned portraits).
- **Adaptive border (`mirror`)**: preserves the whole image without cropping and fills margins with a smooth mirrored edge.
- **Ambient blur (`blur`)**: fills margins with a blurred copy of the source image (`10–60` radius).
- **AI gradient (`ai-gradient`)**: generates a matching gradient background and focal suggestion using `gemini-helium`. Requires an optional `GEMINI_API_KEY`; all other modes work offline.
- **Solid color (`solid`)**: fills margins with any chosen hex color.

---

## 5. Output Formats, Transparency & Chroma Key

MopukuXC provides a `4×2` output format grid:

| Format | Transparency | Notes |
| --- | --- | --- |
| `WebP` | Standard lossy/lossless | High compression for the web |
| `JPEG` | No | Ideal for photographs without alpha |
| `PNG` | Yes | Lossless; supports transparent background and Chroma Key |
| `GIF` | Yes | Handy for simple graphics and icons |
| `AVIF` | Browser dependent | Modern high-efficiency compression |
| `HEIC` | System/server dependent | Install `libheif-examples` on Linux |
| `JXL` | Via local CLI | Requires `libjxl-tools` (via the **Linux CLI** tab) |
| `SVG` | Yes | Embeds the processed lossless RGBA PNG inside `<svg viewBox="0 0 W H">` |

> **About SVG export:** `.svg` export does **not** trace raster images into vector Bézier paths; it wraps the processed lossless PNG with exact `viewBox` dimensions for easy reuse in sites, editors, and icon sets.
>
> **About JXL export:** browsers and default containers may lack a native `libjxl` encoder. Use the generated script in the **Linux CLI** tab with `libjxl-tools` installed on Ubuntu/Debian for local `.jxl` export.

### Transparency & Chroma Key (`PNG`, `GIF`, `SVG`)

1. Choose **`PNG`**, **`GIF`**, or **`SVG`**.
2. Enable **Transparent background** to preserve alpha or create transparent padding.
3. *(Optional)* Enable **Remove color (Chroma Key)**, select a target hex color, and tune the **tolerance** slider (`0–100`) while watching the live preview.

---

## 6. Live Preview & Before / After Comparator

Use the central canvas to verify output before exporting:

- Drag the **Before / After** slider to inspect cropping, sharpness, compression, and transparency.
- Review the **estimated file size** and final pixel dimensions directly in the preview UI.
- Click thumbnails in the bottom **filmstrip** to switch active images.

---

## 7. Export Destinations

Manage destinations in the quick drawer or the **Destinations** view:

1. **Local folder** (via the *File System Access API* in Chrome / Chromium) — writes processed files directly into a chosen folder on disk.
2. **ZIP archive** — downloads the entire batch as a single `.zip` file.
3. **FTP / FTPS / SFTP** — upload to a remote server using protocol, host, port, username, password, and remote directory.
   - Passwords are held **in memory only** for the active session and never written to disk or browser storage.
   - For SSRF safety, the backend blocks private, loopback, and local IP targets.
4. **Google Drive** — sign in with Google, pick an existing folder or create a new one, and upload straight to Drive.
   - OAuth tokens remain **strictly in memory**.

Use the **Suffix** field to append a custom tag to exported filenames.

---

## 8. Local History (IndexedDB)

The **History** tab stores local records in your browser:

- Output thumbnail
- Original and exported filenames
- Original and output pixel dimensions
- Original and output file sizes
- Format, framing mode, destination, and timestamp
- Status (`Saved` or `Error`)

Filter entries by **format** or **destination** to audit past batches and total space saved.

---

## 9. Linux CLI Automation

The **Linux CLI** tab automatically generates, based on your current settings:

- A **Bash script** using `imagemagick` (plus `libjxl-tools` / `libheif-examples` when applicable), matching your aspect ratio, exact pixels, framing mode, transparency, SVG wrapper, and output format.
- A **`.desktop` launcher** for Ubuntu/Debian application menus or desktops.

Copy or download the script, run `chmod +x script.sh`, and run it inside a folder containing your images.

---

## 10. Supported Languages

Click the **globe icon** in the top-right corner to switch between **7 languages**:

- Português (`PT`)
- English (`EN`)
- Deutsch (`DE`)
- Español (`ES`)
- Français (`FR`)
- Italiano (`IT`)
- Русский (`RU`)

Your selection is saved locally (`mopukuxc_lang_v1`).

---

## 11. Installing, Updating & Troubleshooting (`.deb`)

### Install or upgrade

```bash
# First-time install
sudo apt update
sudo apt install ./mopukuxc_*_amd64.deb

# Reinstall / upgrade
sudo apt install --reinstall ./mopukuxc_<version>_amd64.deb

# Recommended dependencies
sudo apt install -y imagemagick curl nodejs libheif-examples libjxl-tools chromium
```

### Enable optional AI analysis on desktop (`.deb`)

Create `~/.config/mopukuxc/.env`:

```env
GEMINI_API_KEY="your_key_here"
```

### Troubleshooting

- **`ERR_CONNECTION_REFUSED` or blank window:**
  - Confirm Node.js is installed (`node -v`). The launcher checks `PATH`, `/usr/local/bin/node`, and `nvm`.
  - The launcher starts Chrome/Chromium with an isolated profile (`~/.config/mopukuxc/browser-profile`) so existing browser instances do not exit early and stop the local server.
  - Inspect startup logs:

```bash
cat /tmp/mopukuxc.log
```

- **Custom port:** if default port `3470` is already in use:

```bash
MOPUKUXC_PORT=3480 mopukuxc
```

- **Uninstall:**

```bash
sudo apt remove mopukuxc
```

---

## 12. Accessibility & Privacy

- Press **`Escape`** to close the language menu.
- Dropzones and filmstrip thumbnails can be triggered via keyboard (**`Enter`** or **`Space`**).
- Settings and history remain strictly local (`localStorage` and `IndexedDB`).
- Remote server passwords and Google Drive OAuth tokens are never persisted to disk or browser storage.
