#!/bin/bash

# ============================================================
# PlexSub - Installation Docker (Debian/Ubuntu)
# ============================================================

# Couleurs
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo "Installation de Docker sur Debian/Ubuntu..."

# Vérifier qu'on est root ou sudo
if [ "$EUID" -ne 0 ]; then
    echo -e "${RED}Ce script doit être exécuté avec sudo${NC}"
    echo "Usage: sudo ./install-docker.sh"
    exit 1
fi

# Désinstaller les anciennes versions
echo "Suppression des anciennes versions..."
apt-get remove -y docker docker-engine docker.io containerd runc 2>/dev/null

# Installer les dépendances
echo "Installation des dépendances..."
apt-get update
apt-get install -y \
    apt-transport-https \
    ca-certificates \
    curl \
    gnupg \
    lsb-release

# Ajouter la clé GPG Docker
echo "Ajout de la clé GPG Docker..."
mkdir -p /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/debian/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg

# Ajouter le repository
echo "Ajout du repository Docker..."
DISTRO=$(lsb_release -is | tr '[:upper:]' '[:lower:]')
if [ "$DISTRO" = "ubuntu" ]; then
    REPO_URL="https://download.docker.com/linux/ubuntu"
else
    REPO_URL="https://download.docker.com/linux/debian"
fi

echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] $REPO_URL \
  $(lsb_release -cs) stable" | tee /etc/apt/sources.list.d/docker.list > /dev/null

# Installer Docker
echo "Installation de Docker..."
apt-get update
apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# Démarrer Docker
echo "Démarrage de Docker..."
systemctl start docker
systemctl enable docker

# Ajouter l'utilisateur au groupe docker
if [ -n "$SUDO_USER" ]; then
    echo "Ajout de $SUDO_USER au groupe docker..."
    usermod -aG docker "$SUDO_USER"
fi

# Vérifier l'installation
echo ""
if docker --version && docker compose version; then
    echo ""
    echo -e "${GREEN}✓ Docker installé avec succès!${NC}"
    echo ""
    if [ -n "$SUDO_USER" ]; then
        echo -e "${YELLOW}Note: Déconnectez-vous et reconnectez-vous pour utiliser Docker sans sudo${NC}"
    fi
else
    echo -e "${RED}Erreur lors de l'installation${NC}"
    exit 1
fi
