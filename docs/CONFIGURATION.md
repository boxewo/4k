# Configuration PlexSub

Guide complet pour configurer tous les services de PlexSub.

## Table des matières

1. [Prérequis](#prérequis)
2. [Configuration Plex](#configuration-plex)
3. [Configuration Wizarr](#configuration-wizarr)
4. [Configuration BTCPay Server](#configuration-btcpay-server)
5. [Configuration Email](#configuration-email)
6. [Configuration Base de données](#configuration-base-de-données)

---

## Prérequis

- Serveur Debian (11 ou 12) ou Windows avec Docker Desktop
- Accès root ou sudo
- Serveur Plex fonctionnel
- (Optionnel) Instance Wizarr
- (Optionnel) Instance BTCPay Server

---

## Configuration Plex

### 1. Obtenir le Token Plex (X-Plex-Token)

**Méthode 1 : Via Plex Web (Recommandée)**

1. Ouvrir Plex Web dans Chrome/Firefox
2. Ouvrir DevTools (F12)
3. Aller dans l'onglet **Network**
4. Rafraîchir la page
5. Cliquer sur n'importe quelle requête vers plex.tv
6. Chercher `X-Plex-Token` dans les headers de requête

**Méthode 2 : Via le fichier Preferences.xml**

```bash
# Linux
cat "/var/lib/plexmediaserver/Library/Application Support/Plex Media Server/Preferences.xml" | grep PlexOnlineToken

# Windows (PowerShell)
Select-String -Path "$env:LOCALAPPDATA\Plex Media Server\Preferences.xml" -Pattern "PlexOnlineToken"

# macOS
cat ~/Library/Application\ Support/Plex\ Media\ Server/Preferences.xml | grep PlexOnlineToken
```

**Méthode 3 : Via l'API Plex**

```bash
# Remplacer USERNAME et PASSWORD (URL encode si caractères spéciaux)
curl -X POST "https://plex.tv/users/sign_in.json" \
  -H "X-Plex-Client-Identifier: plexsub" \
  -d "user[login]=USERNAME&user[password]=PASSWORD"
```

Documentation officielle : https://support.plex.tv/articles/204059436-finding-an-authentication-token-x-plex-token/

### 2. Obtenir l'ID de la bibliothèque (PLEX_LIBRARY_SECTION_ID)

```bash
# Remplacer TOKEN et PLEX_URL par vos valeurs
curl "http://PLEX_URL:32400/library/sections?X-Plex-Token=TOKEN"
```

Réponse exemple :
```xml
<MediaContainer>
  <Directory key="1" title="Films" type="movie" .../>
  <Directory key="2" title="Séries" type="show" .../>
</MediaContainer>
```

Le `key` est l'ID de section (ici `1` pour Films, `2` pour Séries).

### 3. Obtenir l'ID du serveur (PLEX_SERVER_ID)

**Via l'URL Plex Web :**
```
https://app.plex.tv/desktop#!/server/abc123def456/...
                                    ^^^^^^^^^^^^^ = PLEX_SERVER_ID
```

**Via l'API :**
```bash
curl "http://PLEX_URL:32400?X-Plex-Token=TOKEN" | grep machineIdentifier
```

### Configuration finale Plex

```env
PLEX_SERVER_URL=http://192.168.1.100:32400
PLEX_TOKEN=xxxxxxxxxxxxxxxxxxxxx
PLEX_LIBRARY_SECTION_ID=1
PLEX_SERVER_ID=abc123def456789
```

---

## Configuration Wizarr

Wizarr génère automatiquement des invitations Plex/Jellyfin pour les nouveaux abonnés.

### Installation Wizarr (Docker)

```bash
docker run -d \
  --name=wizarr \
  --restart=unless-stopped \
  -p 5690:5690 \
  -v /path/to/wizarr/data:/data \
  ghcr.io/wizarrrr/wizarr:latest
```

Accès : http://localhost:5690

### Obtenir la clé API Wizarr

1. Ouvrir Wizarr : http://localhost:5690
2. Se connecter avec le compte admin
3. Aller dans **Settings** → **API**
4. Cliquer sur **Generate API Key**
5. Copier la clé générée

### Configuration Wizarr dans PlexSub

```env
WIZARR_API_URL=http://192.168.1.100:5690/api
WIZARR_API_KEY=wiz_xxxxxxxxxxxxxxxxxxxxxxxx
```

Documentation Wizarr : https://docs.wizarr.dev/

---

## Configuration BTCPay Server

BTCPay Server permet d'accepter des paiements en Bitcoin et autres cryptomonnaies.

### Installation BTCPay Server

**Option 1 : Docker (recommandé pour auto-hébergement)**

```bash
git clone https://github.com/btcpayserver/btcpayserver-docker
cd btcpayserver-docker

export BTCPAY_HOST="btcpay.votredomaine.com"
export NBITCOIN_NETWORK="mainnet"
export BTCPAYGEN_CRYPTO1="btc"
export BTCPAYGEN_LIGHTNING="clightning"

./btcpay-setup.sh -i
```

**Option 2 : Instance de test**

Pour tester, utilisez le testnet : https://testnet.demo.btcpayserver.org/

### Créer un Store

1. Se connecter à BTCPay Server
2. **Account** → **Create a new store**
3. Nom : "PlexSub"
4. Configurer un wallet Bitcoin (on-chain ou Lightning)

### Générer une clé API

1. Aller dans **Account** → **Manage Account** → **API Keys**
2. Cliquer sur **Generate Key**
3. Sélectionner les permissions nécessaires :
   - `btcpay.store.canviewinvoices`
   - `btcpay.store.cancreateinvoice`
   - `btcpay.store.webhooks.canmodifywebhooks`
4. Copier la clé générée

### Obtenir le Store ID

1. Aller dans **Stores** → Sélectionner votre store
2. L'ID est visible dans l'URL : `/stores/STORE_ID/...`

### Configurer le Webhook

1. Dans votre store, aller dans **Settings** → **Webhooks**
2. **Create Webhook**
3. URL : `https://votredomaine.com/api/webhooks/btcpay`
4. Events : `InvoiceSettled`, `InvoicePaymentSettled`
5. Copier le **Secret** généré

### Configuration BTCPay dans PlexSub

```env
BTCPAY_API_URL=https://btcpay.votredomaine.com
BTCPAY_API_KEY=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
BTCPAY_STORE_ID=yyyyyyyyyyyyyyyyyyyyyyyy
BTCPAY_WEBHOOK_SECRET=zzzzzzzzzzzzzzzzzzzz
```

Documentation BTCPay : https://docs.btcpayserver.org/

---

## Configuration Email (SMTP)

### Gmail

1. Activer l'authentification 2FA sur votre compte Google
2. Générer un **App Password** :
   - Aller sur https://myaccount.google.com/apppasswords
   - Créer un nouveau mot de passe d'application
   - Nom : "PlexSub"
   - Copier le mot de passe généré (16 caractères, sans espaces)

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=votre.email@gmail.com
SMTP_PASS=abcdabcdabcdabcd
```

### SendGrid

```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

### Mailgun

```env
SMTP_HOST=smtp.mailgun.org
SMTP_PORT=587
SMTP_USER=postmaster@votredomaine.com
SMTP_PASS=votre_cle_api_mailgun
```

### OVH

```env
SMTP_HOST=ssl0.ovh.net
SMTP_PORT=587
SMTP_USER=votre.email@votredomaine.com
SMTP_PASS=votre_mot_de_passe
```

---

## Configuration Base de données

### PostgreSQL via Docker (par défaut)

Le `docker-compose.yml` fourni lance PostgreSQL automatiquement :

```yaml
services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
      POSTGRES_DB: plexsub
    ports:
      - "5432:5432"
```

Configuration par défaut :
```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/plexsub
```

### PostgreSQL externe

Si vous avez déjà un serveur PostgreSQL :

```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST:PORT/DATABASE

# Exemple
DATABASE_URL=postgresql://plexsub_user:motdepasse123@192.168.1.50:5432/plexsub_db
```

### PostgreSQL en production (sécurisé)

```env
# Avec SSL
DATABASE_URL=postgresql://user:pass@host:5432/db?sslmode=require
```

---

## Vérification de la configuration

Une fois configuré, lancer PlexSub :

```bash
./start.sh
```

Le script vérifie automatiquement :
- Connexion à la base de données
- Migrations appliquées
- Utilisateur admin créé

Pour tester manuellement les connexions :

```bash
# Tester Plex
curl "http://PLEX_URL:32400/library/sections?X-Plex-Token=TOKEN"

# Tester la base de données
cd backend && npx prisma db push --dry-run
```

---

## Résolution de problèmes

Voir [TROUBLESHOOTING.md](TROUBLESHOOTING.md)
