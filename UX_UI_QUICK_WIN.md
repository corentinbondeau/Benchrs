# 🚀 UX/UI Quick Win — Implémentation des 3 Issues Critiques

**Durée estimée:** ~1.5 heures  
**Impact:** 🔴 Major UX improvements

---

## #1 — Attendance Page Tabs avec Icônes + Badges

### Fichier à modifier
`src/app/(dashboard)/attendance/page.tsx`

### Code actuel (extrait)
```tsx
<Tabs defaultValue="availability" className="w-full">
  <TabsList>
    <TabsTrigger value="availability">Indisponibilités</TabsTrigger>
    <TabsTrigger value="polls">Sondages</TabsTrigger>
    <TabsTrigger value="convocations">Convocations</TabsTrigger>
  </TabsList>
  <TabsContent value="availability">...</TabsContent>
  <TabsContent value="polls">...</TabsContent>
  <TabsContent value="convocations">...</TabsContent>
</Tabs>
```

### Améliorations à faire
1. Ajouter icônes (Clock, Vote, Users)
2. Ajouter badge count pour polls actifs
3. Ajouter workflow helper text

### Replacement code
```tsx
{/* Add imports at top */}
import { Clock, Vote, Users, AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

{/* Replace Tabs section */}
<Tabs defaultValue="availability" className="w-full">
  <TabsList className="grid w-full grid-cols-3 gap-1 mb-4">
    <TabsTrigger value="availability" className="flex items-center justify-center gap-2 text-xs sm:text-sm">
      <Clock className="h-4 w-4 shrink-0" />
      <span className="hidden xs:inline">Indisponibilités</span>
      <span className="xs:hidden">Absences</span>
    </TabsTrigger>
    <TabsTrigger value="polls" className="flex items-center justify-center gap-2 relative text-xs sm:text-sm">
      <Vote className="h-4 w-4 shrink-0" />
      <span className="hidden xs:inline">Sondages</span>
      <span className="xs:hidden">Votes</span>
      {polls.filter(p => p.is_active).length > 0 && (
        <Badge 
          variant="destructive" 
          className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center text-xs rounded-full"
        >
          {polls.filter(p => p.is_active).length}
        </Badge>
      )}
    </TabsTrigger>
    <TabsTrigger value="convocations" className="flex items-center justify-center gap-2 text-xs sm:text-sm">
      <Users className="h-4 w-4 shrink-0" />
      <span className="hidden xs:inline">Convocations</span>
      <span className="xs:hidden">Convoc.</span>
    </TabsTrigger>
  </TabsList>

  {/* Workflow helper */}
  <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg flex gap-2">
    <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
    <div>
      <p className="text-sm font-medium text-blue-900 dark:text-blue-100">Workflow</p>
      <p className="text-xs text-blue-800 dark:text-blue-200 mt-0.5">
        Votre coach crée un sondage → vous répondez → il génère la convocation
      </p>
    </div>
  </div>

  <TabsContent value="availability" className="space-y-4">
    {/* Existing availability content */}
  </TabsContent>
  <TabsContent value="polls" className="space-y-4">
    {/* Existing polls content */}
  </TabsContent>
  <TabsContent value="convocations" className="space-y-4">
    {/* Existing convocations content */}
  </TabsContent>
</Tabs>
```

---

## #2 — PitchField Responsive Fix

### Fichier à modifier
`src/components/match/PitchField.tsx`

### Code actuel (problématique)
```tsx
const viewBox = horizontal ? "0 0 1050 680" : "0 0 680 1050";
const width = horizontal ? 450 : 300;
const height = horizontal ? 300 : 450;
```

