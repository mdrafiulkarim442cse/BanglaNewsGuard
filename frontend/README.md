# BanglaNewsGuard — Frontend

React 19 + Vite 8 + Tailwind CSS v4 + React Router 7 + Recharts 3.

## Pages

| Route | Page |
|---|---|
| `/` | Home — live statistics from the API, how it works |
| `/analyze` | News Analyzer — headline + content form |
| `/result/:id` | Analysis Result — prediction, score, probabilities, disclaimer |
| `/dashboard` | Dashboard — totals, prediction split chart, recent analyses |
| `/history` | Analysis History — paginated table, view / delete |
| `/about` | About — model, limits, history & privacy policy |
| `*` | 404 |

## API integration

All data comes from the real FastAPI backend via `src/api/client.js`
(`API_BASE` = `/api`, proxied by Vite to `http://127.0.0.1:8000` in
dev/preview; set `VITE_API_URL` when the frontend is served elsewhere).
No fake predictions, no hardcoded statistics. Backend down → a
connection-error banner; model not loaded → an amber banner and the
Analyze button is disabled.

## Run (Windows PowerShell, backend first)

```powershell
npm install
npm run dev      # http://localhost:5173
npm run build    # production build -> frontend/dist/
npm run lint     # oxlint (0 errors expected; 2 setState-in-effect warnings in Dashboard/History are the standard fetch-on-mount pattern)
```

Or `..\scripts\run-frontend.ps1` from the project root.
