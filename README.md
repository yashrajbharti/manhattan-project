# Manhattan Project

A local-first Manhattan NYC job-search workspace built for multi-track applications across **HR & Compliance**, **Pharmacy**, and **Management (PM)** roles — combining live ATS job discovery, an interactive Manhattan map, per-job resume/cover-letter tailoring, in-browser AI, form-fill snippets, and an application tracker.

## Demo

![Manhattan Project demo walkthrough (4× preview)](./assets/demo.gif)

Watch the full walkthrough with audio (1m 40s, 1280×736): [assets/demo.mp4](./assets/demo.mp4)

## Features

- **Live & Curated Manhattan Jobs**
  - Pulls live NYC openings directly in the browser from 22 public CORS-enabled **Greenhouse** and **Ashby** employer boards (healthcare, pharmacy, and tech companies across Manhattan), merged with curated starter roles and custom job listings.
  - Filter by track (`HR & Compliance`, `Pharmacy`, `Manager`), work mode (`On-site`, `Hybrid`, `Remote`), neighborhood, and search query, with **List**, **Split**, and **Map** views powered by **Leaflet**.
- **Per-Job Workspace & Outreach**
  - Dedicated workspace for every listing with tailored resume drafts, cover letter generator (configurable tone and template), common screening Q&A, quick-copy form-fill fields, and LinkedIn outreach contact tracking.
- **Multi-Track Resume & Cover Letter Studio**
  - Manage reusable base resumes across all three tracks, edit structured sections live with real-time preview, and export clean PDF resumes and cover letters via **jsPDF**.
- **Private In-Browser AI (No API Key Required)**
  - Runs [`HuggingFaceTB/SmolLM2-360M-Instruct`](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct) directly in a Web Worker using `@huggingface/transformers` (WebGPU when available, with WASM fallback) to tailor resume summaries and refine cover letters without sending data to a backend.
- **Application Tracker**
  - Track applications end-to-end across `Saved` → `Applied` → `Screening` → `Interviewing` → `Offered` / `Rejected` / `Withdrawn`, linked directly back to each job workspace.
- **Bilingual, Themeable & Offline-Ready PWA**
  - Full **English (`EN`)** and **Ukrainian (`UA`)** interface with cached job description translation.
  - System-aware light/dark theme, customizable accent colors, and installable PWA support via `vite-plugin-pwa`.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, shadcn / Base UI (`@base-ui/react`), Lucide icons
- **Maps & Export:** Leaflet, jsPDF, `react-day-picker`
- **Local AI:** `@huggingface/transformers` (Web Worker, WebGPU / WASM)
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

## Project Structure

```text
├── .github/workflows/deploy-pages.yml   # GitHub Pages build & deploy workflow
├── components/ui/                       # Reusable Base UI / shadcn primitives
├── public/                              # Static icons & PWA manifest assets
├── server.ts                            # Express + Vite dev / static server
├── src/
│   ├── components/                      # Jobs, Map, Resumes, Tracker & Detail UI
│   ├── data/                            # Starter jobs & default multi-track resumes
│   ├── hooks/                           # PWA install hook
│   ├── utils/                           # Live ATS client, AI client, PDF export, i18n, filters
│   ├── workers/localAiWorker.ts         # In-browser Transformers.js Web Worker
│   ├── App.tsx                          # Main application shell & state persistence
│   └── types.ts                         # Domain TypeScript types
└── vite.config.ts                       # Vite + Tailwind v4 + PWA configuration
```

## Privacy & Data Storage

All resumes, cover letter templates, form-fill fields, custom jobs, per-job workspaces, and application tracker entries are persisted locally in your browser's `localStorage`. No external database or backend API key is required for core functionality. Personal PDF assets placed under `public/assets/aistudio/` are excluded from Git via `.gitignore`.

## Deployment

This project builds to a static site (`base: './'` in `vite.config.ts`) and includes a GitHub Actions workflow (`.github/workflows/deploy-pages.yml`) that builds `dist/` and deploys to **GitHub Pages** on every push to `main`.

To enable deployment in a fork or fresh repository:
1. Open **Settings → Pages** in your GitHub repository.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.

## License

This project is licensed under the [MIT License](LICENSE).