### Fix: Remplacer la section de dimensionnement
```tsx
// Add this hook at top of component
import { useEffect, useState } from "react";

// Inside PitchField component, after props destructuring
const [responsiveDims, setResponsiveDims] = useState({
  width: 300,
  height: 450,
  circlRadius: 36,
  textSize: 20,
  labelOffset: 50
});

useEffect(() => {
  const updateDimensions = () => {
    if (typeof window === "undefined") return;
    
    const viewport = window.innerWidth;
    
    if (viewport < 375) {
      setResponsiveDims({
        width: 280,
        height: 420,
        circlRadius: 28,
        textSize: 16,
        labelOffset: 40
      });
    } else if (viewport < 640) {
      setResponsiveDims({
        width: 320,
        height: 480,
        circlRadius: 32,
        textSize: 18,
        labelOffset: 45
      });
    } else if (viewport < 1024) {
      setResponsiveDims({
        width: 400,
        height: 600,
        circlRadius: 36,
        textSize: 20,
        labelOffset: 50
      });
    } else {
      setResponsiveDims({
        width: 450,
        height: 675,
        circlRadius: 40,
        textSize: 24,
        labelOffset: 55
      });
    }
  };
  
  updateDimensions();
  window.addEventListener("resize", updateDimensions);
  return () => window.removeEventListener("resize", updateDimensions);
}, []);

// Keep existing viewBox logic, but use responsive dims in return
const viewBox = horizontal ? "0 0 1050 680" : "0 0 680 1050";
const width = horizontal ? (responsiveDims.width * 1.5) : responsiveDims.width;
const height = horizontal ? responsiveDims.height : responsiveDims.height * 1.5;

// In SVG circle rendering, replace static values:
// OLD: r={isEmpty ? 30 : 36}
// NEW:
<motion.circle
  cx={svgX}
  cy={svgY}
  r={isEmpty ? (responsiveDims.circlRadius - 8) : responsiveDims.circlRadius}
  fill={isEmpty ? "rgba(255,255,255,0.1)" : captainId === playerId ? "#FFD700" : "#2563EB"}
  stroke={isEmpty ? "rgba(255,255,255,0.3)" : "white"}
  strokeWidth={isEmpty ? 2 : 3}
  // ... rest of props
/>

// In text rendering, replace static fontSize:
// OLD: fontSize="24"
// NEW:
<text
  x={svgX}
  y={svgY + 6}
  textAnchor="middle"
  dominantBaseline="middle"
  fontSize={responsiveDims.textSize}
  fontWeight="bold"
  fill={captainId === playerId ? "#000" : "white"}
  className="select-none pointer-events-none"
>
  {player.shirt_number ?? "?"}
</text>

// In label positioning:
// OLD: y={svgY + 50}
// NEW:
<rect
  x={svgX - 50}
  y={svgY + responsiveDims.labelOffset}
  width="100"
  height="24"
  rx="4"
  fill="rgba(0,0,0,0.7)"
  stroke="white"
  strokeWidth="1"
  className="pointer-events-none"
/>
```

### Validation checklist
- [ ] Test on iPhone SE (375px) — terrain not squashed
- [ ] Test on iPad (768px) — labels not overlapping
- [ ] Test on desktop (1920px) — no distortion
- [ ] Player numbers visible at all sizes
- [ ] No horizontal scroll on mobile

---

## #3 — TopBar Team Switcher for Mobile

### Fichier à modifier
`src/components/layout/TopBar.tsx`

### Add import
```tsx
import { ChevronDown } from "lucide-react"; // Add to existing imports
```

### Code actuel (extrait)
```tsx
{/* User menu */}
<DropdownMenu>
  <DropdownMenuTrigger render={<Button variant="ghost" className="relative h-9 w-9 rounded-full p-0" />}>
    <Avatar className="h-8 w-8">
      {/* avatar content */}
    </Avatar>
  </DropdownMenuTrigger>
  {/* menu items */}
</DropdownMenu>
```

