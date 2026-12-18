# RuVibe Frontend

Rebuilt React + Vite frontend for **RuVibe**, styled in the Excalidraw monochrome visual system (`#ffffff` canvas, `#f6f6f6` sidebar, `#f5f5f5` player bar, `#151515` primary ink).

## Stack
- React 19 + Vite 8 + Tailwind CSS v4
- React Router v7 (lazy-loaded feature routes + `ErrorBoundary`)
- TanStack Query v5 (server state, caching, request cancellation)
- Zustand v5 (client UI & playback state machine)
- React Hook Form + Zod (forms & validation)
- Vitest + React Testing Library + Playwright

## Breakpoints
- **Mobile**: `< 768px` (drawer navigation + full-navbar search transformation)
- **Tablet**: `768px – 1199px` (collapsible sidebar)
- **Desktop**: `>= 1200px` (expanded `224px` sidebar)

## Scripts
```bash
npm run dev      # Start local Vite dev server
npm test         # Run Vitest unit & component/integration suite
npm run lint     # Run ESLint
npm run build    # Build production bundle
```

## Environment Variables
Copy `.env.example` to `.env`:
- `VITE_API_BASE_URL` (e.g. `http://localhost:3000/api`)
- `VITE_GOOGLE_CLIENT_ID` (optional Google OAuth client ID)
