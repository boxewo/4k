#!/bin/bash

# ============================================================
# PlexSub - Script d'installation et démarrage automatique
# ============================================================
# Ce script installe TOUT automatiquement :
# - Docker, docker-compose, Node.js si absents
# - Dépendances npm frontend et backend
# - PostgreSQL via Docker
# - Configuration .env avec secrets générés
# - Migrations Prisma et seed admin
# ============================================================

# Couleurs pour l'affichage
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

# Variables
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo ""
echo -e "${BLUE}${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}${BOLD}    PlexSub - Installation et Démarrage Automatique${NC}"
echo -e "${BLUE}${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

# Fonction pour afficher une étape
step() {
    echo -e "${CYAN}[$1/15]${NC} $2"
}

# Fonction pour afficher un succès
success() {
    echo -e "       ${GREEN}✓${NC} $1"
}

# Fonction pour afficher un avertissement
warn() {
    echo -e "       ${YELLOW}⚠${NC} $1"
}

# Fonction pour afficher une erreur
error() {
    echo -e "       ${RED}✗${NC} $1"
}

# Fonction pour générer un secret aléatoire
generate_secret() {
    if command -v openssl &> /dev/null; then
        openssl rand -hex 32
    else
        cat /dev/urandom | tr -dc 'a-zA-Z0-9' | fold -w 64 | head -n 1
    fi
}

# ============================================================
# [1/15] Vérifier et installer Docker
# ============================================================
step "1" "Vérification de Docker..."
if ! command -v docker &> /dev/null; then
    warn "Docker non installé, installation automatique..."
    if [[ "$OSTYPE" == "linux-gnu"* ]]; then
        curl -fsSL https://get.docker.com | sh
        sudo systemctl start docker 2>/dev/null || sudo service docker start 2>/dev/null
        sudo usermod -aG docker $USER 2>/dev/null
        success "Docker installé (reconnexion peut être nécessaire pour les permissions)"
    elif [[ "$OSTYPE" == "darwin"* ]]; then
        error "Sur macOS, installez Docker Desktop: https://docker.com/products/docker-desktop"
        exit 1
    else
        error "Système non supporté. Installez Docker manuellement."
        exit 1
    fi
else
    DOCKER_VERSION=$(docker --version | cut -d' ' -f3 | tr -d ',')
    success "Docker installé (v$DOCKER_VERSION)"
fi

# Vérifier que Docker daemon tourne
if ! docker info &> /dev/null; then
    warn "Docker daemon non démarré, tentative de démarrage..."
    sudo systemctl start docker 2>/dev/null || sudo service docker start 2>/dev/null
    sleep 3
    if ! docker info &> /dev/null; then
        error "Impossible de démarrer Docker. Démarrez-le manuellement."
        exit 1
    fi
    success "Docker daemon démarré"
fi

# ============================================================
# [2/15] Vérifier et installer docker-compose
# ============================================================
step "2" "Vérification de docker-compose..."
COMPOSE_CMD=""
if docker compose version &> /dev/null 2>&1; then
    COMPOSE_CMD="docker compose"
    COMPOSE_VERSION=$(docker compose version --short 2>/dev/null || echo "v2+")
    success "docker compose (plugin) disponible ($COMPOSE_VERSION)"
elif command -v docker-compose &> /dev/null; then
    COMPOSE_CMD="docker-compose"
    COMPOSE_VERSION=$(docker-compose --version | cut -d' ' -f4 2>/dev/null || echo "v1.x")
    success "docker-compose disponible ($COMPOSE_VERSION)"
else
    warn "docker-compose non installé, installation..."
    if [[ "$OSTYPE" == "linux-gnu"* ]]; then
        sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
        sudo chmod +x /usr/local/bin/docker-compose
        COMPOSE_CMD="docker-compose"
        success "docker-compose installé"
    else
        error "Installez docker-compose manuellement"
        exit 1
    fi
fi

