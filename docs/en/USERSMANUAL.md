<div align="center">
  <img src="../mopukuxc.svg" alt="MopukuXC" width="76" height="76" />
  <h1>User Manual — Mopuku<span>XC</span></h1>
  <p>Complete guide to image adjustments, sizing, batch exports, Koofr (WebDAV), Linux CLI automation, and troubleshooting.</p>
  <p>
    <a href="../../README.md">README (EN)</a> · <a href="../pt/README.md">README (PT-BR)</a> · <a href="../pt/MANUAL_DO_USUARIO.md">Manual do Usuário (PT-BR)</a>
  </p>
</div>

---

## 1. Interface Overview

MopukuXC uses a compact dark layout inspired by NotepadLX:

1. **Top menu bar (`30px`)** — MopukuXC branding, quick menus, and the language selector (globe icon on the right).
2. **Toolbar (`34px`)** — quick actions to add images, switch aspect ratios, toggle Before/After comparison, run AI focus analysis, toggle the filmstrip or sidebar, and export the batch.
3. **Activity rail (`44px`)** — switches between the main views:
   - **Batch** (editing and live preview)
   - **History** (local IndexedDB log)
   - **Destinations** (local folder, ZIP, FTP/FTPS/SFTP, and **Koofr WebDAV**)
   - **Linux CLI** (Bash script + `.desktop` generator)
4. **Inspector sidebar (`248px`, collapsible accordion)** — expandable sections persisted locally (`mopukuxc_accordion_v1`): **Aspect Ratio**, **Fit & Background**, **Image Adjustments**, **Format, Quality & Size**, and **Active Destination**.
5. **Tabs & preview canvas** — live rendering of the active image with a **Before / After** slider and estimated output size.
6. **Bottom filmstrip (`88px`)** — loaded image thumbnails with status badges (`Ready`, `Analyzing`, `Processing`, `Saved`, or `Error`) and a blue dot when an image has custom adjustments or framing overrides.
7. **Status bar (`24px`)** — compact summary of format, original → target dimensions, estimated size, ratio, fit mode, destination, and quality/transparency.

---

## 2. Importing Images

Add one or multiple images in either way:

- **Drag and drop** files directly onto the preview canvas or the filmstrip queue.
- Click the **open / add files** action in the toolbar or the `+` button in the tab bar.

Accepted input formats: `WebP`, `JPEG`, `PNG`, `GIF`, `AVIF`, `HEIC`, `JXL`, and `SVG`.

> When **Auto-save on drop** is enabled (available for local folder, FTP/FTPS/SFTP, and Koofr), newly dropped files are processed and sent immediately to the active destination.

---

## 3. Aspect Ratios, Exact Pixels, Sizing & Zoom

In the **Aspect Ratio** section of the inspector sidebar, pick:

- **`Original`**: keeps the source aspect ratio.
- **`1:1`**: square output.
- **Landscape**: `16:9`, `4:3`, `5:4`, or `1.9:1`.
- **Portrait**: `9:16`, `3:4`, or `4:5`.
- **`Custom`**: switch between two units:
  - **Ratio (`:`)**: custom aspect ratio (e.g., `21:9` or `4:5`), paired with the max-width resize preset.
  - **Pixels (`px`)**: exact **width × height** integers from `1` to `8192`. This mode overrides the resize preset to guarantee exact output resolution.

Use the **orientation swap** button beside the inputs to toggle quickly between **Landscape ↔ Portrait**.

### Max-width resize presets (when not using exact `px`)

- `Original`, `4K (3840px)`, `1920px`, `1280px`, `1080px`, or custom max width (`64–8192px`).

### Per-image Zoom & Positioning

- **Zoom (`100%–300%`)**: scales the image inside the output frame (stored individually per image).
- Whenever zoom exceeds `100%`, the **`3×3` focal grid** appears automatically so you can pan the focal area.
- **Double-click** the zoom label to reset to `100%`, use **Reset** to clear zoom and focal point, or **Apply to all** to copy across the entire batch.

---

## 4. Framing, Background & Edge Fade

