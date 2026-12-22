// ============================================
// BENCHRS FEEDBACK - GOOGLE APPS SCRIPT
// À copier-coller dans Google Apps Script
// ============================================

const RESPONSES_SHEET = "Réponses au formulaire 1";
const ANALYTICS_SHEET = "Analytics";
const DASHBOARD_SHEET = "Dashboard";

// ============================================
// 1. Initialisation au premier lancement
// ============================================

function onOpen(e) {
  const ui = SpreadsheetApp.getUi();
  
  ui.createMenu("📊 Benchrs Feedback")
    .addItem("🚀 Initialiser les feuilles", "setupSheets")
    .addItem("🔄 Rafraîchir Analytics", "refreshAnalytics")
    .addItem("📈 Ouvrir le Dashboard", "openDashboard")
    .addSeparator()
    .addItem("⚙️ Installer les triggers", "installTriggers")
    .addToUi();
}

// ============================================
// 2. Setup initial des feuilles
// ============================================

function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  Logger.log("🔧 Initialisation en cours...");
  
  // Créer Analytics si absent
  if (!ss.getSheetByName(ANALYTICS_SHEET)) {
    ss.insertSheet(ANALYTICS_SHEET);
  }
  
  // Créer Dashboard si absent
  if (!ss.getSheetByName(DASHBOARD_SHEET)) {
    ss.insertSheet(DASHBOARD_SHEET);
  }
  
  // Initialiser les feuilles
  initializeAnalyticsSheet();
  initializeDashboard();
  
  // Rafraîchir les données
  refreshAnalytics();
  
  SpreadsheetApp.getUi().alert("✅ Feuilles initialisées avec succès !");
  Logger.log("✅ Setup terminé");
}

// ============================================
// 3. Initialiser Analytics
// ============================================

function initializeAnalyticsSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(ANALYTICS_SHEET);
  
  // Effacer le contenu existant
  if (sheet.getLastRow() > 0) {
    sheet.getRange(1, 1, sheet.getLastRow(), sheet.getLastColumn()).clearContent();
  }
  
  // Headers
  const headers = [
    "Rôle",
    "Total",
    "Score Moy",
    "Top Besoin 1",
    "Count",
    "Top Besoin 2",
    "Count",
    "Top Besoin 3",
    "Count",
    "Mise à jour"
  ];
  
  sheet.getRange("A1:J1").setValues([headers]);
  sheet.getRange("A1:J1").setFontWeight("bold").setBackground("#4285F4").setFontColor("white");
  sheet.setColumnWidths(1, 10, 150);
  
  Logger.log("✅ Analytics sheet initialisé");
}

// ============================================
// 4. Initialiser Dashboard
// ============================================

function initializeDashboard() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(DASHBOARD_SHEET);
  
  // Effacer le contenu
  if (sheet.getLastRow() > 0) {
    sheet.getRange(1, 1, sheet.getLastRow(), sheet.getLastColumn()).clearContent();
  }
  
  // Title
  sheet.getRange("A1").setValue("📊 DASHBOARD FEEDBACK BENCHRS").setFontSize(18).setFontWeight("bold");
  sheet.getRange("A1").setBackground("#4285F4").setFontColor("white");
  
  // Subtitle
  sheet.getRange("A2").setValue("Mise à jour automatique après chaque réponse").setFontStyle("italic").setFontColor("#666666");
  
  // Summary section
  sheet.getRange("A4").setValue("📈 RÉSUMÉ").setFontWeight("bold").setFontSize(14);
  
  sheet.getRange("A5:B5").setValues([["Métrique", "Valeur"]]);
  sheet.getRange("A5:B5").setBackground("#E8F0FE").setFontWeight("bold");
  
  const summaryData = [
    ["Total Réponses", "=COUNTA(IMPORTRANGE(\"dummy\",\"A:A\"))"],
    ["Satisfaction Moyenne", "=IFERROR(AVERAGE(FILTER('Réponses au formulaire 1'!F:F, 'Réponses au formulaire 1'!F:F<>\"\")),0)"],
    ["Dernière Mise à Jour", "=NOW()"],
    ["", ""],
    ["Répartition par rôle", ""],
    ["Coachs", "=COUNTIF('Réponses au formulaire 1'!B:B,\"🏆*\")"],
    ["Joueurs", "=COUNTIF('Réponses au formulaire 1'!B:B,\"⚽*\")"],
    ["Parents", "=COUNTIF('Réponses au formulaire 1'!B:B,\"👨‍👩‍👧*\")"]
  ];
  
  sheet.getRange("A6:B13").setValues(summaryData);
  
  // Format
  sheet.setColumnWidths(1, 2, 250);
  
  Logger.log("✅ Dashboard initialisé");
}

// ============================================
// 5. Rafraîchir les Analytics
// ============================================

