<!-- 
  🎯 Merci de remplir ce formulaire de PR !
  Détail des sections ci-dessous.
-->

## 📝 Description

<!-- Décris brièvement les changements apportés par cette PR -->

## 🎯 Type de changement

- [ ] 🐛 Bugfix (correction non-breaking)
- [ ] ✨ Feature (nouvelle fonctionnalité)
- [ ] 🔄 Refactor (restructuration sans changement fonctionnel)
- [ ] 📚 Documentation
- [ ] ⚡ Performance
- [ ] 🔐 Sécurité
- [ ] 🧪 Tests

## 📋 Checklist de validation

### Code Quality
- [ ] TypeScript compile sans erreur (`npx tsc --noEmit`)
- [ ] ESLint passe (`npm run lint`)
- [ ] Pas de console.log() de debug
- [ ] Pas de `any` TypeScript

### Fonctionnalité
- [ ] Tests E2E ajoutés/mis à jour (`npx playwright test`)
- [ ] Pas de breaking changes
- [ ] Comportement documenté
- [ ] Accessible (WCAG 2.1 AA)

### Base de données
- [ ] Migration SQL incluse (si applicable)
- [ ] RLS policies ajoutées (si nouvelle table)
- [ ] Types TypeScript mis à jour (si nouveau schema)

### Documentation
- [ ] README.md mis à jour (si applicable)
- [ ] Commentaires de code ajoutés (si complexe)

## 🔗 Lien issue

Closes #XXX

## 🎬 Aperçu (screenshots/vidéo)

<!-- Ajoute un screenshot ou une vidéo si c'est une feature UI -->

## 📊 Impact

- **Perf Impact**: None / Small / Medium / Large
- **Breaking Changes**: Yes / No
- **Migration Required**: Yes / No

## ✅ Prêt pour review ?

- [ ] Oui, cette PR est prête à être reviewée
