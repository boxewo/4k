#!/bin/bash

# ============================================================
# PlexSub - Installation Node.js (Debian/Ubuntu)
# ============================================================

# Couleurs
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

NODE_VERSION="20"

echo "Installation de Node.js $NODE_VERSION sur Debian/Ubuntu..."

# Vérifier qu'on est root ou sudo
if [ "$EUID" -ne 0 ]; then
    echo -e "${RED}Ce script doit être exécuté avec sudo${NC}"
    echo "Usage: sudo ./install-nodejs.sh"
    exit 1
fi

# Installer les dépendances
echo "Installation des dépendances..."
apt-get update
apt-get install -y curl ca-certificates gnupg

# Créer le keyrings directory
mkdir -p /etc/apt/keyrings

# Télécharger et ajouter la clé GPG NodeSource
echo "Ajout de la clé GPG NodeSource..."
curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg

# Ajouter le repository
echo "Ajout du repository NodeSource..."
echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_$NODE_VERSION.x nodistro main" | tee /etc/apt/sources.list.d/nodesource.list

# Installer Node.js
echo "Installation de Node.js..."
apt-get update
apt-get install -y nodejs

# Vérifier l'installation
echo ""
if node --version && npm --version; then
    echo ""
    echo -e "${GREEN}✓ Node.js $(node --version) installé avec succès!${NC}"
    echo -e "${GREEN}✓ npm $(npm --version) installé${NC}"
else
    echo -e "${RED}Erreur lors de l'installation${NC}"
    exit 1
fi

# Installer quelques outils globaux utiles
echo ""
echo "Installation des outils npm globaux..."
npm install -g npm@latest

echo ""
echo -e "${GREEN}Installation terminée!${NC}"
