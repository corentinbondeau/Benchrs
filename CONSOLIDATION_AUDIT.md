# Consolidation Audit - Benchrs Dashboard

**Date:** Dec 2, 2026  
**Status:** ✅ All pages justified - no consolidation required  

---

## 1. Formations vs Tactics

### `/tactics` (Team Perspective)
- **Purpose:** Tactique & Séances pour l'équipe courante
- **Components:** 
  - `SeanceTab.tsx` - training sessions planning
  - `FeuilletMatchTab.tsx` - match sheets
- **Scope:** Single team (coach local view)
- **Auth:** Team member (coach/admin)

### `/club/formations` (Club Perspective)
- **Purpose:** Gestion des formations/qualifications multi-équipes
- **Function:** Admin interface for club staff qualification management
- **Scope:** All teams in club (admin view)
- **Auth:** Club admin only

### **Verdict:** ✅ KEEP SEPARATE
- Different scopes: single team vs all teams
- Different purposes: training/tactics vs staff qualifications
- Different audiences: team coach vs club admin

---

## 2. Season Pages

### `/season` (Team Perspective)
- **Purpose:** Plan de saison
- **Content:** Infos, objectifs, planning de saison
- **Scope:** Single team
- **Auth:** Team member

### `/fin-saison` (Team Perspective)
- **Purpose:** Clôture de saison
- **Content:** Bilan, votes des joueurs, archivage
- **Scope:** Single team
- **Auth:** Team member
- **Features:** Party popper celebration, photo memories, signing

### `/club/saison` (Club Perspective)
- **Purpose:** Statistiques multi-équipes par saison
- **Content:** Victoires, buts, tendances, comparatifs
- **Scope:** All teams in club
- **Auth:** Club admin

### **Verdict:** ✅ KEEP SEPARATE
- **Team vs Club scope:** `/season` + `/fin-saison` are team-only; `/club/saison` is admin-only
- **Different workflows:** `/season` is planning, `/fin-saison` is celebration/closure, `/club/saison` is analytics
- **Future optimization:** Could merge `/season` + `/fin-saison` into single page with tabs, but preserve separate routes for now (distinct workflows, mobile nav implications)

---

## 3. Competition Types

### `/championship`
- **Purpose:** FFF official championships
- **Features:** DOFA import, poules, journées, results tracking
- **Type:** Official federation competitions
- **Data source:** External DOFA API
- **Auth:** Team member

### `/tournament`
- **Purpose:** Custom local tournaments
- **Features:** Create custom tournament brackets, manage teams, track results
- **Type:** In-house custom tournaments
- **Data source:** Internal DB only
- **Auth:** Team admin/coach

### `/friendly-matches`
- **Purpose:** Casual matches, find opponents
- **Features:** Publish available slots, search opponent marketplace
- **Type:** Peer-to-peer casual matches
- **Data source:** Community offers
- **Auth:** Team admin/coach

### **Verdict:** ✅ KEEP SEPARATE
- Each represents fundamentally different competition types:
  - `championship` = official federation competitions
  - `tournament` = organized local/regional tournaments
  - `friendly-matches` = informal peer matches
- Different workflows, data models, and use cases
- Cannot be consolidated without losing domain clarity

---

## Summary

| Page | Scope | Purpose | Status |
|------|-------|---------|--------|
| `/tactics` | Team | Coaching sessions | ✅ Justified |
| `/club/formations` | Club | Staff qualifications | ✅ Justified |
| `/season` | Team | Season planning | ✅ Justified |
| `/fin-saison` | Team | Season closure | ✅ Justified |
| `/club/saison` | Club | Season analytics | ✅ Justified |
| `/championship` | Team | Federation competitions | ✅ Justified |
| `/tournament` | Team | Custom tournaments | ✅ Justified |
| `/friendly-matches` | Team | Casual opponents | ✅ Justified |

**Total pages audited:** 8  
**Pages to consolidate:** 0  
**Result:** ✅ All pages justified - architecture is sound

---

## Decisions Made

1. **Team vs Club distinction is preserved throughout** - critical architectural pattern
2. **No false consolidations** - each page serves distinct purpose and audience
3. **Navigation kept clear** - team coaches see team routes, admins see club routes
4. **Future optimization:** Consider `/season` + `/fin-saison` merge if UX analysis suggests benefit

---

## Deployment Status

- ✅ Vercel build fixed (path errors resolved)
- ✅ Dashboard routes set to dynamic rendering (no ISR errors)
- ✅ Cron job for temporary player cleanup fixed
- ✅ Ready for production deployment
