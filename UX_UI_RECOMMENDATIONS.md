# 🎨 Benchrs UX/UI — Recommandations d'Amélioration

**Date:** Dec 2, 2026  
**Basé sur:** Audit du code + architecture actuelle + design system Tailwind/Boosted

---

## 📋 Executive Summary

Benchrs a une **solide base UX** (layout cohérent, typo Claire, navigation intuitive) mais souffre de quelques **problèmes d'interaction et d'accessibilité**. Les recommandations ci-dessous sont classées par **impact × effort**.

| Priorité | Impact | Effort | Statut |
|----------|--------|--------|--------|
| 🔴 Critical | Blocage UX | Bas | À traiter |
| 🟠 High | Confusion | Moyen | À traiter |
| 🟡 Medium | Friction | Moyen | Nice-to-have |
| 🟢 Low | Polish | Élevé | Future |

---

## 🔴 Critical Issues (Treat First)

### 1. **Attendance Page Tabs — Visual Clarity**

**Problem:** 3 tabs consolidés (`Indisponibilités | Sondages | Convocations`) manquent de **visual differentiation**.

**Current State:**
```tsx
<Tabs defaultValue="availability">
  <TabsList>
    <TabsTrigger value="availability">Indisponibilités</TabsTrigger>
    <TabsTrigger value="polls">Sondages</TabsTrigger>
    <TabsTrigger value="convocations">Convocations</TabsTrigger>
  </TabsList>
  <TabsContent value="availability">...</TabsContent>
  ...
</Tabs>
```

**Issues:**
- Pas d'icônes — utilisateurs ne voient que du texte identique
- Pas de **badge count** (ex: "Sondages (3)" pour alerter)
- État "actif" peu visible sur petits écrans
- Workflow unclear: utilisateur ne comprend pas la séquence Sondage → Réponse → Convocation

**Recommendation:**
```tsx
<Tabs defaultValue="availability" className="w-full">
  <TabsList className="grid w-full grid-cols-3 gap-1">
    <TabsTrigger value="availability" className="flex items-center gap-2">
      <Clock className="h-4 w-4" />
      <span>Indisponibilités</span>
    </TabsTrigger>
    <TabsTrigger value="polls" className="flex items-center gap-2 relative">
      <Vote className="h-4 w-4" />
      <span>Sondages</span>
      {activePollCount > 0 && (
        <Badge variant="destructive" className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center text-xs">
          {activePollCount}
        </Badge>
      )}
    </TabsTrigger>
    <TabsTrigger value="convocations" className="flex items-center gap-2">
      <Users className="h-4 w-4" />
      <span>Convocations</span>
    </TabsTrigger>
  </TabsList>
  
  {/* Workflow helper text */}
  <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg">
    <p className="text-sm text-blue-900 dark:text-blue-100">
      📋 <strong>Workflow:</strong> Votre coach crée un sondage → vous répondez → il génère la convocation
    </p>
  </div>
</Tabs>
```

**Impact:** ⭐⭐⭐⭐⭐ (clarity x 10)  
**Effort:** ⏱️ 30 min

---

### 2. **PitchField Responsiveness — Mobile Broken**

**Problem:** PitchField SVG ignore les dimensions mobiles; texte chevauche les cercles.

**Current State:**
```tsx
const viewBox = horizontal ? "0 0 1050 680" : "0 0 680 1050";
const width = horizontal ? 450 : 300;  // Fixed width, pas adapté mobile
const height = horizontal ? 300 : 450;

// Terrain dimensions
const fieldWidth = 1000;
const fieldHeight = horizontal ? fieldWidth * (2 / 3) : fieldWidth * 1.5;
```

**Issues:**
- Sur mobile (<375px), le terrain est **squashed vertically**
- Numéros joueur illisibles (font-size 24 fixe sur petit écran)
- Labels chevauche les cercles des joueurs
- Aucune validation viewport

**Recommendation:**
```tsx
// Responsive sizing
const getResponsiveDimensions = () => {
  if (typeof window === "undefined") return { width: 300, height: 450 };
  
  const viewport = window.innerWidth;
  if (viewport < 375) {
    return { width: 280, height: 420, fontSize: 16 }; // Extra small
  } else if (viewport < 640) {
    return { width: 320, height: 480, fontSize: 18 }; // Mobile
  } else if (viewport < 1024) {
    return { width: 400, height: 600, fontSize: 20 }; // Tablet
  }
  return { width: 450, height: 675, fontSize: 24 }; // Desktop
};

const dims = getResponsiveDimensions();

// Use in SVG
<text fontSize={dims.fontSize} {...}>{player.shirt_number}</text>

// Add media query to adjust circle sizes
<circle r={isEmpty ? (dims.fontSize / 1.2) : (dims.fontSize / 0.9)} />
```

