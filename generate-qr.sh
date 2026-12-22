#!/bin/bash

# ============================================
# GENERATOR LIEN + QR CODE
# ============================================

if [ -z "$1" ]; then
    echo "Usage: ./generate-qr.sh 'https://forms.google.com/d/[FORM_ID]/viewform'"
    exit 1
fi

FORM_URL="$1"
QR_OUTPUT="benchrs-feedback-qr.png"

echo "📱 Génération du QR Code..."
echo "URL: $FORM_URL"
echo ""

# Générer QR code (nécessite qrencode)
if command -v qrencode &> /dev/null; then
    qrencode -s 10 -o "$QR_OUTPUT" "$FORM_URL"
    echo "✅ QR Code créé : $QR_OUTPUT"
    echo ""
    echo "📌 Utilisation :"
    echo "   • Imprimer et afficher sur les panneaux du club"
    echo "   • Ajouter à l'email de campagne"
    echo "   • Partager dans Discord/WhatsApp du club"
else
    echo "⚠️  qrencode non installé"
    echo "   Installation : sudo apt-get install qrencode"
    echo ""
    echo "🌐 Alternative en ligne :"
    echo "   https://www.qr-code-generator.com/"
    echo "   Coller cette URL : $FORM_URL"
fi

# Générer URL raccourcie (optionnel)
echo ""
echo "🔗 URL complets :"
echo "   • Lien direct : $FORM_URL"
echo "   • Lien raccourci (optional) : https://forms.gle/[SHORT_ID]"
echo ""
echo "Pour créer un lien raccourci Google :"
echo "   1. Dans le formulaire → Partager"
echo "   2. Cliquer sur l'URL → 'Copier le lien court'"
