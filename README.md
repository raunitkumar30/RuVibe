# 🎵 RuVibe — Full-Stack Music & Audio Streaming Platform

<p align="center">
  <img src="./frontend/public/apple-touch-icon.png" alt="RuVibe Logo" width="80" height="80" />
</p>

<p align="center">
  <strong>A production-grade music & audio streaming platform engineered for real-time playback, 48-hour MongoDB catalog curation, Google OAuth 2.0, Artist Studio analytics & publishing, and responsive monochrome Light/Dark themes.</strong>
</p>

<p align="center">
  <a href="https://ruvibe.vercel.app" target="_blank"><strong>🌐 Live App (Vercel)</strong></a> •
  <a href="https://ruvibe.onrender.com/api/health" target="_blank"><strong>⚡ API Health (Render)</strong></a> •
  <a href="https://github.com/raunitkumar30/RuVibe" target="_blank"><strong>📦 GitHub Repo</strong></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/TailwindCSS-4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind 4" />
  <img src="https://img.shields.io/badge/Zustand-5-443E39?style=for-the-badge&logo=react&logoColor=white" alt="Zustand" />
  <img src="https://img.shields.io/badge/Express-5-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express 5" />
  <img src="https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
</p>

---

## 🌟 Highlights & Architecture

- **⚡ Persistent Audio Engine & Isolated Progress Rendering:** Single HTML5 Audio engine with seek, volume/mute, playback speed (`0.75x–1.5x`), shuffle, repeat, sleep timer, MediaSession controls, queue management, and isolated `<ProgressBar />` subscriptions so 4Hz playback ticks never re-render the rest of the player or app.
- **🗂️ MongoDB-First Curation & 48-Hour Scheduler:** Automated curated playlists (*Trending on RuVibe*, *Bollywood Hits*, *Punjabi Vibes*, *Chill Mix*, *Workout Mix*, *Pop Hits*, *New Releases*) powered by 7-day engagement scoring, cold-start seeding, distributed locking, and sync logs.
- **🌗 Monochrome Light, Dark & System Themes:** Semantic CSS custom properties (`styles/tokens.css`) applied before first paint to prevent flash, preserving uninterrupted audio playback and navigation state on theme switches.
- **📱 Responsive Fixed-Shell UI:** `100dvh` AppShell with stationary sidebar/navbar, sticky Explore filter header, independently scrollable main content, mobile drawer navigation (`< 768px`), mobile full-navbar search transformation, collapsible tablet sidebar (`768–1199px`), and expanded desktop sidebar (`>= 1200px`).
- **🔐 Dual Auth + Google OAuth 2.0:** Email/password, password reset, and Google Sign-In (`@react-oauth/google` + `google-auth-library`) with `httpOnly` cookies, Bearer token fallback, and Listener/Artist roles.
- **🎙️ Verified Artist Studio:** Upload audio tracks with optional cover art to ImageKit CDN, create albums, edit/delete uploads, and inspect real play/like analytics.
- **✨ Personalized Mixes & AI Curator:** *On Repeat*, *Discover Weekly*, *Daily Mix*, mood/genre playlist generation, and saved mixes.
- **📻 Podcasts, Live Radio & Lyrics:** Searchable podcast episodes, worldwide Radio Browser live streams, and Lyrics.ovh integration.
- **🔒 Security & Automated Testing:** Strict `httpOnly` cookies, scoped rate limiting, Helmet headers, ReDoS escaping, Multer MIME allowlists, fail-fast env validation, 38 backend Vitest tests, 49 frontend Vitest tests, ESLint, and Playwright E2E regression tests.

---

## 🛠️ Tech Stack

### **Frontend**
- **Framework:** React 19 + Vite 8 + React Router v7 (`React.lazy` routes + `ErrorBoundary`)
- **Styling:** Tailwind CSS 4 + semantic CSS tokens (`Light`, `Dark`, `System`)
- **State & Data:** TanStack Query v5 (server state, caching, cancellation) + Zustand 5 (player/UI/session client state)
- **Forms & Validation:** React Hook Form + Zod
- **Icons & Client:** Lucide React + Axios
- **Testing:** Vitest, React Testing Library, Playwright E2E

### **Backend**
- **Runtime:** Node.js + Express 5
- **Database:** MongoDB + Mongoose 9
- **Authentication:** JWT (`httpOnly`, `secure`, `sameSite` cookies + `Authorization: Bearer` fallback), `bcryptjs`, `google-auth-library`
- **Cloud Storage:** ImageKit Node.js SDK v7
- **Security:** Helmet, `express-rate-limit`, `cookie-parser`, Multer file/MIME validation
- **Testing:** Vitest + Supertest

---

## 📁 Project Structure