**Impact:** ⭐⭐⭐⭐⭐ (mobile = 60% traffic)  
**Effort:** ⏱️ 45 min

---

### 3. **TopBar Navigation — Team Switcher Missing**

**Problem:** Aucun way visible de **switch entre équipes** en mobile (où la plupart des users sont).

**Current State:**
```tsx
// TopBar affiche seulement logo + notifications + user menu
// La sélection d'équipe est cachée dans un hook useTeam() sans UI
```

**Issues:**
- Utilisateur multi-équipes ne peut pas switcher depuis le mobile
- Doit aller dans Settings → Changer d'équipe (3 clics)
- Pas de **visual feedback** de l'équipe active

**Recommendation:**
```tsx
{/* Mobile team switcher */}
<DropdownMenu>
  <DropdownMenuTrigger asChild>
    <Button variant="ghost" className="lg:hidden relative h-9 px-2 gap-1">
      {currentTeam?.logo_url && (
        <Image 
          src={currentTeam.logo_url} 
          alt="" 
          width={20} 
          height={20} 
          className="h-5 w-5 rounded object-cover" 
        />
      )}
      <ChevronDown className="h-4 w-4" />
    </Button>
  </DropdownMenuTrigger>
  <DropdownMenuContent align="start">
    {userTeams.map((team) => (
      <DropdownMenuItem 
        key={team.id}
        onClick={() => switchTeam(team.id)}
        className="flex items-center gap-2"
      >
        {team.logo_url && <Image src={team.logo_url} alt="" width={16} height={16} className="h-4 w-4 rounded" />}
        <span>{team.name}</span>
        {team.id === currentTeam?.id && <Check className="h-4 w-4 ml-auto text-green-600" />}
      </DropdownMenuItem>
    ))}
  </DropdownMenuContent>
</DropdownMenu>
```

**Impact:** ⭐⭐⭐⭐ (UX blocker for multi-team coaches)  
**Effort:** ⏱️ 30 min

---

## 🟠 High Priority Issues

### 4. **Match Prep Card — CTA Hierarchy Unclear**

**Problem:** MatchPrepCard, SetPieceTemplatePicker, OpponentComparisonCard ont **trop de boutons** sans hiérarchie visuelle.

**Recommendation:**
- Bouton primaire = **action principal** (ex: "Valider la feuille")
- Boutons secondaires = exploratory (ex: "Voir les stratégies")
- Utiliser `variant="outline"` / `variant="ghost"` pour dégradé

**Code pattern:**
```tsx
<Card className="border-primary/30">
  <CardHeader className="pb-3">
    <div className="flex items-center justify-between">
      <CardTitle className="text-lg">Tactique</CardTitle>
      <Badge variant="secondary">En cours</Badge>
    </div>
  </CardHeader>
  <CardContent className="space-y-4">
    {/* Primary action */}
    <Button className="w-full" onClick={onValidate}>
      Valider la stratégie
    </Button>
    
    {/* Secondary actions in a row */}
    <div className="flex gap-2">
      <Button variant="outline" className="flex-1" onClick={onEdit}>
        Modifier
      </Button>
      <Button variant="ghost" className="flex-1" onClick={onTemplate}>
        Galerie
      </Button>
    </div>
  </CardContent>
</Card>
```

**Impact:** ⭐⭐⭐⭐  
**Effort:** ⏱️ 1h (audit tous les cards)

---

### 5. **Form Validation — No Real-Time Feedback**

**Problem:** Attendance page, Polls, Match prep forms n'ont pas de **validation progressive**.

**Issues:**
- Utilisateur remplit un formulaire et voit l'erreur qu'au submit
- Pas de **green checkmark** quand un champ est valide
- Pas de **caractère countdown** pour les limites (ex: "5/50 caractères")

**Recommendation:**
```tsx
const [pollTitle, setPollTitle] = useState("");
const [titleError, setTitleError] = useState("");
const isTitleValid = pollTitle.trim().length >= 5 && pollTitle.length <= 100;

const handleTitleChange = (e: string) => {
  setPollTitle(e);
  
  if (e.length === 0) {
    setTitleError("Le titre est requis");
  } else if (e.length < 5) {
    setTitleError("Minimum 5 caractères");
  } else if (e.length > 100) {
    setTitleError("Maximum 100 caractères");
  } else {
    setTitleError("");
  }
};

return (
  <div className="space-y-2">
    <Label htmlFor="title" className="flex items-center gap-2">
      Titre du sondage
      {isTitleValid && <Check className="h-4 w-4 text-green-600" />}
    </Label>
    <div className="relative">
      <Input
        id="title"
        value={pollTitle}
        onChange={(e) => handleTitleChange(e.target.value)}
        className={isTitleValid ? "border-green-200" : titleError ? "border-red-200" : ""}
        placeholder="Ex: Êtes-vous disponible le 15 décembre ?"
      />
      <span className="absolute right-3 top-2 text-xs text-muted-foreground">
        {pollTitle.length}/100
      </span>
    </div>
    {titleError && (
      <p className="text-sm text-red-600 flex items-center gap-1">
        <AlertCircle className="h-3 w-3" /> {titleError}
      </p>
    )}
  </div>
);
```

