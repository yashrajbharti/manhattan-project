# Manhattan Project

A local-first Manhattan NYC job-search workspace for **anyone** job hunting across **HR & Compliance**, **Pharmacy**, **Management (PM)**, **Engineering**, and **Design** — combining quick profile onboarding, live ATS job discovery, an interactive Manhattan map, swipe-style **Daily Grind** mode, multi-format resume parsing, dynamic resume-grounded cover letters & Q&A, private in-browser AI, form-fill snippets, and an application tracker.

## Demo

![Manhattan Project demo walkthrough (4× preview)](./assets/demo.gif)

Watch the full walkthrough with audio (1m 40s, 1280×736): [assets/demo.mp4](./assets/demo.mp4) — or click **Watch tutorial** inside the app.

## Features

- **2-Step Onboarding & Profile Setup**
  - Personalize your name, contact details, target career tracks (`HR & Compliance`, `Pharmacy`, `Manager`, `Engineering`, `Design`), and custom role keywords — or skip straight in with the `John Doe` demo workspace.
  - Your selected tracks dynamically scope **Jobs**, **Daily Grind**, **Resumes**, and **Tracker**, and you can update preferences anytime from the **Profile** button in the top navigation bar.
- **Live & Curated Manhattan Jobs + Interactive Map**
  - Syncs live NYC roles directly in the browser from **32 public CORS-enabled Greenhouse and Ashby employer boards** (including Anthropic, OpenAI, Perplexity, Figma, Stripe, Datadog, Notion, Ramp, Harvey, Robinhood, Brex, Mercury, Duolingo, Oscar Health, Flatiron Health, Zocdoc, and more) with balanced per-track sampling alongside 40 curated starter roles (8 per track) and custom LinkedIn job paste/add.
  - Filter by career track, source, and search query across **Cards**, **Split**, and **Map** views powered by **Leaflet**.
- **Daily Grind (Story Mode)**
  - Focused swipe-card application workflow with customizable daily goals (`3`, `5`, or `10` roles/day), LinkedIn referral outreach, resume tailoring, and one-click logging to the Tracker.
- **Generalized Resume Studio & Multi-Format Parser**
  - Upload `.pdf`, `.docx`, `.txt`, `.md`, `.rtf`, or `.json` resumes — or **Paste text** directly from Google Docs, Word, or LinkedIn.
  - Uses lazy-loaded **PDF.js** with automatic **2-column layout detection** (Canva, FlowCV, Overleaf/LaTeX, LinkedIn exports), DOCX header & table parsing, international phone/location parsing, wrapped-bullet & wrapped-skill reconstruction, multi-line experience/education/CGPA parsing, and Projects/Certifications/Extracurriculars preservation.
  - Live preview, split editor, 4 tailoring styles (`Balanced`, `Impact`, `ATS Keywords`, `Concise`), and clean PDF export via **jsPDF**.
- **Dynamic Cover Letters, Portal Q&A & Form-Fill**
  - Generates cover letters (`Direct`, `Warm`, `Executive`), portal Q&A answers, and referral notes dynamically from your actual resume experience, skills, education, and location.
  - Reusable **Form Fill Profile** with 1-click copy and per-job overrides/fallbacks for salary, commute, and referral source.
- **Private In-Browser AI & Translation (Zero API Keys)**
  - Runs [`HuggingFaceTB/SmolLM2-360M-Instruct`](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct) in a Web Worker via `@huggingface/transformers` (WebGPU with WASM fallback) for resume & cover letter refinement.
  - Runs `Xenova/opus-mt-en-uk` / `Xenova/opus-mt-uk-en` in-browser for English ↔ Ukrainian job translation alongside a bilingual `EN` / `UA` UI.
- **Application Tracker & Offline-Ready PWA**
  - Automatically scopes tracked roles, counts, filters, and CSV export to your selected career preferences, tracking applications end-to-end (`Saved` → `Applied` → `Screening` → `Interviewing` → `Offered` / `Rejected` / `Withdrawn`), with customizable theme/accent colors and installable PWA support (`vite-plugin-pwa`).

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, shadcn / Base UI (`@base-ui/react`), Lucide icons
- **Maps, Parsing & Export:** Leaflet, `pdfjs-dist` (lazy-loaded), custom DOCX/text parser, jsPDF, `react-day-picker`
- **Local AI & Translation:** `@huggingface/transformers` (Web Worker, WebGPU / WASM)
- **Server & PWA:** Express + Vite middleware (`server.ts`), `vite-plugin-pwa` (Workbox)

## Getting Started

### Prerequisites

- **Node.js** 22+ (or Bun)

### Run Locally

1. Clone the repository:
   ```bash
   git clone https://github.com/yashrajbharti/manhattan-project.git
   cd manhattan-project
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the local development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Express + Vite dev server on port `3000` |
| `npm run build` | Builds the production static bundle into `dist/` |
| `npm run preview` | Serves the production build locally via Vite preview |
| `npm run start` | Runs `server.ts` directly with Node |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`) |
| `npm run clean` | Removes build output (`dist/`, `server.js`) |
| `npx tsx --test src/utils/logic.test.ts` | Runs the core unit test suite |

## Project Structure

```text
├── .github/workflows/deploy-pages.yml   # GitHub Pages build & deploy workflow
├── assets/                              # Demo walkthrough video & preview GIF
├── components/ui/                       # Reusable Base UI / shadcn primitives
├── public/                              # Static icons & PWA manifest assets
├── server.ts                            # Express + Vite dev / static server
├── src/
│   ├── components/                      # Onboarding, Jobs, Daily Grind, Map, Resumes, Tracker, Tutorial
│   ├── data/                            # Curated Manhattan starter jobs & demo track resumes
│   ├── hooks/                           # PWA install hook
│   ├── utils/                           # Resume parser, live ATS client, AI client, tailor, PDF export, i18n
│   ├── workers/localAiWorker.ts         # In-browser Transformers.js AI & translation worker
│   ├── App.tsx                          # Main shell, onboarding gate & localStorage persistence
│   └── types.ts                         # Domain TypeScript types (5 tracks + user preferences)
└── vite.config.ts                       # Vite + Tailwind v4 + PWA configuration
```

## Privacy & Data Storage

All profile preferences, uploaded/edited resumes, cover letter templates, form-fill fields, custom jobs, per-job workspaces, Daily Grind streaks, and tracker rows are persisted locally in your browser's `localStorage`. No external database or backend API key is required.

## Deployment

This project builds to a static site (`base: './'` in `vite.config.ts`) and ships with `.github/workflows/deploy-pages.yml` to build `dist/` and deploy automatically to **GitHub Pages** on every push to `main`.

To enable deployment in your own fork:
1. Open **Settings → Pages** in GitHub.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.

## License

This project is licensed under the [MIT License](LICENSE).