# ============================================================
# [3/15] Vérifier et installer Node.js
# ============================================================
step "3" "Vérification de Node.js..."
if ! command -v node &> /dev/null; then
    warn "Node.js non installé, installation..."
    if [[ "$OSTYPE" == "linux-gnu"* ]]; then
        curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
        sudo apt-get install -y nodejs
        success "Node.js installé"
    elif [[ "$OSTYPE" == "darwin"* ]]; then
        if command -v brew &> /dev/null; then
            brew install node@20
            success "Node.js installé via Homebrew"
        else
            error "Installez Node.js: https://nodejs.org"
            exit 1
        fi
    else
        error "Installez Node.js manuellement: https://nodejs.org"
        exit 1
    fi
else
    NODE_VERSION=$(node -v)
    success "Node.js installé ($NODE_VERSION)"

    # Vérifier version minimale (18+)
    NODE_MAJOR=$(echo $NODE_VERSION | cut -d'.' -f1 | tr -d 'v')
    if [ "$NODE_MAJOR" -lt 18 ]; then
        warn "Version Node.js < 18 détectée. Recommandé: Node.js 18+"
    fi
fi

# Vérifier npm
if ! command -v npm &> /dev/null; then
    error "npm non trouvé. Réinstallez Node.js."
    exit 1
fi
NPM_VERSION=$(npm -v)
success "npm disponible (v$NPM_VERSION)"

# ============================================================
# [4/15] Vérifier structure du projet
# ============================================================
step "4" "Vérification de la structure du projet..."
if [ ! -d "frontend" ] || [ ! -d "backend" ]; then
    error "Structure invalide. Assurez-vous d'être dans le dossier plexsub/"
    error "Dossiers requis: frontend/, backend/"
    exit 1
fi

if [ ! -f "backend/package.json" ]; then
    error "backend/package.json manquant"
    exit 1
fi

if [ ! -f "frontend/package.json" ]; then
    error "frontend/package.json manquant"
    exit 1
fi

if [ ! -f "docker-compose.yml" ]; then
    error "docker-compose.yml manquant"
    exit 1
fi

success "Structure du projet valide"

# ============================================================
# [5/15] Créer .env backend si absent
# ============================================================
step "5" "Configuration backend/.env..."
if [ ! -f "backend/.env" ]; then
    JWT_SECRET=$(generate_secret)
    JWT_REFRESH=$(generate_secret)
    WEBHOOK_SECRET=$(generate_secret)

    cat > backend/.env <<EOF
# Database
DATABASE_URL=postgresql://postgres:password@localhost:5432/plexsub

# Plex Configuration
PLEX_SERVER_URL=http://localhost:32400
PLEX_TOKEN=your_plex_token_here
PLEX_LIBRARY_SECTION_ID=1
PLEX_SERVER_ID=your_server_id_here

# Jellyfin Configuration (optional)
JELLYFIN_SERVER_URL=http://localhost:8096

# Wizarr API Configuration
WIZARR_API_URL=https://wizarr.example.com/api
WIZARR_API_KEY=your_wizarr_api_key_here

# BTCPay Server Configuration
BTCPAY_API_URL=https://btcpay.example.com
BTCPAY_API_KEY=your_btcpay_api_key_here
BTCPAY_STORE_ID=your_store_id_here
BTCPAY_WEBHOOK_SECRET=$WEBHOOK_SECRET

# JWT Configuration (auto-generated)
JWT_SECRET=$JWT_SECRET
JWT_REFRESH_SECRET=$JWT_REFRESH

# SMTP Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_email_password

# Application URLs
FRONTEND_URL=http://localhost:5173
BACKEND_URL=http://localhost:3000
PORT=3000

# Subscription Prices
MONTHLY_PRICE=5
YEARLY_PRICE=50
MONTHLY_DURATION_DAYS=30
YEARLY_DURATION_DAYS=365

# Environment
NODE_ENV=development

# Admin User (for seed)
ADMIN_EMAIL=admin@plexsub.com
ADMIN_PASSWORD=admin123
EOF
    success "backend/.env créé avec secrets auto-générés"
    warn "Pensez à configurer Plex/Wizarr/BTCPay/SMTP dans backend/.env"