In **Fit & Background**, when the output ratio differs from the source image, choose how to frame it:

- **Auto crop (`crop`)**: fills the entire frame by cropping edges. Click the **`3×3` focal grid** to keep subjects aligned (for example, top-aligned portraits).
- **Adaptive border (`mirror`)**: preserves the whole image without cropping and fills margins with a smooth mirrored edge.
- **Ambient blur (`blur`)**: fills margins with a blurred copy of the source image (`10px–60px` radius).
- **AI gradient (`ai-gradient`)**: generates a matching gradient background and focal suggestion using Gemini (optional; requires `GEMINI_API_KEY`). All other modes work offline.
- **Solid color (`solid`)**: fills margins with quick swatches or any custom hex color.

### Edge Fade (Feathering)

Available on all **non-crop** framing modes (`mirror`, `blur`, `ai-gradient`, and `solid`):

- Adjust from **`0%` to `50%`** to smoothly feather exposed edges of the image into the background.
- Configured per image, with double-click label reset, **Reset**, and **Apply to all**.

---

## 5. Per-image Adjustments

The **Image Adjustments** section provides non-destructive editing per queued file with live preview:

| Adjustment | Range | Effect |
| --- | --- | --- |
| **Sharpness** | `0%` to `100%` | Enhances fine detail and crispness |
| **Contrast** | `-100` to `+100` | Increases or softens tonal separation |
| **Brightness** | `-100` to `+100` | Brightens or darkens overall exposure |
| **Saturation** | `-100` to `+100` | Boosts or reduces color intensity (down to grayscale) |
| **Color Temperature** | `-100` to `+100` | Shifts between **cool** (blue) and **warm** (amber) tones |

- **Double-click** any slider label to reset that control to zero.
- Click **Reset** to revert all adjustments on the active image.
- Click **Apply to all** to copy the current adjustment set to every image in the queue.
- Queued items with custom adjustments or framing show a **blue indicator dot** in the filmstrip.

---

## 6. Output Formats, Quality, Transparency & Chroma Key

MopukuXC provides a `4×2` output format grid:

| Format | Transparency | Notes |
| --- | --- | --- |
| `WebP` | — | High compression for the web (`15%–100%` quality slider) |
| `JPEG` | No | Ideal for photographs (`15%–100%` quality slider) |
| `PNG` | Yes | Lossless; supports transparent background and Chroma Key |
| `GIF` | Yes | Handy for simple graphics and icons |
| `AVIF` | — | Modern high-efficiency compression (browser dependent) |
| `HEIC` | — | System/server dependent (`libheif-examples` on Linux) |
| `JXL` | — | Requires `libjxl-tools` (via the **Linux CLI** tab) |
| `SVG` | Yes | Embeds the processed lossless RGBA PNG inside `<svg viewBox="0 0 W H">` |

> **About SVG export:** `.svg` export does **not** trace raster images into vector Bézier paths; it wraps the processed lossless PNG with exact `viewBox` dimensions for easy reuse in sites, editors, and icon sets.
>
> **About JXL export:** browsers and default containers may lack a native `libjxl` encoder. Use the generated script in the **Linux CLI** tab with `libjxl-tools` installed on Ubuntu/Debian for local `.jxl` export.

### Transparency & Chroma Key (`PNG`, `GIF`, `SVG`)

1. Choose **`PNG`**, **`GIF`**, or **`SVG`**.
2. Enable **Transparent background** to preserve alpha or create transparent padding.
3. *(Optional)* Enable **Remove color (Chroma Key)**, select a target hex color, and tune the **tolerance** slider (`1%–65%`) while watching the live preview.

---

## 7. Live Preview & Before / After Comparator

Use the central canvas to verify output before exporting:

- Drag the **Before / After** slider to inspect cropping, zoom, edge fade, sharpness, color, compression, and transparency.
- Review the **estimated file size** and final pixel dimensions in the status bar.
- Click thumbnails in the bottom **filmstrip** to switch active images.

---

## 8. Export Destinations

Manage destinations in the quick drawer or the **Destinations** view:

