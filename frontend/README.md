# RuVibe Frontend

Modular React + Vite frontend for **RuVibe**, styled in a monochrome **Light & Dark** theme system (`styles/tokens.css`, default Light `#ffffff` canvas / `#f6f6f6` sidebar / `#151515` ink, Dark `#101010` canvas / `#171717` sidebar / `#ffffff` ink).

## Stack
- React 19 + Vite 8 + Tailwind CSS v4
- React Router v7 (lazy-loaded feature routes + `ErrorBoundary`)
- TanStack Query v5 (server state, caching, request cancellation)
- Zustand v5 (client UI, theme, auth session, and playback state machine)
- React Hook Form + Zod (forms & validation)
- Vitest + React Testing Library + Playwright

## Architecture Highlights
- **Fixed-Shell Scrolling:** `100dvh` `AppShell` with stationary sidebar/navbar, sticky Explore filter header, and independently scrollable main content.
- **Isolated Player Rendering:** `PlayerProgressBar`, `PlayerTimeDisplay`, and `ExpandedProgressBar` isolate high-frequency `currentTime`/`duration` updates from the rest of the player and app.
- **Feature-First Modules:** Focused subcomponents across `artistStudio/`, `account/` (`SignInPage`, `SignUpPage`, `ForgotPasswordPage`, `ResetPasswordPage`), and `player/`.

## Breakpoints
- **Mobile:** `< 768px` (drawer navigation + full-navbar search transformation)
- **Tablet:** `768px – 1199px` (collapsible sidebar)
- **Desktop:** `>= 1200px` (expanded `224px` sidebar)

## Scripts
```bash
npm run dev                                  # Start local Vite dev server
npm test                                     # Run Vitest unit & component/integration suite
npm run lint                                 # Run ESLint
npm run build                                # Build production bundle
npx playwright test e2e/ruvibe.e2e.spec.js   # Run Playwright E2E & responsive suite
```

## Environment Variables
Copy `.env.example` to `.env`:
- `VITE_API_BASE_URL` (e.g. `http://localhost:3000/api`)
- `VITE_GOOGLE_CLIENT_ID` (optional Google OAuth client ID)
