# Résolution de Problèmes PlexSub

Guide de dépannage pour les problèmes courants.

## Table des matières

1. [Problèmes d'installation](#problèmes-dinstallation)
2. [Problèmes de base de données](#problèmes-de-base-de-données)
3. [Problèmes Backend](#problèmes-backend)
4. [Problèmes Frontend](#problèmes-frontend)
5. [Problèmes Plex](#problèmes-plex)
6. [Problèmes Docker](#problèmes-docker)
7. [Problèmes de paiement](#problèmes-de-paiement)

---

## Problèmes d'installation

### Le script start.sh ne s'exécute pas

**Symptôme :** Permission denied

**Solution :**
```bash
chmod +x start.sh stop.sh restart.sh logs.sh
chmod +x scripts/*.sh
```

### Docker non trouvé après installation

**Symptôme :** `docker: command not found`

**Solution :**
```bash
# Recharger le shell
source ~/.bashrc
# Ou se reconnecter
exit
# Puis reconnexion SSH
```

### Permission denied sur Docker

**Symptôme :** `Got permission denied while trying to connect to the Docker daemon`

**Solution :**
```bash
# Ajouter l'utilisateur au groupe docker
sudo usermod -aG docker $USER

# Se déconnecter et reconnecter
exit
```

### npm install échoue

**Symptôme :** Erreurs lors de l'installation des dépendances

**Solutions :**

```bash
# Nettoyer le cache npm
npm cache clean --force

# Supprimer node_modules et réinstaller
rm -rf backend/node_modules frontend/node_modules
rm -f backend/package-lock.json frontend/package-lock.json
cd backend && npm install && cd ..
cd frontend && npm install && cd ..
```

---

## Problèmes de base de données

### PostgreSQL ne démarre pas

**Symptôme :** Timeout ou erreur de connexion

**Diagnostic :**
```bash
# Voir les logs PostgreSQL
docker logs plexsub-postgres

# Vérifier si le container existe
docker ps -a | grep postgres
```

**Solutions :**

```bash
# Redémarrer le container
docker-compose down
docker-compose up -d postgres

# Si le volume est corrompu
docker-compose down -v
docker-compose up -d postgres
```

### Erreur de connexion Prisma

**Symptôme :** `Can't reach database server`

**Solutions :**

1. Vérifier que PostgreSQL tourne :
```bash
docker exec plexsub-postgres pg_isready -U postgres
```

2. Vérifier DATABASE_URL dans `backend/.env` :
```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/plexsub
```

3. Attendre quelques secondes et réessayer (PostgreSQL peut mettre du temps à démarrer)

### Erreur de migration Prisma

**Symptôme :** `Migration failed`

**Solutions :**

```bash
cd backend

# Reset complet de la base
npx prisma migrate reset

# Ou forcer la synchronisation
npx prisma db push --force-reset
```

**Attention :** Ces commandes suppriment toutes les données !

### Base de données corrompue

**Solution :**
```bash
# Backup (si possible)
docker exec plexsub-postgres pg_dump -U postgres plexsub > backup.sql

# Reset
docker-compose down -v
docker-compose up -d postgres
sleep 10
cd backend && npx prisma migrate deploy && cd ..
```

---

## Problèmes Backend

### Le backend ne démarre pas

**Symptôme :** Erreur au démarrage ou process qui meurt immédiatement

**Diagnostic :**
```bash
# Voir les logs
tail -100 logs/backend.log

# Démarrer manuellement pour voir les erreurs
cd backend && npm run dev
```

**Solutions courantes :**

1. **Port déjà utilisé :**
```bash
# Trouver le process
lsof -i :3000
# Ou sur Windows
netstat -ano | findstr :3000

# Tuer le process
kill -9 <PID>
```

2. **Variables d'environnement manquantes :**
```bash
# Vérifier que .env existe
cat backend/.env

# Regénérer si nécessaire
cp backend/.env.example backend/.env
```

3. **Prisma Client non généré :**
```bash
cd backend && npx prisma generate
```

### Erreur 500 sur les routes API

**Diagnostic :**
```bash
tail -f logs/backend.log
```

**Solutions courantes :**

1. Vérifier les logs pour l'erreur exacte
2. Vérifier la connexion base de données
3. Vérifier les variables d'environnement

### JWT_SECRET invalide

**Symptôme :** Erreurs d'authentification

**Solution :**
```bash
# Générer un nouveau secret
openssl rand -hex 32

# Mettre à jour backend/.env
JWT_SECRET=nouveau_secret_ici
JWT_REFRESH_SECRET=autre_secret_ici
```

---

## Problèmes Frontend

### Le frontend ne démarre pas

**Diagnostic :**
```bash
tail -100 logs/frontend.log
cd frontend && npm run dev
```

**Solutions :**

1. **Port 5173 déjà utilisé :**
```bash
lsof -i :5173
kill -9 <PID>
```

2. **Node modules corrompus :**
```bash
cd frontend
rm -rf node_modules
npm install
```

### Page blanche

**Solutions :**

1. Vérifier la console du navigateur (F12)
2. Vérifier que `VITE_API_URL` est correct dans `frontend/.env`
3. Vérifier que le backend tourne

### Erreur CORS

**Symptôme :** `Access-Control-Allow-Origin` errors

**Solution :** Vérifier que `FRONTEND_URL` dans `backend/.env` correspond à l'URL du frontend :
```env
FRONTEND_URL=http://localhost:5173
```

### Les assets ne chargent pas

**Solution :**
```bash
cd frontend
npm run build
npm run preview
```

---

## Problèmes Plex

### Impossible de se connecter à Plex

**Symptôme :** Erreur lors de la récupération du catalogue

**Diagnostic :**
```bash
# Tester la connexion manuellement
curl "http://PLEX_URL:32400?X-Plex-Token=TOKEN"
```

**Solutions :**

1. Vérifier que Plex est accessible
2. Vérifier le token :
```bash
curl "http://PLEX_URL:32400/library/sections?X-Plex-Token=TOKEN"
```
3. Vérifier que le serveur accepte les connexions externes

### Token Plex expiré

**Solution :**
Générer un nouveau token (voir [CONFIGURATION.md](CONFIGURATION.md#configuration-plex))

### Catalogue vide

**Solutions :**

1. Vérifier `PLEX_LIBRARY_SECTION_ID` :
```bash
curl "http://PLEX_URL:32400/library/sections?X-Plex-Token=TOKEN"
```

2. S'assurer que la bibliothèque n'est pas vide dans Plex

3. Forcer une synchronisation via l'admin PlexSub

---

## Problèmes Docker

### Container qui redémarre en boucle

**Diagnostic :**
```bash
docker logs plexsub-postgres --tail 50
docker inspect plexsub-postgres
```

### Espace disque insuffisant

**Solutions :**
```bash
# Nettoyer Docker
docker system prune -a

# Vérifier l'espace
df -h
```

### Problème de réseau Docker

**Solution :**
```bash
# Recréer le réseau
docker-compose down
docker network prune
docker-compose up -d
```

---

## Problèmes de paiement

### Webhook BTCPay non reçu

**Diagnostic :**
1. Vérifier les logs BTCPay
2. Vérifier que l'URL du webhook est accessible publiquement

**Solutions :**
1. Vérifier `BTCPAY_WEBHOOK_SECRET`
2. Tester l'URL du webhook manuellement
3. Vérifier les règles firewall

### Paiement marqué mais abonnement non activé

**Solutions :**
1. Vérifier les logs backend
2. Vérifier la configuration Wizarr
3. Activer manuellement via l'interface admin

---

## Commandes de diagnostic utiles

```bash
# État général
docker-compose ps
docker logs plexsub-postgres --tail 20

# Logs en temps réel
tail -f logs/backend.log
tail -f logs/frontend.log

# Tester la base de données
cd backend && npx prisma studio

# Vérifier les ports
netstat -tulpn | grep -E "(3000|5173|5432)"
# Windows
netstat -ano | findstr "3000 5173 5432"

# Vérifier les processus Node
ps aux | grep node
# Windows
tasklist | findstr node

# Espace disque
df -h
du -sh backend/node_modules frontend/node_modules

# Mémoire
free -h
```

---

## Reset complet

Si rien ne fonctionne, reset complet :

```bash
# Arrêter tout
./stop.sh

# Supprimer les données Docker
docker-compose down -v
docker system prune -a

# Supprimer les node_modules
rm -rf backend/node_modules frontend/node_modules

# Supprimer les .env (attention: vous perdrez vos configurations!)
# rm backend/.env frontend/.env

# Réinstaller
./start.sh
```

---

## Obtenir de l'aide

1. Vérifier les logs (`logs/backend.log`, `logs/frontend.log`)
2. Consulter cette documentation
3. Ouvrir une issue sur GitHub avec :
   - Description du problème
   - Messages d'erreur
   - Logs pertinents
   - Étapes pour reproduire