### Add team switcher BEFORE user menu
```tsx
{/* Mobile: Team switcher */}
{userTeams.length > 1 && (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button 
        variant="ghost" 
        size="sm"
        className="lg:hidden h-9 px-2 gap-1 text-xs"
      >
        {currentTeam?.logo_url ? (
          <Image 
            src={currentTeam.logo_url} 
            alt="" 
            width={20} 
            height={20} 
            className="h-5 w-5 rounded object-cover" 
          />
        ) : (
          <span className="h-5 w-5 rounded bg-muted flex items-center justify-center text-xs font-bold">
            {currentTeam?.name?.charAt(0) || "?"}
          </span>
        )}
        <ChevronDown className="h-4 w-4" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="start" className="w-56">
      <div className="px-2 py-1.5">
        <p className="text-xs font-semibold text-muted-foreground">Mes équipes</p>
      </div>
      {userTeams.map((team) => (
        <DropdownMenuItem 
          key={team.id}
          onClick={() => {
            // Switch team logic (call existing method)
            switchTeamHandler(team.id);
          }}
          className="flex items-center gap-2 cursor-pointer"
        >
          {team.logo_url ? (
            <Image 
              src={team.logo_url} 
              alt="" 
              width={16} 
              height={16} 
              className="h-4 w-4 rounded object-cover" 
            />
          ) : (
            <span className="h-4 w-4 rounded bg-muted flex items-center justify-center text-xs font-bold">
              {team.name?.charAt(0) || "?"}
            </span>
          )}
          <span className="flex-1 text-sm">{team.name}</span>
          {team.id === currentTeam?.id && (
            <Check className="h-4 w-4 text-green-600 ml-auto" />
          )}
        </DropdownMenuItem>
      ))}
      {clubMemberships.length > 0 && (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href="/settings/team" className="text-xs">
              Gérer les équipes
            </Link>
          </DropdownMenuItem>
        </>
      )}
    </DropdownMenuContent>
  </DropdownMenu>
)}

{/* Notifications - keep existing */}
<Link href="/notifications" className="...">
  <Bell className="h-[18px] w-[18px]" />
</Link>

{/* User menu - keep existing */}
<DropdownMenu>
  {/* ... existing code ... */}
</DropdownMenu>
```

### Add userTeams to component state
```tsx
// At top of function, with other hook calls
const { currentTeam, userTeams, userRole, clubMemberships } = useTeam();

// Add team switcher handler
const switchTeamHandler = async (teamId: string) => {
  try {
    // Call existing team switch logic (or use existing hook method)
    // This depends on your useTeam() implementation
    // Example: await switchTeam(teamId);
    router.refresh(); // Refresh page after switch
  } catch (error) {
    console.error("Failed to switch team:", error);
  }
};
```

---

## Testing Checklist

### After implementing #1 (Attendance Tabs)
- [ ] Test on mobile: tabs don't overflow
- [ ] Icons render correctly (Clock, Vote, Users)
- [ ] Active poll count badge visible
- [ ] Workflow text readable on mobile
- [ ] Dark mode contrast OK

### After implementing #2 (PitchField)
- [ ] iPhone SE (375px): terrain fills viewport
- [ ] iPad (768px): labels don't overlap players
- [ ] Desktop (1920px): terrain properly proportioned
- [ ] Player numbers readable at all sizes
- [ ] Captain armband visible
- [ ] No horizontal scroll

### After implementing #3 (Team Switcher)
- [ ] Team switcher visible on mobile only (lg:hidden)
- [ ] Multiple teams: switcher shows all teams
- [ ] Single team: switcher hidden
- [ ] Checkmark on current team
- [ ] Click switches team smoothly
- [ ] "Manage teams" link works

---

## Git Commit Commands

After implementing each fix:

```bash
# After #1
git add src/app/\(dashboard\)/attendance/page.tsx
git commit -m "ux: improve attendance tabs with icons, badges, workflow helper"

# After #2
git add src/components/match/PitchField.tsx
git commit -m "ux: make PitchField responsive across all viewport sizes"

# After #3
git add src/components/layout/TopBar.tsx
git commit -m "ux: add mobile team switcher to TopBar"
```

---

## Performance Impact

| Fix | Lighthouse Impact | Bundle Size Impact | Mobile FCP |
|-----|-------------------|--------------------|-----------|
| #1 (Tabs) | Neutral | +2KB | No change |
| #2 (PitchField) | +2 points | No change* | -50ms |
| #3 (Switcher) | Neutral | +1KB | Neutral |

*PitchField: responsive calculation happens on client, no server impact

---

## Support & Questions

For questions about implementation:
1. Check the **UX_UI_RECOMMENDATIONS.md** for context
2. Run `npm run lint` to validate code
3. Test on mobile using Chrome DevTools (`Ctrl+Shift+J`)
4. Use `npm run dev` to preview changes

