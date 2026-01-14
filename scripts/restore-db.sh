#!/bin/bash

# ============================================================
# PlexSub - Restauration Base de données
# ============================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
BACKUP_DIR="$PROJECT_DIR/backups"

# Couleurs
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# Vérifier l'argument
if [ -z "$1" ]; then
    echo "Usage: ./restore-db.sh <fichier-backup>"
    echo ""
    echo "Backups disponibles:"
    ls -lh "$BACKUP_DIR"/*.gz "$BACKUP_DIR"/*.sql 2>/dev/null
    exit 1
fi

BACKUP_FILE="$1"

# Si le chemin n'est pas absolu, chercher dans backups/
if [[ ! "$BACKUP_FILE" = /* ]]; then
    if [ -f "$BACKUP_DIR/$BACKUP_FILE" ]; then
        BACKUP_FILE="$BACKUP_DIR/$BACKUP_FILE"
    elif [ -f "$PROJECT_DIR/$BACKUP_FILE" ]; then
        BACKUP_FILE="$PROJECT_DIR/$BACKUP_FILE"
    fi
fi

# Vérifier que le fichier existe
if [ ! -f "$BACKUP_FILE" ]; then
    echo -e "${RED}Erreur: Fichier non trouvé: $BACKUP_FILE${NC}"
    exit 1
fi

# Vérifier que PostgreSQL tourne
if ! docker exec plexsub-postgres pg_isready -U postgres &>/dev/null; then
    echo -e "${RED}Erreur: PostgreSQL n'est pas accessible${NC}"
    exit 1
fi

echo -e "${YELLOW}⚠️  ATTENTION: Cette opération va remplacer toutes les données actuelles!${NC}"
read -p "Continuer? (o/N) " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Oo]$ ]]; then
    echo "Restauration annulée."
    exit 0
fi

echo "Restauration de: $BACKUP_FILE"

# Décompresser si nécessaire
if [[ "$BACKUP_FILE" == *.gz ]]; then
    echo "Décompression..."
    gunzip -k "$BACKUP_FILE"
    SQL_FILE="${BACKUP_FILE%.gz}"
    CLEANUP=true
else
    SQL_FILE="$BACKUP_FILE"
    CLEANUP=false
fi

# Restaurer
echo "Restauration en cours..."
if cat "$SQL_FILE" | docker exec -i plexsub-postgres psql -U postgres plexsub; then
    echo -e "${GREEN}✓ Base de données restaurée avec succès${NC}"
else
    echo -e "${RED}Erreur lors de la restauration${NC}"
    [ "$CLEANUP" = true ] && rm -f "$SQL_FILE"
    exit 1
fi

# Nettoyer le fichier décompressé
[ "$CLEANUP" = true ] && rm -f "$SQL_FILE"

echo ""
echo "Redémarrez le backend pour appliquer les changements:"
echo "  ./restart.sh"