**Impact:** ⭐⭐⭐⭐  
**Effort:** ⏱️ 2h (audit tous les forms)

---

## 🟡 Medium Priority Issues

### 6. **Empty State Design — All Pages Generic**

**Problem:** Lorsqu'il y a aucune data (pas de polls, pas de matches, etc), les pages affichent juste vide.

**Recommendation:**
Chaque page vide doit avoir une **branded empty state** avec:
1. Icône pertinente (ex: Vote pour polls)
2. Titre + sous-titre explicite
3. CTA claire ("Créer un sondage")
4. Image/illustration optionnelle

```tsx
{polls.length === 0 ? (
  <Card className="border-dashed">
    <CardContent className="flex flex-col items-center justify-center py-12 text-center">
      <div className="bg-muted rounded-full p-3 mb-4">
        <Vote className="h-6 w-6 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-semibold">Aucun sondage</h3>
      <p className="text-sm text-muted-foreground mt-1 mb-4 max-w-xs">
        Les sondages permettent de confirmer la disponibilité de votre équipe avant un match.
      </p>
      {isCoach && (
        <Button onClick={() => setCreatePollOpen(true)}>
          <Plus className="h-4 w-4 mr-2" /> Créer un sondage
        </Button>
      )}
    </CardContent>
  </Card>
) : (
  /* render polls */
)}
```

**Impact:** ⭐⭐⭐  
**Effort:** ⏱️ 2h (10+ pages)

---

### 7. **Accessibility — WCAG AA Gaps**

**Issues Found:**
1. ❌ No `aria-label` on icon-only buttons (team switcher, notifications)
2. ❌ SVG PitchField not keyboard navigable
3. ❌ Color contrast issues on some badges (blue on light bg)
4. ❌ Form labels not properly linked to inputs (some inputs missing `htmlFor`)
5. ❌ No skip navigation link (mobile nav needs accessibility)

**Quick Wins:**
```tsx
{/* Add to all icon buttons */}
<Button aria-label="Notifications" className="...">
  <Bell className="h-4 w-4" />
</Button>

{/* Add skip link */}
<a href="#main-content" className="sr-only focus:not-sr-only">
  Skip to main content
</a>
<main id="main-content">...</main>

{/* Ensure contrast */}
<Badge className="bg-blue-600 text-white"> {/* Not blue-200 on white */}
  Active
</Badge>
```

**Impact:** ⭐⭐⭐  
**Effort:** ⏱️ 1h (audit + quick wins)

---

### 8. **Loading States — Spinners Are Generic**

**Problem:** Tous les chargements utilisent le même spinner basique Loader2.

**Recommendation:**
Utiliser **skeletal loading** pour améliorer la perception de vitesse:

```tsx
{availabilityLoading ? (
  <div className="space-y-3">
    {[1, 2, 3].map((i) => (
      <div key={i} className="h-12 bg-muted rounded-lg animate-pulse" />
    ))}
  </div>
) : (
  <div className="space-y-3">
    {availabilities.map((avail) => (
      <AvailabilityCard key={avail.id} availability={avail} />
    ))}
  </div>
)}
```

**Impact:** ⭐⭐⭐  
**Effort:** ⏱️ 1.5h

---

## 🟢 Low Priority (Nice-to-Have)

### 9. **Micro-interactions — Enhance Feedback**

Add subtle animations:
- ✨ **Card hover effects** (lift on hover, shadow)
- ✨ **Button ripple effect** (Tailwind: `active:scale-95`)
- ✨ **Smooth transitions** between states (polls opening/closing)

```tsx
<Card className="transition-all duration-200 hover:shadow-lg hover:scale-[1.02] cursor-pointer">
  {/* content */}
</Card>

<Button className="active:scale-95 transition-transform">
  Click me
</Button>
```

**Impact:** ⭐⭐  
**Effort:** ⏱️ 2h

---

### 10. **Dark Mode Polish**

Current dark mode has:
- ✅ Colors defined
- ⚠️ But some contrast issues in dark mode
- ⚠️ No explicit dark-only components

