# Benchrs v2.0 — Vercel Deployment Setup ✅

**Date:** Dec 15, 2026  
**Status:** Ready for first build  
**Branch:** `refonte`  
**Latest Commit:** `aafacd671` (fix: Remove invalid 'framework' field)

---

## What We Did Today

### Phase 1: Repository Cleanup
✅ Removed accidentally committed `node_modules/` from git history  
✅ Created `.gitignore` to prevent future node_modules commits  
✅ Cleaned build artifacts (`.next/`, `.aia/.local/`)

### Phase 2: Monorepo + Vercel Configuration
✅ Created root `package.json` (Turbo monorepo entry point)  
✅ Fixed workspace configuration (`packages/@benchrs/*`)  
✅ Updated `.babelrc` (Babel plugin naming: `proposal` → `transform`)  
✅ Simplified `app.json` (Expo config for web-only)  
✅ Created Expo entry points (`App.tsx`, `index.js` at root)  
✅ Created root `vercel.json` (tells Vercel to build Expo web)  
✅ Fixed `vercel.json` schema (removed invalid `framework` field)  
✅ Created `apps/web-next/` (optional Next.js admin, v1.1 target)  

---

## Vercel Configuration

### Root `vercel.json`
```json
{
  "version": 2,
  "buildCommand": "cd apps/web-rn && npm install && expo export:web",
  "outputDirectory": "apps/web-rn/dist",
  "env": {
    "NEXT_PUBLIC_API_URL": "@benchrs_api_url",
    "NEXT_PUBLIC_ENVIRONMENT": "@benchrs_environment",
    "NEXT_PUBLIC_SUPABASE_URL": "@benchrs_supabase_url",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY": "@benchrs_supabase_anon_key"
  }
}
```

### Expected Build Flow
1. Vercel clones `refonte` branch
2. Runs: `cd apps/web-rn && npm install && expo export:web`
3. Outputs static files from `apps/web-rn/dist`
4. Deploys to Vercel edge network
5. Available at: `benchrs.vercel.app` (or custom domain)

---

## Environment Variables (TODO)

Set these in Vercel project settings:

| Variable | Value | Source |
|----------|-------|--------|
| `NEXT_PUBLIC_API_URL` | `https://api.benchrs.com` | Backend endpoint |
| `NEXT_PUBLIC_ENVIRONMENT` | `production` | Deployment env |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | From Supabase dashboard |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key | From Supabase dashboard |

---

## Build Status

### Latest Build Attempt
- **Commit:** `aafacd671`
- **Status:** Waiting for Vercel to auto-trigger
- **Expected:** ⏳ 2-5 minutes to build
- **Possible Issues:**
  - Missing workspace dependencies (fixable via `pnpm install` in Vercel)
  - Node version <22 (Supabase packages want >=22, but should work)
  - Expo webpack build issues (requires testing)

### Troubleshooting
If build fails:
1. Check Vercel Logs: https://vercel.com/corentinbondeau/benchrs
2. Common issues:
   - `fbjs not found` → workspace dependency cleanup needed
   - `expo-router/plugin not found` → already removed in `app.json`
   - Build timeout → increase Vercel build timeout in project settings

---

## Deployment Timeline

| Week | Task | Status |
|------|------|--------|
| **20** | Deploy web MVP (Vercel) | 🔄 In Progress |
| **20** | Build iOS beta (EAS) | ⏳ Pending |
| **20** | Build Android beta (Play Store) | ⏳ Pending |
| **21** | App Store review | ⏳ Pending |
| **21** | Play Store review | ⏳ Pending |
| **22** | Full launch (all 3 platforms) | ⏳ Pending |
| **25+** | Admin dashboard v1.1 (`web-next`) | 📅 Post-launch |

---

## Deployment Options Reference

See `DEPLOYMENT_OPTIONS.md` for:
- Comparison: `web-rn` (main MVP) vs `web-next` (optional admin)
- Vercel configs for both apps
- Decision matrix for launch strategy

---

## Git Commits (This Session)

```
aafacd671 fix: Remove invalid 'framework' field from vercel.json configs
d572fb2af feat: Complete monorepo setup + Expo web + Next.js admin + Vercel config
1849f4c52 fix: Vercel build configuration for Expo web
c3f9b5dca docs: Add START_HERE.md for quick navigation
```

---

## Next Actions

### Immediate (Today)
1. ✅ Vercel auto-triggers build (watch Vercel dashboard)
2. ⏳ If build succeeds → test at `benchrs.vercel.app`
3. ⏳ If build fails → troubleshoot (see Vercel logs)

### Short-term (This Week)
1. Set environment variables in Vercel project settings
2. Test offline-first sync on web
3. Configure EAS for iOS/Android builds
4. Submit to App Store / Play Store for review

### Medium-term (Post-launch, v1.1)
1. Deploy `apps/web-next` (optional admin dashboard)
2. Add more admin features based on feedback
3. Performance optimizations
4. User analytics dashboard

---

## Questions?

- **Vercel project:** https://vercel.com/corentinbondeau/benchrs
- **GitHub branch:** https://github.com/corentinbondeau/Benchrs/tree/refonte
- **Local workspace:** `/home/cb19/dev/workspace/benchrs`

**Status:** Ready for Vercel build ✅