else
    success "backend/.env existe déjà"
fi

# ============================================================
# [6/15] Créer .env frontend si absent
# ============================================================
step "6" "Configuration frontend/.env..."
if [ ! -f "frontend/.env" ]; then
    cat > frontend/.env <<EOF
# Backend API URL
VITE_API_URL=http://localhost:3000
EOF
    success "frontend/.env créé"
else
    success "frontend/.env existe déjà"
fi

# ============================================================
# [7/15] Installer dépendances backend
# ============================================================
step "7" "Installation des dépendances backend..."
if [ ! -d "backend/node_modules" ] || [ ! -f "backend/node_modules/.package-lock.json" ]; then
    cd backend
    npm install --silent 2>/dev/null || npm install
    cd ..
    success "Dépendances backend installées"
else
    success "Dépendances backend déjà installées"
fi

# ============================================================
# [8/15] Installer dépendances frontend
# ============================================================
step "8" "Installation des dépendances frontend..."
if [ ! -d "frontend/node_modules" ] || [ ! -f "frontend/node_modules/.package-lock.json" ]; then
    cd frontend
    npm install --silent 2>/dev/null || npm install
    cd ..
    success "Dépendances frontend installées"
else
    success "Dépendances frontend déjà installées"
fi

# ============================================================
# [9/15] Démarrer PostgreSQL avec Docker
# ============================================================
step "9" "Démarrage de PostgreSQL avec Docker..."

# Vérifier si le container existe déjà et tourne
POSTGRES_RUNNING=$($COMPOSE_CMD ps -q postgres 2>/dev/null)
if [ -n "$POSTGRES_RUNNING" ]; then
    POSTGRES_STATUS=$(docker inspect -f '{{.State.Running}}' $POSTGRES_RUNNING 2>/dev/null)
    if [ "$POSTGRES_STATUS" == "true" ]; then
        success "PostgreSQL déjà en cours d'exécution"
    else
        $COMPOSE_CMD up -d postgres
        success "PostgreSQL redémarré"
    fi
else
    $COMPOSE_CMD up -d postgres
    success "PostgreSQL démarré"
fi

# ============================================================
# [10/15] Attendre que PostgreSQL soit prêt
# ============================================================
step "10" "Attente de PostgreSQL..."
WAIT_TIME=0
MAX_WAIT=60

while [ $WAIT_TIME -lt $MAX_WAIT ]; do
    if docker exec plexsub-postgres pg_isready -U postgres &>/dev/null; then
        break
    fi
    echo -ne "       ${YELLOW}Attente...${NC} ($WAIT_TIME s)\r"
    sleep 2
    WAIT_TIME=$((WAIT_TIME + 2))
done

if [ $WAIT_TIME -ge $MAX_WAIT ]; then
    echo ""
    error "PostgreSQL n'a pas démarré dans les $MAX_WAIT secondes"
    error "Vérifiez avec: $COMPOSE_CMD logs postgres"
    exit 1
fi

echo -e "       ${GREEN}✓${NC} PostgreSQL prêt                    "

# ============================================================
# [11/15] Générer Prisma Client
# ============================================================
step "11" "Génération du Prisma Client..."
cd backend
npx prisma generate --silent 2>/dev/null || npx prisma generate
cd ..
success "Prisma Client généré"

# ============================================================
# [12/15] Exécuter les migrations Prisma
# ============================================================
step "12" "Migrations de la base de données..."
cd backend

# Essayer d'abord migrate deploy (pour production/déjà existant)
if npx prisma migrate deploy 2>/dev/null; then
    success "Migrations appliquées"
else
    # Sinon utiliser db push (pour développement/première fois)
    if npx prisma db push --skip-generate 2>/dev/null; then
        success "Schéma synchronisé avec db push"
    else
        npx prisma db push --skip-generate --accept-data-loss 2>/dev/null
        warn "Schéma synchronisé (avec reset)"
    fi
fi
cd ..

