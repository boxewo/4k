#!/bin/bash

# ============================================================
# PlexSub - Script d'arrêt
# ============================================================

# Couleurs
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo ""
echo -e "${BLUE}Arrêt de PlexSub...${NC}"
echo ""

# Déterminer la commande docker-compose
COMPOSE_CMD=""
if docker compose version &> /dev/null 2>&1; then
    COMPOSE_CMD="docker compose"
elif command -v docker-compose &> /dev/null; then
    COMPOSE_CMD="docker-compose"
fi

# Arrêter le frontend
if [ -f ".frontend.pid" ]; then
    PID=$(cat .frontend.pid)
    if kill -0 $PID 2>/dev/null; then
        kill $PID 2>/dev/null
        echo -e "${GREEN}✓${NC} Frontend arrêté (PID: $PID)"
    else
        echo -e "${YELLOW}⚠${NC} Frontend n'était pas en cours d'exécution"
    fi
    rm -f .frontend.pid
else
    echo -e "${YELLOW}⚠${NC} Aucun PID frontend trouvé"
fi

# Arrêter le backend
if [ -f ".backend.pid" ]; then
    PID=$(cat .backend.pid)
    if kill -0 $PID 2>/dev/null; then
        kill $PID 2>/dev/null
        echo -e "${GREEN}✓${NC} Backend arrêté (PID: $PID)"
    else
        echo -e "${YELLOW}⚠${NC} Backend n'était pas en cours d'exécution"
    fi
    rm -f .backend.pid
else
    echo -e "${YELLOW}⚠${NC} Aucun PID backend trouvé"
fi

# Demander si on doit arrêter PostgreSQL
echo ""
read -p "Arrêter PostgreSQL aussi? (o/N) " -n 1 -r
echo ""
if [[ $REPLY =~ ^[Oo]$ ]]; then
    if [ -n "$COMPOSE_CMD" ]; then
        $COMPOSE_CMD down
        echo -e "${GREEN}✓${NC} PostgreSQL arrêté"
    else
        echo -e "${RED}✗${NC} docker-compose non disponible"
    fi
else
    echo -e "${YELLOW}⚠${NC} PostgreSQL continue de tourner"
fi

echo ""
echo -e "${GREEN}PlexSub arrêté.${NC}"
echo ""
