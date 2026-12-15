# Benchrs Web (Next.js) — Optional Admin Dashboard

This is an **optional** Next.js application for Benchrs v2.0.

## Overview

- **Main App**: Use `apps/web-rn` (React Native Web) or mobile apps (iOS/Android via Expo)
- **This App**: Optional admin dashboard for CLUB mode (optional)

## Purpose

This Next.js app is optimized for:
- Vercel deployment (native support)
- Server-side rendering (SSR)
- Static site generation (SSG)
- API routes (backend integration)

## Development

```bash
npm install
npm run dev        # http://localhost:3000
npm run build
npm start
```

## Deployment

### Vercel (Recommended)
```bash
vercel deploy
```

### Traditional Node.js
```bash
npm run build
npm start
```

## Architecture

This app imports from the shared monorepo packages:
- `@benchrs/shared` — Types & constants
- `@benchrs/core` — Zustand stores
- `@benchrs/data` — API client & cache
- `@benchrs/ui` — UI components (can be reused)

## Status

- **Status**: Optional (not required for MVP)
- **Priority**: Low (after mobile + web-rn are live)
- **Target**: Week 25+ (post-launch admin features)

## Notes

For the main Benchrs application, use:
- **Web**: `apps/web-rn` (React Native Web + Expo)
- **Mobile**: `apps/mobile-rn` (iOS/Android + Expo)