1. **Local folder** (via the *File System Access API* in Chrome / Chromium) — writes processed files directly into a chosen folder on disk.
2. **ZIP archive** — downloads the entire batch as a single `.zip` file.
3. **FTP / FTPS / SFTP** — upload to a remote server using protocol, host, port, username, password, and remote directory.
   - Passwords are held **in memory only** for the active session and never written to disk or browser storage.
   - For SSRF safety, the backend blocks private, loopback, and local IP targets.
4. **Koofr (WebDAV)** — upload processed batches straight to Koofr using the official endpoint **`https://app.koofr.net/dav/Koofr`**, with no OAuth setup required:
   - **1-minute setup:**
     1. Sign in to [app.koofr.net](https://app.koofr.net) and click your profile icon (top right) → **Preferences**.
     2. In the left sidebar, click **Password**.
     3. Scroll to **App passwords**, enter a label (e.g., `MopukuXC`), and click **Generate**.
     4. Paste your Koofr login email and the generated app password into MopukuXC (your regular account password does not work with WebDAV).
   - **Target folder:** defaults to `/Fotos` (created automatically if it does not exist).
   - **Test & connect:** verifies credentials before exporting.
   - **Integrated gallery:** browse uploaded images with lazy thumbnails cached locally (`~/.cache/mopukuxc/koofr`) and delete files with inline confirmation.
   - **Security:** only email and folder are saved locally; your app password stays **strictly in session memory**.

Use the **Suffix** field in the **Format** section to append a custom tag to exported filenames.

---

## 9. Local History (IndexedDB)

The **History** tab stores local records in your browser:

- Output thumbnail
- Original and exported filenames
- Original and output pixel dimensions
- Original and output file sizes
- Format, framing mode, destination, and timestamp
- Status (`Saved` or `Error`)

Filter entries by **format** or **destination** (including **`Koofr`**, **`Local folder`**, **`ZIP`**, and **`FTP/SFTP`**) to audit past batches and total space saved.

---

## 10. Linux CLI Automation

The **Linux CLI** tab automatically generates, based on your current settings:

- A **Bash script** using `imagemagick` (plus `libjxl-tools` / `libheif-examples` when applicable), matching your aspect ratio, exact pixels, framing mode, active image adjustments, transparency, SVG wrapper, and output format, with safe parameter sanitization.
- A **`.desktop` launcher** for Ubuntu/Debian application menus or desktops.

Copy or download the script, run `chmod +x script.sh`, and run it inside a folder containing your images.

---

## 11. Supported Languages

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

## 12. Installing, Updating & Troubleshooting (`.deb`)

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
  - The launcher starts Chrome/Chromium with an isolated profile (`~/.config/mopukuxc/browser-profile`, `0700` permissions) so existing browser instances do not exit early and stop the local server.
  - Inspect startup logs:

```bash
cat ~/.config/mopukuxc/mopukuxc.log
```

- **Koofr connection errors:**
  - Make sure you entered an **App Password** created at `app.koofr.net → Preferences → Password → App passwords` (your main account password will not authenticate over WebDAV).
  - The app automatically uses the official `https://app.koofr.net/dav/Koofr` endpoint.
- **Custom port:** if default port `3470` is already in use:

```bash
MOPUKUXC_PORT=3480 mopukuxc
```

- **Uninstall:**

```bash
sudo apt remove mopukuxc
```

---

## 13. Accessibility, Security & Privacy

- Press **`Escape`** to close the language menu.
- Dropzones and filmstrip thumbnails can be triggered via keyboard (**`Enter`** or **`Space`**).
- Settings and history remain strictly local (`localStorage` and `IndexedDB`).
- Remote FTP/FTPS/SFTP passwords and Koofr App Passwords are held in session memory only and never persisted to disk or browser storage.
- Local Koofr thumbnail cache (`~/.cache/mopukuxc/koofr`) uses SHA-256 hashed filenames and restrictive permissions (`0700` dir / `0600` files).
- The local backend rejects cross-origin mutations, blocks private/loopback targets for FTP/SFTP, and validates uploaded image payloads.