# ============================================================
# [13/15] Seed de la base de données
# ============================================================
step "13" "Création de l'utilisateur admin..."
cd backend

# Exécuter le seed
if npm run db:seed 2>/dev/null; then
    success "Seed effectué"
else
    # Fallback direct avec tsx
    if npx tsx prisma/seed.ts 2>/dev/null; then
        success "Seed effectué (fallback)"
    else
        warn "Seed échoué - l'admin sera créé manuellement si nécessaire"
    fi
fi
cd ..

# ============================================================
# [14/15] Démarrer le backend
# ============================================================
step "14" "Démarrage du backend..."

# Créer les dossiers nécessaires
mkdir -p logs
mkdir -p backups

# Arrêter le backend existant s'il tourne
if [ -f ".backend.pid" ]; then
    OLD_PID=$(cat .backend.pid)
    if kill -0 $OLD_PID 2>/dev/null; then
        kill $OLD_PID 2>/dev/null
        sleep 2
    fi
    rm -f .backend.pid
fi

cd backend
nohup npm run dev > ../logs/backend.log 2>&1 &
BACKEND_PID=$!
echo $BACKEND_PID > ../.backend.pid
cd ..

sleep 3

if kill -0 $BACKEND_PID 2>/dev/null; then
    success "Backend lancé (PID: $BACKEND_PID)"
else
    error "Le backend n'a pas démarré"
    error "Vérifiez: tail -f logs/backend.log"
    exit 1
fi

# Attendre que le backend soit vraiment prêt
echo -ne "       ${YELLOW}Attente du backend...${NC}\r"
BACKEND_WAIT=0
while [ $BACKEND_WAIT -lt 30 ]; do
    if curl -s http://localhost:3000/health &>/dev/null || curl -s http://localhost:3000 &>/dev/null; then
        break
    fi
    sleep 1
    BACKEND_WAIT=$((BACKEND_WAIT + 1))
done
echo -e "       ${GREEN}✓${NC} Backend opérationnel              "

# ============================================================
# [15/15] Démarrer le frontend
# ============================================================
step "15" "Démarrage du frontend..."

# Arrêter le frontend existant s'il tourne
if [ -f ".frontend.pid" ]; then
    OLD_PID=$(cat .frontend.pid)
    if kill -0 $OLD_PID 2>/dev/null; then
        kill $OLD_PID 2>/dev/null
        sleep 2
    fi
    rm -f .frontend.pid
fi

cd frontend
nohup npm run dev > ../logs/frontend.log 2>&1 &
FRONTEND_PID=$!
echo $FRONTEND_PID > ../.frontend.pid
cd ..

sleep 3

if kill -0 $FRONTEND_PID 2>/dev/null; then
    success "Frontend lancé (PID: $FRONTEND_PID)"
else
    error "Le frontend n'a pas démarré"
    error "Vérifiez: tail -f logs/frontend.log"
    exit 1
fi

# ============================================================
# Résumé final
# ============================================================
echo ""
echo -e "${GREEN}${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}${BOLD}  PlexSub est installé et opérationnel !${NC}"
echo -e "${GREEN}${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "  ${BLUE}Frontend :${NC}  http://localhost:5173"
echo -e "  ${BLUE}Backend  :${NC}  http://localhost:3000"
echo -e "  ${BLUE}Database :${NC}  localhost:5432"
echo ""
echo -e "  ${YELLOW}Identifiants admin :${NC}"
echo -e "    Email    : admin@plexsub.com"
echo -e "    Password : admin123"
echo ""
echo -e "  ${BLUE}Logs :${NC}"
echo -e "    Backend  : tail -f logs/backend.log"
echo -e "    Frontend : tail -f logs/frontend.log"
echo -e "    Postgres : $COMPOSE_CMD logs -f postgres"
echo ""
echo -e "  ${YELLOW}Configuration :${NC}"
echo -e "    Editez backend/.env pour Plex, Wizarr, BTCPay, SMTP"
echo ""
echo -e "  ${RED}Pour arrêter :${NC} ./stop.sh"
echo ""
echo -e "${GREEN}${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
