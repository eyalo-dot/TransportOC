# Transport Analyzer

Application web d'analyse de factures transport/logistique : import CSV, détection d'anomalies, moteur d'économies, recommandations IA, exports Excel/CSV/PDF.

- **Stack** : Vite + React 18 + TypeScript + Material UI + Recharts + PapaParse + SheetJS + jsPDF
- **100 % client-side** — aucun backend, vos données ne sortent jamais du navigateur.

---

## Authentification

L'accès à l'application est protégé par mot de passe.

| Champ        | Valeur            |
| ------------ | ----------------- |
| Identifiant  | `Transport_OPH`   |
| Mot de passe | `Ophtalmic1986`   |

La session reste ouverte tant que l'utilisateur ne clique pas sur **Déconnexion** (icône dans le header).

⚠️ **Sécurité** : ces credentials sont en clair dans le bundle JavaScript — protection *logique* uniquement pour bloquer un accès direct à l'URL. Pour une vraie sécurité en production, placer l'application derrière un mécanisme d'authentification HTTP côté serveur :

- **nginx Basic Auth** : `htpasswd -c /etc/nginx/.htpasswd Transport_OPH` + `auth_basic` dans la `location`
- **Cloudflare Access** : Zero Trust → Self-hosted application
- **Vercel** : Project Settings → Deployment Protection → Password Protection
- **Netlify** : Site settings → Visitor access → Password protection

---

## Prérequis (tous OS)

- **Node.js 18 ou supérieur** (LTS recommandé : Node 20 ou 22)
- **npm 9+** (livré avec Node)

Vérifier l'installation :

```bash
node --version
npm --version
```

---

## Installation et démarrage

### Windows

#### 1. Installer Node.js

**Option A — via winget (recommandé, déjà disponible sur Windows 10/11) :**

```powershell
winget install OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
```

Fermez puis rouvrez votre terminal pour que le `PATH` soit rechargé.

**Option B — installeur officiel :** téléchargez le MSI sur <https://nodejs.org/> et suivez l'assistant.

#### 2. Lancer le projet

Dans PowerShell ou Windows Terminal :

```powershell
cd D:\ophtalmic\transport-app
npm install
npm run dev
```

L'application s'ouvre automatiquement sur <http://localhost:5173> (ou 5174 si le port est occupé).

> Si `node` n'est pas reconnu après installation, ajoutez `C:\Program Files\nodejs` à votre variable `PATH` ou relancez votre terminal.

---

### macOS

#### 1. Installer Node.js

**Option A — via Homebrew (recommandé) :**

```bash
# Installer Homebrew si nécessaire
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Installer Node LTS
brew install node@22
```

**Option B — via nvm (multi-versions) :**

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
# Recharger le shell, puis :
nvm install --lts
nvm use --lts
```

**Option C — installeur officiel :** <https://nodejs.org/>

#### 2. Lancer le projet

```bash
cd /chemin/vers/transport-app
npm install
npm run dev
```

L'application est accessible sur <http://localhost:5173>.

---

### Linux (Ubuntu / Debian / Fedora / Arch)

#### 1. Installer Node.js

**Recommandé — via nvm (universel, sans sudo) :**

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
# Recharger le shell (ou ouvrir un nouveau terminal)
source ~/.bashrc   # ou ~/.zshrc
nvm install --lts
nvm use --lts
```

**Ubuntu / Debian — via NodeSource :**

```bash
curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
sudo apt-get install -y nodejs
```

**Fedora :**

```bash
sudo dnf install -y nodejs npm
```

**Arch / Manjaro :**

```bash
sudo pacman -S nodejs npm
```

#### 2. Lancer le projet

```bash
cd /chemin/vers/transport-app
npm install
npm run dev
```

L'application est accessible sur <http://localhost:5173>.

---

## Commandes disponibles

| Commande              | Description                                                          |
| --------------------- | -------------------------------------------------------------------- |
| `npm install`         | Installe les dépendances (à exécuter une fois)                       |
| `npm run dev`         | Démarre le serveur de développement avec Hot Module Reload           |
| `npm run build`       | Compile l'app en production dans `dist/`                             |
| `npm run preview`     | Sert le build de production localement pour vérification             |

---

## Utilisation

