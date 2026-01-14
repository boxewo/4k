# PlexSub

Plateforme de gestion d'abonnements Plex/Jellyfin avec paiement BTCPay.

## Installation

```bash
chmod +x start.sh
./start.sh
```

Le script installe automatiquement :
- Docker et docker-compose
- Node.js 20
- PostgreSQL (Docker)
- Dépendances npm
- Base de données et admin

## Accès

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:3000 |
| Admin | admin@plexsub.com / admin123 |

## Commandes

```bash
./start.sh                 # Démarrer
./stop.sh                  # Arrêter
./scripts/restart.sh       # Redémarrer
./scripts/logs.sh          # Voir les logs
./scripts/logs.sh backend  # Logs backend uniquement
./scripts/backup-db.sh     # Backup base de données
```

## Configuration

Éditer `backend/.env` pour configurer :
- **Plex** : URL serveur, token, ID bibliothèque
- **Wizarr** : API key pour les invitations
- **BTCPay** : Paiements crypto
- **SMTP** : Emails

Voir [docs/CONFIGURATION.md](docs/CONFIGURATION.md) pour les détails.

## Structure

```
plexsub/
├── start.sh              # Installation et démarrage
├── stop.sh               # Arrêt des services
├── docker-compose.yml    # PostgreSQL
├── README.md
├── .gitignore
│
├── backend/              # API Express + Prisma
│   ├── src/
│   │   ├── routes/       # Endpoints API
│   │   ├── services/     # Logique métier
│   │   ├── middleware/   # Auth, erreurs
│   │   └── utils/        # Helpers
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   ├── .env
│   └── .env.example
│
├── frontend/             # React + Vite + Tailwind
│   ├── src/
│   │   ├── pages/
│   │   ├── components/
│   │   ├── layouts/
│   │   ├── services/
│   │   └── stores/
│   ├── .env
│   └── .env.example
│
├── docs/
│   ├── CONFIGURATION.md
│   ├── DEPLOYMENT.md
│   ├── API.md
│   └── TROUBLESHOOTING.md
│
├── scripts/
│   ├── restart.sh        # Redémarrage
│   ├── logs.sh           # Affichage logs
│   ├── backup-db.sh      # Backup PostgreSQL
│   ├── restore-db.sh     # Restauration
│   ├── install-docker.sh # Installation Docker
│   └── install-nodejs.sh # Installation Node.js
│
├── logs/                 # Créé automatiquement
└── backups/              # Créé automatiquement
```

## Documentation

- [Configuration](docs/CONFIGURATION.md) - Plex, Wizarr, BTCPay, SMTP
- [Déploiement](docs/DEPLOYMENT.md) - Production, HTTPS, systemd
- [API](docs/API.md) - Endpoints REST
- [Dépannage](docs/TROUBLESHOOTING.md) - Résolution problèmes

## Reset complet

```bash
./stop.sh
docker-compose down -v
rm -rf backend/node_modules frontend/node_modules
./start.sh
```