function refreshAnalytics() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const responseSheet = ss.getSheetByName(RESPONSES_SHEET);
  const analyticsSheet = ss.getSheetByName(ANALYTICS_SHEET);
  
  // Vérifier que les données existent
  const data = responseSheet.getDataRange().getValues();
  if (data.length <= 1) {
    Logger.log("⚠️  Aucune réponse pour le moment");
    return;
  }
  
  // Parse headers
  const headers = data[0];
  const roleIndex = findColumnIndex(headers, "Qui êtes-vous ?");
  const satisfactionIndex = findColumnIndex(headers, "Note de satisfaction");
  const prioritiesIndexCoach = findColumnIndex(headers, "TOP 5 priorités (Max 5)");
  
  if (roleIndex === -1 || satisfactionIndex === -1) {
    Logger.log("❌ Colonnes non trouvées. Vérifier les en-têtes.");
    return;
  }
  
  // Rôles
  const roles = [
    "🏆 Entraîneur / Coach",
    "⚽ Joueur",
    "👨‍👩‍👧 Parent d'un joueur"
  ];
  
  let rowNum = 2;
  
  // Calculer stats par rôle
  for (const role of roles) {
    const roleData = data.filter((row, i) => i > 0 && row[roleIndex] === role);
    
    if (roleData.length === 0) {
      continue; // Passer si pas de données
    }
    
    // Count
    const count = roleData.length;
    
    // Average satisfaction
    const avgSatisfaction = roleData.reduce((sum, row) => {
      const val = parseFloat(row[satisfactionIndex]);
      return sum + (isNaN(val) ? 0 : val);
    }, 0) / count;
    
    // Count priorities
    const priorityCount = {};
    roleData.forEach(row => {
      // Les colonnes vont varier selon le formulaire
      // Chercher toutes les colonnes avec "priorit"
      headers.forEach((header, idx) => {
        if (header.toLowerCase().includes("priorit") && row[idx]) {
          const items = row[idx].split(",").map(p => p.trim());
          items.forEach(item => {
            if (item) {
              priorityCount[item] = (priorityCount[item] || 0) + 1;
            }
          });
        }
      });
    });
    
    // Top 3 priorities
    const sortedPriorities = Object.entries(priorityCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
    
    // Build row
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
    
    // Write to sheet
    analyticsSheet.getRange(rowNum, 1, 1, values.length).setValues([values]);
    rowNum++;
  }
  
  // Format
  analyticsSheet.autoResizeColumns(1, 10);
  
  Logger.log("✅ Analytics mises à jour");
}

// ============================================
// 6. Utility : Trouver index d'une colonne
// ============================================

function findColumnIndex(headers, keyword) {
  for (let i = 0; i < headers.length; i++) {
    if (headers[i].toLowerCase().includes(keyword.toLowerCase())) {
      return i;
    }
  }
  return -1;
}

// ============================================
// 7. Trigger : Exécuté après soumission
// ============================================

function onFormSubmit(e) {
  Logger.log("📝 Formulaire soumis");
  
  // Petit délai pour s'assurer que les données sont écrites
  Utilities.sleep(1000);
  
  // Rafraîchir Analytics
  refreshAnalytics();
  
  Logger.log("✅ Analytics mises à jour après soumission");
}

// ============================================
// 8. Installer les triggers
// ============================================

function installTriggers() {
  // Supprimer les anciens triggers
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(trigger => {
    if (trigger.getHandlerFunction() === "onFormSubmit") {
      ScriptApp.deleteTrigger(trigger);
    }
  });
  
  // Créer nouveau trigger
  try {
    // Trouver le formulaire associé
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const responseSheet = ss.getSheetByName(RESPONSES_SHEET);
    
    // Si la feuille est créée depuis un formulaire, elle a un ID
    // On crée un trigger sur la modification de feuille
    ScriptApp.newTrigger("onFormSubmit")
      .forSpreadsheet(ss)
      .onChange()
      .create();
    
    SpreadsheetApp.getUi().alert("✅ Triggers installés !");
    Logger.log("✅ Triggers installés");
  } catch (err) {
    Logger.log("⚠️ Erreur lors de l'installation des triggers: " + err);
    SpreadsheetApp.getUi().alert("⚠️ Vérifiez que le formulaire est connecté à cette feuille");
  }
}

// ============================================
// 9. Ouvrir le Dashboard
// ============================================

function openDashboard() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const dashboard = ss.getSheetByName(DASHBOARD_SHEET);
  
  if (dashboard) {
    ss.setActiveSheet(dashboard);
    Logger.log("✅ Dashboard affiché");
  } else {
    Logger.log("❌ Feuille Dashboard non trouvée");
  }
}

// ============================================
// 10. Test manual
// ============================================

function testScript() {
  Logger.log("🧪 Test du script...");
  
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const responseSheet = ss.getSheetByName(RESPONSES_SHEET);
  
  if (!responseSheet) {
    Logger.log("❌ Feuille Réponses non trouvée");
    return;
  }
  
  const data = responseSheet.getDataRange().getValues();
  Logger.log("📊 Nombre de réponses: " + (data.length - 1));
  Logger.log("📋 En-têtes: " + data[0].join(" | "));
  
  refreshAnalytics();
  
  Logger.log("✅ Test terminé");
}
