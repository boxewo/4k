#!/bin/bash

# ============================================================
# PlexSub - Affichage des logs
# ============================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
cd "$PROJECT_DIR"

# Couleurs
BLUE='\033[0;34m'
NC='\033[0m'

# Déterminer la commande docker-compose
COMPOSE_CMD=""
if docker compose version &> /dev/null 2>&1; then
    COMPOSE_CMD="docker compose"
elif command -v docker-compose &> /dev/null; then
    COMPOSE_CMD="docker-compose"
fi

echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}  PlexSub - Logs en temps réel (Ctrl+C pour quitter)${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

case "$1" in
    backend)
        echo "Logs Backend:"
        tail -f logs/backend.log
        ;;
    frontend)
        echo "Logs Frontend:"
        tail -f logs/frontend.log
        ;;
    postgres|db|database)
        echo "Logs PostgreSQL:"
        if [ -n "$COMPOSE_CMD" ]; then
            $COMPOSE_CMD logs -f postgres
        else
            docker logs -f plexsub-postgres
        fi
        ;;
    all|"")
        echo "Tous les logs (Backend + Frontend):"
        echo ""
        tail -f logs/backend.log logs/frontend.log
        ;;
    *)
        echo "Usage: ./scripts/logs.sh [service]"
        echo ""
        echo "Services disponibles:"
        echo "  backend   - Logs du backend"
        echo "  frontend  - Logs du frontend"
        echo "  postgres  - Logs de PostgreSQL"
        echo "  all       - Tous les logs (défaut)"
        ;;
esac
