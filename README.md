# FocusFlow PDF Reader

**FocusFlow** is a full-stack reading application designed for people with ADHD and other attention-related challenges. Upload an English PDF, and FocusFlow extracts the text, splits it into short, digestible reading chunks, and applies **bionic reading** emphasis to help your eyes anchor on each word.

Built with accessibility in mind: warm, low-stimulus typography, left-aligned layout, adjustable letter spacing, and optional OpenDyslexic font support aligned with W3C COGA and WCAG 2.1 principles.

---

## Features

| Area | Description |
|------|-------------|
| **PDF ingestion** | Upload PDFs via drag-and-drop or file picker (up to 25 MB) |
| **Text extraction** | Server-side parsing with `pdf-parse` |
| **Meaning chunks** | Long documents are split into short paragraph-like units (~420 chars) |
| **Bionic reading** | First 40% of each word is bolded to improve fixation and reduce re-reading |
| **Immersive reader** | Kindle/Notion-style warm cream panel with generous line height and spacing |
| **Word integrity** | Words never break mid-token (bold + non-bold parts stay together) |
| **A11y settings** | Letter-spacing slider and OpenDyslexic font toggle, fully keyboard-navigable |

---

## Architecture

```
┌─────────────────┐     POST /api/upload-pdf      ┌──────────────────────────────┐
│  React + Vite   │  ───────────────────────────► │  Express + Multer (Node.js)  │
│  (port 5173)    │     multipart/form-data       │  (port 3001)                 │
└─────────────────┘                               └──────────────┬───────────────┘
                                                                   │
                                                                   ▼
                                                    ┌──────────────────────────────┐
                                                    │  pdfProcessor.js             │
                                                    │  1. pdf-parse → plain text   │
                                                    │  2. chunk by meaning         │
                                                    │  3. bionicFixer.js           │
                                                    │  4. safe HTML output         │
                                                    └──────────────────────────────┘
```

In local development, Vite proxies `/api/*` requests to the backend so the frontend can call relative URLs without CORS issues.

---

## Tech Stack

**Frontend**
- React 19 + TypeScript
- Vite 8
- Tailwind CSS 3

**Backend**
- Node.js (ESM)
- Express 5
- Multer (in-memory uploads)
- pdf-parse 1.x

**Core algorithm**
- `bionicFixer.js` — standalone CommonJS module with built-in mock tests

---

## Project Structure

```
fullstack-app/
├── bionicFixer.js              # Bionic reading algorithm (word-level bolding)
├── README.md
├── backend/
│   ├── server.js               # Express app & routes
│   ├── index.js                # Entry shim (imports server.js)
│   └── services/
│       └── pdfProcessor.js     # PDF → text → chunks → bionic HTML
└── frontend/
    ├── index.html
    ├── src/
    │   ├── App.tsx             # Upload UI + reader panel
    │   ├── components/
    │   │   └── SettingsPanel.tsx
    │   └── index.css           # Tailwind + reader typography
    └── vite.config.ts          # Dev proxy to backend
```

---

## Prerequisites

- **Node.js** 20+ (LTS recommended)
- **npm** 9+

---

## Getting Started

### 1. Install dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Start the backend

```bash
cd backend
node server.js
```

The API listens on **http://localhost:3001** by default.

Optional: create a `.env` file in `backend/` to override the port:

```env
PORT=3001
```

### 3. Start the frontend

In a second terminal:

```bash
cd frontend
npm run dev
```

Open the URL shown in the terminal (typically **http://localhost:5173**).

### 4. Upload a PDF

1. Drag a PDF onto the upload zone or click to browse.
2. Click **Upload & Process**.
3. The processed bionic text appears in the reader panel on the right.

---

## API Reference

### `GET /api/health`

Health check.

**Response**

```json
{ "ok": true }
```

---

### `POST /api/upload-pdf`

Upload and process a PDF file.

**Request**

- Content-Type: `multipart/form-data`
- Field name: `file`
- File type: `application/pdf`

**Success response** `200`

```json
{
  "ok": true,
  "html": "<p><strong>He</strong>llo <strong>wo</strong>rld.</p>"
}
```

**Error responses**

| Status | Body |
|--------|------|
| `400` | `{ "ok": false, "error": "No file uploaded..." }` |
| `400` | `{ "ok": false, "error": "Unsupported file type..." }` |
| `500` | `{ "ok": false, "error": "Failed to parse and process PDF." }` |

**Example (curl)**

```bash
curl -sS -X POST http://localhost:3001/api/upload-pdf \
  -F "file=@/path/to/document.pdf" | jq -r '.html' > output.html
```

---

## Bionic Reading Algorithm

`bionicFixer.js` applies deterministic word-level emphasis:

- **Rule:** bold the first `ceil(wordLength × 0.4)` letters (minimum 1)
- **Scope:** ASCII letter tokens only; apostrophes inside words are supported (`don't`, `I'll`)
- **Preservation:** whitespace and punctuation are left untouched

Run the built-in mock tests:

```bash
node bionicFixer.js
```

---

## Accessibility

FocusFlow follows cognitive accessibility best practices:

- **Typography:** warm cream background (`#FDFBF7`), left-aligned text, loose line height
- **Contrast:** bold text in deep charcoal; body text in readable stone gray
- **Settings panel:** native range input and checkbox (`role="switch"`), Tab-navigable with visible focus rings
- **Fonts:** optional [OpenDyslexic](https://opendyslexic.org/) (loaded via CDN; falls back to system sans-serif)

Adjust letter spacing and font in the **Accessibility settings** section of the left panel.

---

## Development

### Frontend build

```bash
cd frontend
npm run build    # Type-check + production bundle → dist/
npm run preview  # Preview production build locally
npm run lint     # ESLint
```

### Environment notes

- **pdf-parse:** pinned to v1.x for a stable `require('pdf-parse')` API
- **Large PDFs:** full-book uploads (e.g. novels) can produce multi-MB HTML responses; consider pagination for production use
- **English only:** bionic tokenization targets ASCII English words

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Frontend shows `500` on upload | Restart the backend: `cd backend && node server.js` |
| Blank page after UI changes | Hard-refresh the browser (`Cmd+Shift+R`) and restart `npm run dev` |
| CORS errors | Use the Vite dev server (proxy enabled); do not open `index.html` directly |
| Backend not found | Confirm health check: `curl http://localhost:3001/api/health` |

---

## License

ISC (default npm package license). Update this section if you choose a different license for distribution.

---

## Acknowledgments

- Bionic reading inspired by research on typographic emphasis for reading speed and focus
- [OpenDyslexic](https://opendyslexic.org/) — open-source font for dyslexia-friendly reading
- W3C [COGA](https://www.w3.org/WAI/coga/) and [WCAG 2.1](https://www.w3.org/WAI/WCAG21/quickref/) accessibility guidelines