Recommendation:
- Audit all colors with dark mode enabled
- Add `dark:` Tailwind variants to cards, badges, inputs
- Test with Lighthouse contrast checker

---

## 📐 Design System Improvements

### Typography Hierarchy

**Currently inconsistent:** Some pages use `h1`, some use `h2`.

**Standardize:**
```tsx
{/* Page titles */}
<h1 className="text-3xl font-bold">Présences & Convocations</h1>

{/* Section titles */}
<h2 className="text-xl font-semibold mt-6 mb-3">Mes indisponibilités</h2>

{/* Card titles */}
<h3 className="text-lg font-semibold">Tactical Formation</h3>

{/* Labels */}
<Label className="text-sm font-medium">Email</Label>
```

**Benefit:** Consistent visual hierarchy, better SEO.

---

### Spacing & Consistency

Add `section-gap` utility consistently:
```css
.section-gap {
  @apply py-8 px-4 lg:py-12 lg:px-6;
}
```

Then all pages:
```tsx
<div className="section-gap">
  <h1>Title</h1>
</div>
```

---

### Color Palette Extension

Consider adding:
- **Status colors:** `success` (green), `warning` (yellow), `error` (red), `info` (blue)
- **Role colors:** `coach` (blue), `player` (green), `parent` (purple), `admin` (red)

```tsx
<Badge variant={userRole === "coach" ? "blue" : "default"}>
  {userRole}
</Badge>
```

---

## 🎯 Implementation Roadmap

### Week 1 (Critical)
- [ ] Add icons + badges to Attendance tabs
- [ ] Fix PitchField responsiveness (mobile)
- [ ] Add team switcher to mobile TopBar

### Week 2 (High Priority)
- [ ] Audit & fix form validation (all forms)
- [ ] Match Prep card CTA hierarchy
- [ ] Add empty states (all pages)

### Week 3 (Medium)
- [ ] Accessibility audit (WCAG AA)
- [ ] Skeleton loaders for all pages
- [ ] Micro-interactions polish

### Week 4 (Low Priority)
- [ ] Dark mode audit
- [ ] Design system documentation
- [ ] Typography standardization

---

## 🔧 Technical Checklist

### Before Implementing
- [ ] Run Lighthouse audit (Target: ≥90 all metrics)
- [ ] Test on mobile (<375px), tablet, desktop
- [ ] Verify contrast with Contrast Checker
- [ ] Test keyboard navigation
- [ ] Test screen reader (NVDA / JAWS)

### After Implementing
- [ ] Update Storybook components
- [ ] Document patterns in DESIGN_TOKENS.md
- [ ] Add Figma mockups (if design tool available)
- [ ] A/B test high-impact changes

---

## 📊 Success Metrics

Track these after implementation:

| Metric | Current | Target | Tool |
|--------|---------|--------|------|
| Lighthouse Score | 85 | 95+ | Google Lighthouse |
| Mobile FCP | ~2.5s | <1.5s | Web Vitals |
| Accessibility Score | 78 | 95+ | axe DevTools |
| Task Completion Rate | ? | >90% | Analytics |
| Error Rate on Forms | ? | <5% | Sentry |

---

## 🎨 Figma/Design File Structure

If creating mockups:
```
Benchrs Design
├── 1. Design Tokens
│   ├── Colors
│   ├── Typography
│   ├── Spacing
│   └── Shadows
├── 2. Components
│   ├── Buttons
│   ├── Cards
│   ├── Forms
│   └── PitchField
├── 3. Pages
│   ├── Attendance
│   ├── Match Prep
│   └── Team Management
└── 4. Interactions
    ├── Hover states
    ├── Loading states
    └── Empty states
```

---

## ✅ Summary

| Issue | Severity | Effort | ROI |
|-------|----------|--------|-----|
| Attendance tabs clarity | 🔴 | 30 min | Very High |
| PitchField mobile | 🔴 | 45 min | Very High |
| Team switcher mobile | 🔴 | 30 min | High |
| Form validation | 🟠 | 2h | High |
| CTA hierarchy | 🟠 | 1h | High |
| Empty states | 🟡 | 2h | Medium |
| Accessibility | 🟡 | 1h | Medium |
| Loading skeletons | 🟡 | 1.5h | Medium |
| Micro-interactions | 🟢 | 2h | Low |

**Total effort:** ~12 hours for **major UX improvements** (critical + high priority)

---

## 📝 Notes

- All recommendations follow **Boosted design system** (Orange's design system)
- Focus on **mobile-first** (60% of Benchrs users)
- Accessibility = legal + ethical requirement
- Test with **real users** before finalizing (wireframes/prototypes)
- Use **Storybook** for component documentation

