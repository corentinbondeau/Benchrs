# 📋 Setup Google Forms + Google Apps Script pour Benchrs Feedback

## 🎯 Vue d'ensemble

Système de feedback **100% Google** avec :
- ✅ **Google Form** : Formulaire public avec sections conditionnelles par rôle
- ✅ **Google Sheet** : Stockage automatique des réponses
- ✅ **Google Apps Script** : Logique + Dashboard dynamique + Graphiques
- ✅ **Partage public** : Lien simple à diffuser

---

## 📝 ÉTAPE 1 : Créer le Google Form

### Créer le formulaire de base

1. Aller sur [forms.google.com](https://forms.google.com)
2. Créer un nouveau formulaire : **"Benchrs - Feedback Utilisateurs"**
3. Ajouter une **image** (utiliser logo Benchrs)
4. Description : "Aidez-nous à améliorer Benchrs en 5 minutes ! 🎯"

---

## 📋 STRUCTURE DU FORMULAIRE

### **Section 0 : Question de branchement**

**Q0 : Qui êtes-vous ? (Obligatoire)**
- Type : **Choix multiples**
- Options :
  - 🏆 Entraîneur / Coach
  - ⚽ Joueur
  - 👨‍👩‍👧 Parent d'un joueur

> **Activer "Accéder à la section en fonction de la réponse"**

---

### **SECTION 1 : QUESTIONS COMMUNES (Tous)**

**Q1 : Nom de votre club ? (Obligatoire)**
- Type : Texte court
- Placeholder : "ex: FC Montsouris"

**Q2 : Votre email (optionnel)**
- Type : Texte court
- Placeholder : "vous@exemple.com"

**Q3 : Votre téléphone (optionnel)**
- Type : Texte court
- Placeholder : "+33 6 12 34 56 78"

**Q4 : Depuis combien d'années ? (optionnel)**
- Type : Texte court (numérique)
- Placeholder : "ex: 5"

**Q5 : Note de satisfaction 1-10 (Obligatoire)**
- Type : **Curseur** (1-10)
- Min label : "Très insatisfait"
- Max label : "Très satisfait"

---

### **SECTION 2 : COACH** 
(Affichée seulement si Q0 = "Entraîneur/Coach")

**Q6 : Vos TOP 5 priorités (Max 5) (Obligatoire)**
- Type : **Coches** (checkboxes)
- Options :
  - [ ] Convocations et présences simplifiées
  - [ ] Suivi des blessures en temps réel
  - [ ] Feuille de match et tactique pré-match
  - [ ] Génération fiches d'entraînement (IA)
  - [ ] Statistiques et analyse par joueur
  - [ ] Communication rapide équipe + parents
  - [ ] Gestion compositions et remplaçants
  - [ ] Suivi VMA/VMI et préparation physique
  - [ ] Synchronisation calendrier compétitions
  - [ ] Gestion matériel et équipements

**Q7 : Fonctionnalités manquantes (Optionnel)**
- Type : **Coches** (checkboxes)
- Options :
  - [ ] Meilleure interface mobile
  - [ ] Notifications plus claires
  - [ ] Intégration calendrier externe
  - [ ] Video analytics
  - [ ] Prédiction de lineup
  - [ ] Comparaison avec autres clubs
  - [ ] Rapports automatiques
  - [ ] API pour intégrations
  - [ ] Application native
  - [ ] Support mode offline

**Q8 : Ce qui fonctionne bien (Optionnel)**
- Type : Paragraphe (texte long)
- Placeholder : "Parlez-nous de ce qui vous plaît..."

**Q9 : Ce qui pourrait être amélioré (Optionnel)**
- Type : Paragraphe (texte long)
- Placeholder : "Suggestions, bugs rencontrés..."

---

### **SECTION 3 : JOUEUR**
(Affichée seulement si Q0 = "Joueur")

**Q6 : Vos TOP 5 priorités (Max 5) (Obligatoire)**
- Type : **Coches** (checkboxes)
- Options :
  - [ ] Calendrier clair et notifications
  - [ ] Suivi de mes statistiques personnelles
  - [ ] Défis hebdomadaires et gamification
  - [ ] Communication avec l'équipe
  - [ ] Localisation du terrain et GPS
  - [ ] Covoiturage et organisation logistique
  - [ ] Stats comparatives dans l'équipe
  - [ ] Suivi VMA/VMI personnalisé
  - [ ] Galerie photos et vidéos
  - [ ] Feed social de l'équipe

**Q7 : Fonctionnalités manquantes (Optionnel)**
- Type : **Coches** (checkboxes)
- Options :
  - [ ] Meilleure interface mobile
  - [ ] Notifications plus claires
  - [ ] Intégration calendrier externe
  - [ ] Video analytics
  - [ ] Prédiction de lineup
  - [ ] Comparaison avec autres clubs
  - [ ] Rapports automatiques
  - [ ] API pour intégrations
  - [ ] Application native
  - [ ] Support mode offline

**Q8 : Ce qui fonctionne bien (Optionnel)**
- Type : Paragraphe
- Placeholder : "Parlez-nous de ce qui vous plaît..."

**Q9 : Ce qui pourrait être amélioré (Optionnel)**
- Type : Paragraphe
- Placeholder : "Suggestions, bugs rencontrés..."

---

### **SECTION 4 : PARENT**
(Affichée seulement si Q0 = "Parent d'un joueur")

**Q6 : Vos TOP 5 priorités (Max 5) (Obligatoire)**
- Type : **Coches** (checkboxes)
- Options :
  - [ ] Calendrier simple et lisible
  - [ ] Notifications de convocation
  - [ ] Suivi des stats de mon enfant
  - [ ] Localisation du terrain (GPS)
  - [ ] Covoiturage et organisation du transport
  - [ ] Contact d'urgence du coach
  - [ ] Galerie photos de mon enfant
  - [ ] Annonces du club
  - [ ] Export calendrier (Google/Outlook)
  - [ ] Alertes si blessure ou absence

**Q7 : Fonctionnalités manquantes (Optionnel)**
- Type : **Coches** (checkboxes)
- Options :
  - [ ] Meilleure interface mobile
  - [ ] Notifications plus claires
  - [ ] Intégration calendrier externe
  - [ ] Video analytics
  - [ ] Prédiction de lineup
  - [ ] Comparaison avec autres clubs
  - [ ] Rapports automatiques
  - [ ] API pour intégrations
  - [ ] Application native
  - [ ] Support mode offline

**Q8 : Ce qui fonctionne bien (Optionnel)**
- Type : Paragraphe
- Placeholder : "Parlez-nous de ce qui vous plaît..."

**Q9 : Ce qui pourrait être amélioré (Optionnel)**
- Type : Paragraphe
- Placeholder : "Suggestions, bugs rencontrés..."

---

## ✅ Message de confirmation

**Titre :** "Merci ! 🎉"
**Message :** "Votre avis a été enregistré. Nous utiliserons vos suggestions pour améliorer Benchrs !"

---

## 🔗 ÉTAPE 2 : Connecter Google Sheet

1. Dans le formulaire, cliquer sur **"Réponses"** (onglet)
2. Cliquer sur l'icône Google Sheets
3. Créer une **nouvelle feuille** : `Benchrs_Feedback`
4. Les réponses se remplissent automatiquement

---

## 🔧 ÉTAPE 3 : Google Apps Script

### Ouvrir l'Apps Script

1. Ouvrir la **Google Sheet** `Benchrs_Feedback`
2. Menu : **Extensions** → **Apps Script**
3. Supprimer le code par défaut
4. Copier-coller le script ci-dessous

---

## 📄 SCRIPT GOOGLE APPS (À copier-coller)

```javascript
// ============================================
// BENCHRS FEEDBACK - GOOGLE APPS SCRIPT
// ============================================

const RESPONSES_SHEET = "Réponses au formulaire 1";
const ANALYTICS_SHEET = "Analytics";
const DASHBOARD_SHEET = "Dashboard";

// ============================================
// 1. Créer les feuilles si elles n'existent pas
// ============================================

function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  // Vérifier si Analytics existe
  if (!ss.getSheetByName(ANALYTICS_SHEET)) {
    ss.insertSheet(ANALYTICS_SHEET);
  }
  
  // Vérifier si Dashboard existe
  if (!ss.getSheetByName(DASHBOARD_SHEET)) {
    ss.insertSheet(DASHBOARD_SHEET);
  }
  
  // Initialiser Analytics
  initializeAnalyticsSheet();
  // Initialiser Dashboard
  initializeDashboard();
  
  Logger.log("✅ Feuilles initialisées");
}

// ============================================
// 2. Initialiser la feuille Analytics
// ============================================

function initializeAnalyticsSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(ANALYTICS_SHEET);
  
  // Effacer le contenu
  sheet.clearContents();
  
  // Headers
  sheet.getRange("A1:L1").setValues([[
    "Rôle",
    "Total",
    "Score Moy",
    "Top Besoin 1",
    "Count 1",
    "Top Besoin 2",
    "Count 2",
    "Top Besoin 3",
    "Count 3",
    "Dernière mise à jour",
    "Total Réponses",
    "Satisfaction Moy"
  ]]);
  
  sheet.getRange("A1:L1").setFontWeight("bold").setBackground("#4285F4").setFontColor("white");
  
  refreshAnalytics();
}

// ============================================
// 3. Rafraîchir les Analytics
// ============================================

function refreshAnalytics() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const responseSheet = ss.getSheetByName(RESPONSES_SHEET);
  const analyticsSheet = ss.getSheetByName(ANALYTICS_SHEET);
  
  const data = responseSheet.getDataRange().getValues();
  if (data.length <= 1) return; // Pas de données
  
  // Headers : Timestamp, Role, Club, Email, Phone, Years, Satisfaction, Priorities, Missing Features, Positive, Improvement
  const headers = data[0];
  const roleIndex = headers.indexOf("Qui êtes-vous ?");
  const satisfactionIndex = headers.indexOf("Note de satisfaction 1-10");
  const prioritiesIndex = headers.indexOf("Vos TOP 5 priorités");
  
  // Calculer les stats par rôle
  const roles = ["🏆 Entraîneur / Coach", "⚽ Joueur", "👨‍👩‍👧 Parent d'un joueur"];
  let rowNum = 2;
  
  for (const role of roles) {
    const roleData = data.filter((row, i) => i > 0 && row[roleIndex] === role);
    
    if (roleData.length === 0) continue;
    
    // Count by role
    const count = roleData.length;
    
    // Average satisfaction
    const avgSatisfaction = roleData.reduce((sum, row) => sum + (parseInt(row[satisfactionIndex]) || 0), 0) / count;
    
    // Count priorities
    const priorityCount = {};
    roleData.forEach(row => {
      const priorities = row[prioritiesIndex];
      if (priorities) {
        const items = priorities.split(",").map(p => p.trim());
        items.forEach(item => {
          priorityCount[item] = (priorityCount[item] || 0) + 1;
        });
      }
    });
    
    // Top 3 priorities
    const sortedPriorities = Object.entries(priorityCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
    
    // Write to sheet
    const values = [role, count, Math.round(avgSatisfaction * 10) / 10];
    for (let i = 0; i < 3; i++) {
      if (sortedPriorities[i]) {
        values.push(sortedPriorities[i][0]);
        values.push(sortedPriorities[i][1]);
      } else {
        values.push("");
        values.push("");
      }
    }
    
    values.push(new Date().toLocaleString('fr-FR'));
    
    analyticsSheet.getRange(rowNum, 1, 1, values.length).setValues([values]);
    rowNum++;
  }
  
  // Global stats
  const totalResponses = data.length - 1;
  const avgSatisfactionGlobal = data.slice(1).reduce((sum, row) => sum + (parseInt(row[satisfactionIndex]) || 0), 0) / totalResponses;
  
  analyticsSheet.getRange("K2").setValue(totalResponses);
  analyticsSheet.getRange("L2").setValue(Math.round(avgSatisfactionGlobal * 10) / 10);
  
  // Format
  analyticsSheet.autoResizeColumns(1, 12);
  
  Logger.log("✅ Analytics mises à jour");
}

// ============================================
// 4. Initialiser le Dashboard
// ============================================

function initializeDashboard() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(DASHBOARD_SHEET);
  
  sheet.clearContents();
  
  // Title
  sheet.getRange("A1").setValue("📊 DASHBOARD FEEDBACK BENCHRS").setFontSize(18).setFontWeight("bold");
  
  // Instructions
  sheet.getRange("A3").setValue("Mise à jour automatique après chaque réponse");
  
  // Summary stats
  sheet.getRange("A5:B5").setValues([["Metrique", "Valeur"]]).setFontWeight("bold").setBackground("#4285F4").setFontColor("white");
  
  sheet.getRange("A6:B8").setValues([
    ["Total Réponses", "=Analytics!K2"],
    ["Satisfaction Moyenne", "=Analytics!L2"],
    ["Mise à jour", "=Analytics!J2"]
  ]);
  
  // Format
  sheet.autoResizeColumns(1, 2);
  
  Logger.log("✅ Dashboard initialisé");
}

// ============================================
// 5. Trigger au changement (optionnel)
// ============================================

function onFormSubmit(e) {
  Logger.log("📝 Formulaire soumis");
  refreshAnalytics();
  Logger.log("✅ Analytics mises à jour");
}

// ============================================
// 6. Menu personnalisé
// ============================================

function onOpen(e) {
  const ui = SpreadsheetApp.getUi();
  
  ui.createMenu("📊 Benchrs Feedback")
    .addItem("🚀 Initialiser les feuilles", "setupSheets")
    .addItem("🔄 Rafraîchir Analytics", "refreshAnalytics")
    .addItem("📈 Ouvrir le Dashboard", "openDashboard")
    .addToUi();
}

function openDashboard() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const dashboard = ss.getSheetByName(DASHBOARD_SHEET);
  ss.setActiveSheet(dashboard);
  Logger.log("✅ Dashboard affiché");
}

// ============================================
// 7. Installer les triggers
// ============================================

function installTriggers() {
  // Supprimer les anciens triggers
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(trigger => ScriptApp.deleteTrigger(trigger));
  
  // Créer nouveau trigger
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const formId = ss.getFormUrl().split('/')[5];
  const form = FormApp.openById(formId);
  
  ScriptApp.newTrigger("onFormSubmit")
    .forForm(form)
    .onFormSubmit()
    .create();
  
  Logger.log("✅ Triggers installés");
}
```

---

## 🚀 Installation du Script

1. **Coller le code** dans l'Apps Script
2. Sauvegarder (Ctrl+S)
3. Menu : **Benchrs Feedback** → **Initialiser les feuilles**
4. Menu : **Benchrs Feedback** → **Installer les triggers** (optionnel)

---

## 📱 Partager le formulaire

1. Ouvrir le formulaire Google
2. Bouton **"Partager"** (en haut à droite)
3. Copier le lien : **https://forms.google.com/d/...**
4. Partager via :
   - 📧 Email
   - 🔗 Lien public (Page publique Benchrs)
   - 📱 QR Code (générer automatiquement)
   - 🔘 Bouton dans l'app Benchrs

---

## 📊 Résultats

### **Google Sheet - Feuille "Analytics"**
Montre automatiquement :
- Total réponses par rôle
- Score de satisfaction moyen
- Top 3 priorités par rôle + count

### **Google Sheet - Feuille "Dashboard"**
Résumé exécutif :
- Total réponses
- Satisfaction moyenne globale
- Dernière mise à jour

### **Google Form - Réponses**
Toutes les réponses brutes disponibles à l'export (CSV)

---

## 🎯 Avantages de cette approche

✅ **100% Google** (zéro maintenance)
✅ **Sections conditionnelles** (questions ciblées par rôle)
✅ **Analytics automatiques** (mise à jour en temps réel)
✅ **Lien public simple** (facile à partager)
✅ **Dashboard intégré** (voir les trends)
✅ **Export CSV** (analyse avancée si besoin)
✅ **Collaboratif** (plusieurs éditeurs possibles)

---

## 🔗 Lien à diffuser

**Public link :**
```
https://forms.google.com/d/[FORM_ID]/viewform
```

Remplace `[FORM_ID]` par l'ID réel du formulaire (visible dans l'URL du formulaire)

---

## 📧 Template Email de Campagne

**Sujet :** Aidez-nous à améliorer Benchrs 🎯

**Corps :**

```
Bonjour,

Nous travaillons à améliorer Benchrs pour mieux répondre à vos besoins.

Pouvez-vous nous prendre 5 minutes pour nous dire :
✅ Ce qui fonctionne bien
❌ Ce qui pourrait être amélioré
⭐ Vos priorités principales

👉 Remplir le formulaire : [LIEN_FORMULAIRE]

Vos retours sont précieux !

Merci,
L'équipe Benchrs
```

---

## 📌 Checklist

- [ ] Créer le Google Form
- [ ] Configurer les sections conditionnelles
- [ ] Connecter à Google Sheet
- [ ] Copier-coller le script Apps Script
- [ ] Exécuter "Initialiser les feuilles"
- [ ] Tester avec une réponse test
- [ ] Vérifier que Analytics se mettent à jour
- [ ] Partager le lien formulaire
- [ ] Monitorer le Dashboard