1. Cliquez sur **Import CSV** dans la barre latérale (ou la page d'accueil).
2. Glissez-déposez votre fichier de facturation transport (séparateur `;`, encodage Latin-1 / Windows-1252).
3. Confirmez l'import après prévisualisation.
4. Naviguez ensuite entre les pages :
   - **Dashboard** — KPIs, graphiques, top clients
   - **Anomalies** — surfacturations vs grille 2026, NIGHT > 2 kg, petits colis NIGHT, zones excentre, suppléments fréquents
   - **Économies** — opportunités, projections mensuelles et annuelles
   - **JOUR + NIGHT** — détection des doublons par client/jour
   - **Expéditions** — table complète, filtres et tri
   - **Recommandations IA** — insights auto-générés par client
   - **Tarifs 2026** — consultation et édition de la grille tarifaire utilisée pour détecter les anomalies

Les exports Excel, CSV et PDF sont disponibles depuis chaque page concernée.

---

## Grille tarifaire 2026

La détection de surfacturation s'appuie sur la grille tarifaire officielle 2026 (codifiée dans `src/services/tariffs.ts`).

**Tarifs de base** :

| Prestation        | 1ère tranche    | Kg supplémentaire | Poids max |
| ----------------- | --------------- | ----------------- | --------- |
| H12 (JOUR)        | 4,16 € (0-3 kg) | 0,61 €/kg         | —         |
| H NIGHT           | 3,51 € (0-2 kg) | —                 | 2 kg      |
| HN EXCENTRE       | 3,51 € (0-2 kg) | —                 | 2 kg      |
| HN PAS DE BOITE   | 4,42 € (0-2 kg) | —                 | 2 kg      |
| Belgique          | 6,21 € (0-1 kg) | 0,57 €/kg         | —         |

**Codes suppléments** (cumulables, parsés depuis la colonne `Supplement` du CSV) :

| Code | Montant   | Code | Montant   |
| ---- | --------- | ---- | --------- |
| AVI  | 0,18 €    | ER1  | 0,00 €    |
| AVP  | 20,07 €   | ER2  | 0,03 €    |
| CBA  | 14,06 €   | FNM  | 4,00 €    |
| CPA  | 21,19 €   | HNO  | 53,54 €   |
| CRT  | 14,06 €   | IMP  | 35,12 €   |
| EDI  | 1,02 €    | ISP  | 14,06 €   |
| ENL  | 6,67 €    | ZDA  | 5,05 € *(au colis depuis 2026)* |

**Exemple de calcul** : H12 + colis 70g + supplément "AVI ER2" → 4,16 + 0,18 + 0,03 = **4,37 €**.

**Modifier les tarifs** :
- **Via l'interface** (recommandé) : aller dans **Tarifs 2026** dans la barre latérale, modifier les valeurs, cliquer **Enregistrer**. Les modifications sont sauvegardées dans le navigateur (localStorage) et la détection d'anomalies les utilise immédiatement. Le bouton **Réinitialiser** restaure les tarifs officiels 2026.
- **Via le code** (pour modifier les valeurs par défaut) : éditer les constantes `DEFAULT_TARIFFS` et `DEFAULT_SUPPLEMENT_CODES` dans `src/services/tariffs.ts`.

---

## Déploiement en production

```bash
npm run build
```

Le dossier `dist/` est un site statique : déployable sur Vercel, Netlify, Cloudflare Pages, S3 + CloudFront, GitHub Pages, ou n'importe quel hébergeur statique.

---

## Performances

- Parsing d'un CSV de **40 Mo / 95 000 lignes en ~2 secondes** (testé en local).
- Toutes les tables longues sont paginées (25 lignes par défaut).
- Toutes les agrégations passent par `useMemo` pour éviter les recalculs inutiles.

---

## Structure du projet

```
transport-app/
├── public/                    # Assets statiques
├── src/
│   ├── components/            # Composants réutilisables (Layout, Filters, Upload, Dashboard…)
│   ├── context/               # DataContext (état global)
│   ├── hooks/                 # Hooks React (dark mode…)
│   ├── pages/                 # Pages routées
│   ├── services/              # Logique métier (parser, analytics, anomalies, savings, exports)
│   ├── types/                 # Types TypeScript
│   ├── utils/                 # Helpers (formatage €, dates…)
│   ├── App.tsx                # Router + ThemeProvider + DataProvider
│   ├── main.tsx               # Point d'entrée React
│   └── index.css              # Styles globaux
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Dépannage

**Le port 5173 est déjà utilisé :** Vite bascule automatiquement sur 5174, 5175, etc. — regardez l'URL affichée dans la console.

**`npm install` échoue (erreurs réseau / proxy d'entreprise) :**

```bash
npm config set registry https://registry.npmjs.org/
# Si proxy d'entreprise :
npm config set proxy http://proxy.entreprise:8080
npm config set https-proxy http://proxy.entreprise:8080
```

**Mauvais caractères dans le CSV** (`?`, `�`) : votre fichier n'est probablement pas en Latin-1. Convertissez-le en Windows-1252 ou UTF-8 avec `iconv` ou un éditeur comme Notepad++ / VS Code.

**Le navigateur freeze lors du parsing :** un fichier > 100 Mo peut saturer la mémoire. Découpez-le en plusieurs imports mensuels.

---

## Licence

Projet privé — usage interne.
