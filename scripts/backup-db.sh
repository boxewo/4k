#!/bin/bash

# ============================================================
# PlexSub - Backup Base de données
# ============================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
BACKUP_DIR="$PROJECT_DIR/backups"
DATE=$(date +%Y-%m-%d-%H%M%S)
BACKUP_FILE="$BACKUP_DIR/backup-$DATE.sql"

# Couleurs
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# Créer le dossier backups si nécessaire
mkdir -p "$BACKUP_DIR"

echo "Backup de la base de données PlexSub..."

# Vérifier que PostgreSQL tourne
if ! docker exec plexsub-postgres pg_isready -U postgres &>/dev/null; then
    echo -e "${RED}Erreur: PostgreSQL n'est pas accessible${NC}"
    exit 1
fi

# Créer le backup
if docker exec plexsub-postgres pg_dump -U postgres plexsub > "$BACKUP_FILE"; then
    # Compresser
    gzip "$BACKUP_FILE"
    BACKUP_FILE="$BACKUP_FILE.gz"

    SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
    echo -e "${GREEN}✓ Backup créé: $BACKUP_FILE ($SIZE)${NC}"

    # Supprimer les backups de plus de 30 jours
    find "$BACKUP_DIR" -name "backup-*.sql.gz" -mtime +30 -delete 2>/dev/null

    # Lister les backups récents
    echo ""
    echo "Backups disponibles:"
    ls -lh "$BACKUP_DIR"/*.gz 2>/dev/null | tail -5
else
    echo -e "${RED}Erreur lors du backup${NC}"
    exit 1
fi
