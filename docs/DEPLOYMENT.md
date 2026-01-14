# Guide de Déploiement PlexSub

Guide complet pour déployer PlexSub sur un serveur Debian ou Windows.

## Table des matières

1. [Prérequis](#prérequis)
2. [Installation automatique](#installation-automatique)
3. [Configuration](#configuration)
4. [Gestion du service](#gestion-du-service)
5. [Production avec HTTPS](#production-avec-https)
6. [Maintenance](#maintenance)

---

## Prérequis

### Debian/Ubuntu

- Debian 11/12 ou Ubuntu 22.04+
- 2 Go RAM minimum (4 Go recommandé)
- 20 Go disque minimum
- Accès root ou sudo

### Windows

- Windows 10/11 ou Windows Server 2019+
- Docker Desktop installé
- 4 Go RAM minimum
- PowerShell 5.1+

---

## Installation automatique

### Étape 1 : Cloner le projet

```bash
# Installer git si nécessaire
sudo apt update && sudo apt install -y git

# Cloner le projet
git clone https://github.com/votre-repo/plexsub.git
cd plexsub
```

### Étape 2 : Lancer l'installation

**Linux/Mac :**
```bash
chmod +x start.sh
./start.sh
```

**Windows (PowerShell) :**
```powershell
.\start.ps1
```

**Windows (double-clic) :**
Double-cliquez sur `start.bat`

### Ce que le script fait automatiquement

| Étape | Description |
|-------|-------------|
| 1 | Vérifie/installe Docker |
| 2 | Vérifie/installe docker-compose |
| 3 | Vérifie/installe Node.js 20 |
| 4 | Vérifie la structure du projet |
| 5 | Crée `backend/.env` avec secrets auto-générés |
| 6 | Crée `frontend/.env` |
| 7 | Installe les dépendances backend |
| 8 | Installe les dépendances frontend |
| 9 | Démarre PostgreSQL via Docker |
| 10 | Attend que PostgreSQL soit prêt |
| 11 | Génère le client Prisma |
| 12 | Applique les migrations |
| 13 | Crée l'utilisateur admin |
| 14 | Démarre le backend |
| 15 | Démarre le frontend |

---

## Configuration

Après l'installation, éditez `backend/.env` :

```bash
nano backend/.env
```

Configuration minimale requise :

```env
# Plex (obligatoire)
PLEX_SERVER_URL=http://votre-serveur-plex:32400
PLEX_TOKEN=votre_token_plex
PLEX_LIBRARY_SECTION_ID=1
PLEX_SERVER_ID=votre_server_id

# Email (pour les notifications)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=votre@email.com
SMTP_PASS=votre_app_password
```

Voir [CONFIGURATION.md](CONFIGURATION.md) pour les détails sur l'obtention des clés API.

---

## Gestion du service

### Démarrer

```bash
./start.sh       # Linux/Mac
.\start.ps1      # Windows PowerShell
start.bat        # Windows double-clic
```

### Arrêter

```bash
./stop.sh        # Linux/Mac
.\stop.ps1       # Windows PowerShell
stop.bat         # Windows double-clic
```

### Redémarrer

```bash
./restart.sh     # Linux/Mac
```

### Voir les logs

```bash
./logs.sh                    # Tous les logs
tail -f logs/backend.log     # Backend uniquement
tail -f logs/frontend.log    # Frontend uniquement
```

### Accès

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:3000 |
| Base de données | localhost:5432 |

### Identifiants admin par défaut

| Champ | Valeur |
|-------|--------|
| Email | admin@plexsub.com |
| Mot de passe | admin123 |

**Important :** Changez le mot de passe admin après la première connexion !

---

## Production avec HTTPS

### Option 1 : Nginx + Let's Encrypt

#### 1. Installer Nginx et Certbot

```bash
sudo apt install -y nginx certbot python3-certbot-nginx
```

#### 2. Créer la configuration Nginx

```bash
sudo nano /etc/nginx/sites-available/plexsub
```

```nginx
server {
    listen 80;
    server_name plexsub.votredomaine.com;

    # Frontend
    location / {
        proxy_pass http://localhost:5173;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Backend API
    location /api/ {
        proxy_pass http://localhost:3000/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Webhooks
    location /webhooks/ {
        proxy_pass http://localhost:3000/webhooks/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

#### 3. Activer le site

```bash
sudo ln -s /etc/nginx/sites-available/plexsub /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

#### 4. Obtenir le certificat SSL

```bash
sudo certbot --nginx -d plexsub.votredomaine.com
```

#### 5. Mettre à jour les fichiers .env

```env
# backend/.env
FRONTEND_URL=https://plexsub.votredomaine.com
BACKEND_URL=https://plexsub.votredomaine.com/api

# frontend/.env
VITE_API_URL=https://plexsub.votredomaine.com/api
```

### Option 2 : Caddy (plus simple)

#### 1. Installer Caddy

```bash
sudo apt install -y debian-keyring debian-archive-keyring apt-transport-https
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt update
sudo apt install caddy
```

#### 2. Configurer Caddy

```bash
sudo nano /etc/caddy/Caddyfile
```

```caddyfile
plexsub.votredomaine.com {
    # Frontend
    handle {
        reverse_proxy localhost:5173
    }

    # Backend API
    handle /api/* {
        uri strip_prefix /api
        reverse_proxy localhost:3000
    }

    # Webhooks
    handle /webhooks/* {
        reverse_proxy localhost:3000
    }
}
```

```bash
sudo systemctl restart caddy
```

Caddy obtient automatiquement les certificats SSL !

---

## Maintenance

### Backup de la base de données

```bash
./scripts/backup-db.sh
```

Les backups sont créés dans le dossier `backups/`.

### Restauration

```bash
./scripts/restore-db.sh backups/backup-2024-01-15-120000.sql
```

### Mise à jour de PlexSub

```bash
# Arrêter les services
./stop.sh

# Récupérer les mises à jour
git pull

# Redémarrer
./start.sh
```

### Mise à jour des dépendances

```bash
cd backend && npm update && cd ..
cd frontend && npm update && cd ..
./restart.sh
```

### Nettoyage des logs

```bash
# Vider les logs
> logs/backend.log
> logs/frontend.log

# Ou supprimer les anciens logs
find logs/ -name "*.log" -mtime +30 -delete
```

### Nettoyage Docker

```bash
# Supprimer les images non utilisées
docker system prune -a

# Supprimer les volumes orphelins
docker volume prune
```

---

## Systemd (Linux - Démarrage automatique)

Pour démarrer PlexSub automatiquement au boot :

### 1. Créer le service

```bash
sudo nano /etc/systemd/system/plexsub.service
```

```ini
[Unit]
Description=PlexSub Application
After=docker.service
Requires=docker.service

[Service]
Type=forking
WorkingDirectory=/chemin/vers/plexsub
ExecStart=/chemin/vers/plexsub/start.sh
ExecStop=/chemin/vers/plexsub/stop.sh
RemainAfterExit=yes
User=votre_utilisateur

[Install]
WantedBy=multi-user.target
```

### 2. Activer le service

```bash
sudo systemctl daemon-reload
sudo systemctl enable plexsub
sudo systemctl start plexsub
```

### 3. Gestion

```bash
sudo systemctl status plexsub
sudo systemctl restart plexsub
sudo journalctl -u plexsub -f
```

---

## Résolution de problèmes

Voir [TROUBLESHOOTING.md](TROUBLESHOOTING.md)
