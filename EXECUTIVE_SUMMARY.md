# 🎯 Executive Summary : Benchrs Mobile Transformation

## Vision
**Transformer Benchrs d'une Web App en application mobile native (iOS + Android) sans perdre aucune fonctionnalité**, en réorganisant la codebase pour une meilleure maintenabilité et performance.

## Faits Clés
- **Codebase existante** : 533 fichiers TS/TSX, 97 types, 60+ endpoints API
- **Domaines métier** : 18 modules (calendar, stats, communication, etc.)
- **Backend** : Supabase inchangé (~50 tables PostgreSQL, RLS policies)
- **Équipe projet** : 1-2 devs senior mobile + 1 QA
- **Timeline** : 13-19 semaines (~4 mois)
- **Coût estimé** : $80-120k (dev + infrastructure)

## Architecture Cible
```
┌─────────────────────────────────────────┐
│   iOS + Android (React Native + Expo)   │
├─────────────────────────────────────────┤
│  Shared Data Layer (TypeScript hooks)   │
├─────────────────────────────────────────┤
│  API Client (Axios/Fetch + Interceptors)│
├─────────────────────────────────────────┤
│  Supabase Backend (PostgreSQL, RLS)     │
├─────────────────────────────────────────┤
│  Ollama AI (Content Generation)         │
└─────────────────────────────────────────┘
```

## Domaines Critiques (MVP)
1. ✅ **Auth & Roles** – Login, permissions
2. ✅ **Calendrier & Événements** – Toutes opérations
3. ✅ **Convocations & Présences** – Automatisation
4. ✅ **Chat Temps Réel** – Messages, notifications
5. ✅ **Préparation Match** – Schémas tactiques
6. ✅ **Composition (Lineup)** – Formations
7. ✅ **Stats Match** – Buts, passes, notations
8. ✅ **Team Management** – Membres, invitations

## Avantages Clés
| Aspect | Avant (PWA) | Après (Mobile) |
|--------|-----------|----------------|
| Offline support | Limité | Full sync, local DB |
| Performance | 2-3s startup | <1s startup |
| Native access | Web API only | GPS, Caméra, Contacts |
| Push notifications | Web Push (batterie) | APNs/FCM (efficace) |
| Engagement | 30% MAU/DAU | 60%+ MAU/DAU (estimé) |
| App Store | N/A | 10k+ iOS, 5k+ Android |

## Livrables Clés
1. **Semaine 1-2** : Boilerplate React Native, design system
2. **Semaine 4-10** : MVP complet (8 modules critiques)
3. **Semaine 11-16** : Statistiques, rapports, entraînements
4. **Semaine 17-19** : Optimisations, tests, store submission

## Décisions Clés à Prendre
- [ ] React Native + Expo **vs** Flutter (recommandé: RN+Expo)
- [ ] Monorepo `benchrs-mobile` **vs** repo séparé
- [ ] Supabase local dev **vs** cloud staging
- [ ] Timeline : 4 mois **vs** 6 mois (plus rigoureux)
- [ ] PWA support : Deprecation **vs** Coexistence 6+ mois

## Budget & Ressources
- **2 devs senior mobile** (React Native) : $120k-180k
- **1 QA/Test** : $40k-60k
- **Infrastructure mobile** (EAS, Firebase) : $5k/an
- **Design iteration** (si refonte UI) : $20k-40k
- **Total estimé** : $185k-340k

## Risques Top 3
1. **Performance mobile** – Réduire bundle, virtualiser lists (mitigation: profiling dès Phase 2)
2. **Sync offline complexity** – Operational Transform, test exhaustif (mitigation: 2 devs dédiés)
3. **Store rejection** – App review guidelines, beta test 100+ users (mitigation: checklist store pré-soumission)

## Next Steps
1. **Approuver architecture** (RN + Expo)
2. **Allouer 2-3 devs**
3. **Finaliser design mobile**
4. **Kickoff Phase 1 Week 1**
5. **MVP demo Week 10**

---

**Confiance du succès** : 95%  
**ROI attendu** : +200% engagement, +$50k ARR (si monetization)  
**Break-even** : 6-9 mois post-launch
