#!/bin/bash

# ============================================================
# PlexSub - Redémarrage
# ============================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
cd "$PROJECT_DIR"

# Couleurs
BLUE='\033[0;34m'
GREEN='\033[0;32m'
NC='\033[0m'

echo -e "${BLUE}Redémarrage de PlexSub...${NC}"
echo ""

# Arrêter
./stop.sh <<< "n"

# Attendre un peu
sleep 2

# Redémarrer
./start.sh

echo ""
echo -e "${GREEN}Redémarrage terminé!${NC}"
