# Benchrs Web Deployment Options

## Overview

Benchrs v2.0 provides **2 web deployment options**:

| Option | Technology | Best For | Effort |
|--------|-----------|----------|--------|
| **web-rn** | React Native Web + Expo | Main MVP (all users) | Medium |
| **web-next** | Next.js | Optional admin dashboard (CLUB mode) | Low |

---

## Option 1: React Native Web (`apps/web-rn`) — MAIN APP ⭐

### Technology
- **Framework**: React Native Web
- **Build**: Expo (`expo export:web`)
- **Deployment**: Vercel, Netlify, or static hosting
- **Code Sharing**: 70% shared with iOS/Android apps

### Pros ✅
- **Same codebase as mobile** (iOS + Android)
- **70% code reuse** between platforms
- **Offline-first** (IndexedDB adapter)
- **Syncs online/offline** seamlessly
- **All 7 screens** (Auth, Events, Team, Stats, Chat, Calendar, Profile)

### Cons ❌
- Vercel doesn't natively support Expo
- Requires custom build configuration
- Slightly larger bundle than Next.js

### Deployment
```bash
cd apps/web-rn

# Local
npm run dev              # Expo web server

# Vercel (after fix)
vercel deploy

# Netlify
netlify deploy --prod --dir dist

# Static (Firebase, S3, etc.)
npm run build            # Creates dist/
# Upload dist/ to static hosting
```

### Status
- ✅ Code ready
- ⚠️ Vercel config needs Expo support
- 🔧 Fix applied (vercel.json + vercel-build script)

---

## Option 2: Next.js (`apps/web-next`) — OPTIONAL ADMIN

### Technology
- **Framework**: Next.js 14
- **Deployment**: Vercel (native support)
- **Purpose**: Optional admin dashboard for CLUB mode
- **Code Sharing**: Can import @benchrs/ui components

### Pros ✅
- **Native Vercel support** (1-click deployment)
- **Server-side rendering** (SSR)
- **API routes** (backend integration)
- **Optimized images** & performance
- **Incremental Static Regeneration** (ISR)

### Cons ❌
- **Separate from mobile apps** (no code sharing)
- **Additional maintenance** burden
- **Optional** (not required for MVP)

### Deployment
```bash
cd apps/web-next

# Local
npm run dev              # Next.js server

# Vercel (1-click)
vercel deploy

# Docker
docker build -t benchrs-web-next .
docker run -p 3000:3000 benchrs-web-next
```

### Status
- ✅ Config created
- 🔧 Ready for deployment (optional)
- 📅 Target: Week 25+ (post-launch)

---

## Recommendation for Launch (Week 20-22)

### MVP Launch Strategy
1. **Deploy `web-rn` first** (main app for all users)
   - Shared codebase with mobile
   - Offline-first capability
   - All 7 screens available

2. **Skip `web-next` for now** (optional admin)
   - Focus on mobile + web-rn quality
   - Admin features can wait
   - Add in v1.1 (Q2 2025)

### Deployment Timeline
| Week | Action | Platform |
|------|--------|----------|
| **20** | Deploy web MVP | `web-rn` → Vercel/Netlify |
| **20** | Deploy iOS beta | `mobile-rn` → TestFlight |
| **20** | Deploy Android beta | `mobile-rn` → Play Store beta |
| **21** | App Store review | iOS → App Store |
| **21** | Play Store review | Android → Play Store |
| **22** | Full launch | All 3 platforms live |
| **25+** | Admin dashboard (v1.1) | `web-next` → Vercel |

---

## Vercel Configuration (Both Apps)

### For `web-rn` (Expo)
```json
{
  "buildCommand": "npm install && expo export:web",
  "outputDirectory": "dist",
  "devCommand": "npm run dev",
  "framework": "other"
}
```

### For `web-next` (Next.js)
```json
{
  "buildCommand": "npm run build",
  "outputDirectory": ".next",
  "devCommand": "npm run dev",
  "framework": "nextjs"
}
```

---

## Decision Matrix

| Scenario | Use web-rn | Use web-next |
|----------|-----------|--------------|
| MVP launch (Week 20) | ✅ Primary | ❌ Skip for now |
| All users need web access | ✅ Yes | ❌ Admins only |
| Offline sync required | ✅ Yes | ❌ No |
| Shared mobile code | ✅ 70% | ❌ 0% |
| Admin features needed | ⚠️ Limited | ✅ Full admin UI |
| Development effort | Medium | Low |
| Timeline | Now | Week 25+ |

---

## Conclusion

**For Week 20 Launch**:
- ✅ **Deploy `web-rn`** (main app)
- ❌ **Skip `web-next`** (optional, do in v1.1)

**After Launch (Week 25+)**:
- 📅 **Add `web-next`** when admin features are needed

---

**Current Status**: Both apps configured, `web-rn` Vercel fix applied, ready to test.