```text
ruvibe/
├── backend/
│   ├── src/
│   │   ├── constants/              # Non-music celebrity filter list
│   │   ├── controllers/            # album, artist, auth, library, music, playback, playlist, podcast, radio
│   │   ├── db/                     # MongoDB connection
│   │   ├── middlewares/            # asyncHandler, JWT cookie/Bearer auth & role guards
│   │   ├── models/                 # album, catalogSync, music, playlist, user schemas
│   │   ├── providers/              # jiosaavn, itunes, radioBrowser, lyrics, externalDiscovery adapters
│   │   ├── routes/                 # /api/auth, /api/music, /api/playlists
│   │   ├── schedulers/             # 48-hour background catalog sync scheduler
│   │   ├── services/               # catalogSync, coldStart, distributedLock, engagementRanking, library,
│   │   │                           # musicCatalog, playback, playlist, recommendation, artistStudio, cache, storage
│   │   ├── utils/                  # deduplicator, metadataClassifier, pagination, retry, sanitization, trackNormalizer
│   │   └── app.js                  # Express app, middleware pipeline & /api/health
│   ├── tests/                      # features.test.js, modularization.test.js, security.test.js, sync.test.js
│   ├── server.js                   # Fail-fast env validation, DB connect & scheduler bootstrap
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── e2e/                        # ruvibe.e2e.spec.js, capture-171.spec.js
│   ├── src/
│   │   ├── api/                    # Axios client & domain API modules
│   │   ├── components/             # cards, feedback, shared modals/menus, ui primitives
│   │   ├── constants/              # queryKeys, playbackStatus, musicSources
│   │   ├── features/               # account, albums, artists, artistStudio, curator, explore,
│   │   │                           # layout, library, music, player, playlists, podcasts, radio, search
│   │   ├── hooks/                  # useAuth, useArtistStudio, useCatalog, useDiscovery, useLibraryActions, etc.
│   │   ├── routes/                 # AppRouter & ProtectedRoute
│   │   ├── stores/                 # player.store, ui.store, authSession.store, theme.store
│   │   ├── styles/                 # tokens.css (Light & Dark themes) & global styles
│   │   ├── tests/                  # f1–f16 Vitest + React Testing Library suites
│   │   └── utils/                  # normalizeTrack, formatDuration
│   ├── .env.example
│   ├── playwright.config.js
│   ├── vite.config.js
│   └── package.json
│
├── .gitignore
└── README.md
```

---

## ⚙️ Environment Configuration

### **Backend (`backend/.env`)**
Copy `backend/.env.example` to `backend/.env`:

```env
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

MONGO_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/ruvibe?retryWrites=true&w=majority
JWT_SECRET=your_super_secret_jwt_key_here
GOOGLE_CLIENT_ID=your_google_oauth_client_id

IMAGEKIT_PRIVATE_KEY=your_imagekit_private_key

# Streaming & Metadata APIs
JIOSAAVN_API_URL=https://www.jiosaavn.com/api.php
JIOSAAVN_DES_KEY=38346591
JIOSAAVN_CHARTS_PLAYLIST_ID=1134548194
ITUNES_API_URL=https://itunes.apple.com/search
RADIO_BROWSER_API_URL=https://de1.api.radio-browser.info/json/stations/search
LYRICS_API_URL=https://api.lyrics.ovh/v1

# Optional external discovery (MusicBrainz / ListenBrainz; disabled by default)
ENABLE_EXTERNAL_DISCOVERY=false
MUSICBRAINZ_USER_AGENT=
```

### **Frontend (`frontend/.env`)**
Copy `frontend/.env.example` to `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:3000/api
VITE_GOOGLE_CLIENT_ID=your_google_oauth_client_id
```

---

## 🚀 Getting Started

### **1. Clone the Repository**
```bash
git clone https://github.com/raunitkumar30/RuVibe.git
cd RuVibe
```

### **2. Setup and Run the Backend**
```bash
cd backend
npm install
npm run dev
```
*The backend API server starts at `http://localhost:3000`.*

### **3. Setup and Run the Frontend**
In a new terminal window:
```bash
cd frontend
npm install
npm run dev
```
*The frontend development server launches at `http://localhost:5173`.*

### **4. Run Tests, Lint & Build**
```bash
# Backend Vitest suite (38 tests across 4 files)
cd backend && npm test

# Frontend lint, Vitest suite (49 tests across 14 files), and production build
cd frontend && npm run lint && npm test && npm run build

# Playwright E2E & responsive regression suite
cd frontend && npx playwright test e2e/ruvibe.e2e.spec.js
```

---

## 🛡️ Security Features

- **XSS-Resistant Cookies:** Auth tokens are stored in `httpOnly`, `secure`, and `sameSite` cookies to prevent JavaScript token theft.
- **Dual Rate Limiting:** Strict rate limiting on auth endpoints (`/register`, `/login`, `/google`) plus API-wide throttling on streaming and search routes.
- **ReDoS Prevention:** Search queries are sanitized via `escapeRegex` prior to MongoDB regex queries.
- **Role-Based Access Control (RBAC):** Restricts music publishing, editing, deletion, analytics, and album creation strictly to authenticated users with `role: "artist"`.
- **Ownership Verification:** Private playlist and uploaded track mutations verify `req.user.id` ownership.
- **Upload Validation:** Capped at 25 MB with strict audio (`mp3`, `wav`, `ogg`, `m4a`, `aac`) and optional cover art (`jpg`, `png`, `webp`, max 5 MB) MIME filtering.
- **Fail-Fast Env Validation:** Server refuses to boot if required secrets (`MONGO_URI`, `JWT_SECRET`, `GOOGLE_CLIENT_ID`, `IMAGEKIT_PRIVATE_KEY`) are missing.

---

## 📄 License

This project is licensed under the [ISC License](LICENSE).
