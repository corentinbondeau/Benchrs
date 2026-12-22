# GitHub Secrets Configuration

Cette CI/CD nécessite les secrets GitHub suivants pour fonctionner correctement.

## Configuration initiale

Accés: **Settings → Secrets and variables → Actions → New repository secret**

## Secrets requis

### Supabase (obligatoire)
- `NEXT_PUBLIC_SUPABASE_URL` — URL du projet Supabase
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Clé anonyme Supabase (public)
- `SUPABASE_SERVICE_ROLE_KEY` — Clé service role Supabase (private)

### Vercel (obligatoire pour deploy)
- `VERCEL_TOKEN` — Token d'authentification Vercel
- `VERCEL_ORG_ID` — Organization ID Vercel
- `VERCEL_PROJECT_ID` — Project ID Vercel

### IA (optionnel, défaut fourni)
- `OLLAMA_URL` — URL du serveur Ollama (défaut: `http://localhost:11434`)
- `AI_MODEL` — Modèle Ollama (défaut: `llama3.1:8b`)

## Récupérer les valeurs

### Supabase
1. Aller sur https://app.supabase.com
2. Sélectionner le projet
3. Settings → API → URLs et Keys

### Vercel
1. Aller sur https://vercel.com/account/settings/tokens
2. Créer un token
3. Settings → Project ID (dans les paramètres du projet)

## Validation

Pour tester la configuration:
```bash
# Lancer les workflows localement
gh workflow run ci.yml --ref main
```

## Environnements (GitHub)

Configurer également les environnements:

**Settings → Environments → New environment**

### staging
- Reviewers (optionnel)
- Secrets spécifiques (optionnel)

### production  
- Reviewers (optionnel, recommandé)
- Secrets spécifiques (optionnel)
- Deployment branches: `production`

## Documentation complète

Voir [GitHub Secrets Docs](https://docs.github.com/en/actions/security-guides/using-secrets-in-github-actions)
