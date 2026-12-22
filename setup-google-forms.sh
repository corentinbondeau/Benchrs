#!/bin/bash

# ============================================
# SCRIPT D'INSTALLATION GOOGLE FORMS + APPS SCRIPT
# ============================================

# Ce script aide à setup la solution complète

echo "╔════════════════════════════════════════════════════════════╗"
echo "║   BENCHRS FEEDBACK - GOOGLE FORMS SETUP HELPER            ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

# ÉTAPE 1
echo "📋 ÉTAPE 1 : Créer le Google Form"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "✅ Actions manuelles :"
echo "   1. Aller sur https://forms.google.com"
echo "   2. Créer un formulaire : 'Benchrs - Feedback Utilisateurs'"
echo "   3. Ajouter une image (logo Benchrs)"
echo "   4. Copier les 23 questions depuis GOOGLE_FORMS_STRUCTURE.json"
echo ""
echo "⚠️  IMPORTANT : Activer les sections conditionnelles !"
echo "    Pour chaque section COACH/JOUEUR/PARENT :"
echo "    → Menu 3-points → Accéder à la section en fonction de..."
echo "    → Q0 == rôle correspondant"
echo ""
read -p "Appuyer sur Entrée quand le formulaire est créé..."

# ÉTAPE 2
echo ""
echo "📊 ÉTAPE 2 : Connecter Google Sheet"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "✅ Actions manuelles :"
echo "   1. Dans le formulaire, aller à 'Réponses'"
echo "   2. Cliquer sur l'icône Google Sheets"
echo "   3. Créer une nouvelle feuille : 'Benchrs_Feedback'"
echo ""
read -p "Appuyer sur Entrée quand la feuille est connectée..."

# ÉTAPE 3
echo ""
echo "🔧 ÉTAPE 3 : Installer Google Apps Script"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "✅ Actions manuelles :"
echo "   1. Ouvrir la Google Sheet 'Benchrs_Feedback'"
echo "   2. Extensions → Apps Script"
echo "   3. Supprimer le code par défaut"
echo "   4. Copier-coller le contenu de GOOGLE_FORMS_SCRIPT.gs"
echo "   5. Sauvegarder (Ctrl+S)"
echo ""
read -p "Appuyer sur Entrée après avoir collé le script..."

# ÉTAPE 4
echo ""
echo "🚀 ÉTAPE 4 : Initialiser les feuilles"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "✅ Actions dans Google Sheet :"
echo "   1. Attendre le rechargement de la page"
echo "   2. Menu : Benchrs Feedback → Initialiser les feuilles"
echo "   3. Vérifier que 'Analytics' et 'Dashboard' sont créés"
echo ""
read -p "Appuyer sur Entrée quand les feuilles sont initialisées..."

# ÉTAPE 5
echo ""
echo "🔗 ÉTAPE 5 : Récupérer le lien du formulaire"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "✅ Actions manuelles :"
echo "   1. Ouvrir le formulaire Google"
echo "   2. Bouton 'Partager' (haut droit)"
echo "   3. Changer à 'Accès à tous' → Copier le lien"
echo ""
echo "Le lien ressemble à :"
echo "https://forms.google.com/d/[FORM_ID]/viewform"
echo ""
read -p "Coller le lien : " FORM_LINK

# ÉTAPE 6
echo ""
echo "📧 ÉTAPE 6 : Préparer la campagne"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "✅ Template email :"
echo ""
cat << 'EOF'
Sujet : Aidez-nous à améliorer Benchrs 🎯

Bonjour,

Nous travaillons à améliorer Benchrs pour mieux répondre à vos besoins.

Pouvez-vous nous prendre 5 minutes pour nous dire :
✅ Ce qui fonctionne bien
❌ Ce qui pourrait être amélioré  
⭐ Vos priorités principales

👉 Remplir le formulaire : [FORM_LINK]

Vos retours sont précieux !

Merci,
L'équipe Benchrs
EOF

echo ""
echo "Remplacer [FORM_LINK] par : $FORM_LINK"
echo ""

# RÉSUMÉ
echo ""
echo "✅ CONFIGURATION TERMINÉE"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "📋 Formulaire   : $FORM_LINK"
echo "📊 Analytics    : https://docs.google.com/spreadsheets/d/[SHEET_ID]/edit#gid=[ANALYTICS_GID]"
echo "📈 Dashboard    : https://docs.google.com/spreadsheets/d/[SHEET_ID]/edit#gid=[DASHBOARD_GID]"
echo ""
echo "🎯 Prochaines étapes :"
echo "   1. Envoyer l'email avec le lien formulaire"
echo "   2. Afficher le QR code dans l'app"
echo "   3. Monitorer le dashboard pendant la collecte"
echo "   4. Analyser les résultats après 1-2 semaines"
echo ""
echo "📚 Documentation : GOOGLE_FORMS_SETUP.md"
echo ""
