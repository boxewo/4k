# API Documentation PlexSub

Documentation complète de l'API REST PlexSub.

## Base URL

```
Development: http://localhost:3000
Production:  https://votredomaine.com/api
```

## Authentification

La plupart des endpoints nécessitent un JWT token.

### Obtenir un token

```http
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

**Réponse :**
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "role": "user"
  },
  "accessToken": "eyJhbG...",
  "refreshToken": "eyJhbG..."
}
```

### Utiliser le token

```http
GET /api/protected-endpoint
Authorization: Bearer eyJhbG...
```

### Rafraîchir le token

```http
POST /auth/refresh
Content-Type: application/json

{
  "refreshToken": "eyJhbG..."
}
```

---

## Endpoints

### Auth

#### POST /auth/register
Créer un nouveau compte.

**Body :**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Réponse (201) :**
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "role": "user",
    "subscriptionStatus": "inactive"
  },
  "accessToken": "...",
  "refreshToken": "..."
}
```

#### POST /auth/login
Se connecter.

**Body :**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

#### POST /auth/logout
Se déconnecter (invalide le refresh token).

**Headers :** `Authorization: Bearer <token>`

#### POST /auth/refresh
Rafraîchir les tokens.

**Body :**
```json
{
  "refreshToken": "..."
}
```

#### POST /auth/forgot-password
Demander un reset de mot de passe.

**Body :**
```json
{
  "email": "user@example.com"
}
```

#### POST /auth/reset-password
Réinitialiser le mot de passe.

**Body :**
```json
{
  "token": "reset_token",
  "password": "newpassword123"
}
```

---

### User

#### GET /user/profile
Obtenir le profil de l'utilisateur connecté.

**Headers :** `Authorization: Bearer <token>`

**Réponse :**
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "role": "user",
  "subscriptionStatus": "active",
  "subscriptionPlatform": "plex",
  "subscriptionEnd": "2025-01-15T00:00:00.000Z",
  "createdAt": "2024-01-15T00:00:00.000Z"
}
```

#### PUT /user/profile
Mettre à jour le profil.

**Headers :** `Authorization: Bearer <token>`

**Body :**
```json
{
  "email": "newemail@example.com"
}
```

#### PUT /user/password
Changer le mot de passe.

**Headers :** `Authorization: Bearer <token>`

**Body :**
```json
{
  "currentPassword": "oldpassword",
  "newPassword": "newpassword123"
}
```

---

### Catalog

#### GET /catalog
Obtenir le catalogue des médias.

**Query params :**
- `page` (number) : Page (défaut: 1)
- `limit` (number) : Items par page (défaut: 20, max: 100)
- `type` (string) : "movie" | "series"
- `genre` (string) : Filtrer par genre
- `search` (string) : Recherche par titre
- `sort` (string) : "title" | "year" | "rating" | "addedAt"
- `order` (string) : "asc" | "desc"

**Réponse :**
```json
{
  "items": [
    {
      "id": "uuid",
      "plexId": "12345",
      "title": "Film Example",
      "year": 2024,
      "type": "movie",
      "synopsis": "Description...",
      "poster": "https://...",
      "backdrop": "https://...",
      "genres": ["Action", "Adventure"],
      "rating": 8.5,
      "duration": 120
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8
  }
}
```

#### GET /catalog/:id
Obtenir les détails d'un média.

**Réponse :**
```json
{
  "id": "uuid",
  "plexId": "12345",
  "title": "Film Example",
  "year": 2024,
  "type": "movie",
  "synopsis": "Description complète...",
  "poster": "https://...",
  "backdrop": "https://...",
  "genres": ["Action", "Adventure"],
  "rating": 8.5,
  "duration": 120,
  "director": "Director Name",
  "cast": ["Actor 1", "Actor 2"],
  "trailerUrl": "https://..."
}
```

#### GET /catalog/genres
Obtenir la liste des genres disponibles.

**Réponse :**
```json
{
  "genres": ["Action", "Adventure", "Comedy", "Drama", ...]
}
```

---

### Payment

#### POST /payment/create-invoice
Créer une facture de paiement.

**Headers :** `Authorization: Bearer <token>`

**Body :**
```json
{
  "planType": "monthly",
  "platform": "plex"
}
```

`planType` : "monthly" | "yearly"
`platform` : "plex" | "jellyfin"

**Réponse :**
```json
{
  "invoiceId": "BTCPay_invoice_id",
  "checkoutUrl": "https://btcpay.../invoice/...",
  "amount": "5.00",
  "currency": "EUR",
  "expiresAt": "2024-01-15T01:00:00.000Z"
}
```

#### GET /payment/invoice/:id
Obtenir le statut d'une facture.

**Headers :** `Authorization: Bearer <token>`

**Réponse :**
```json
{
  "id": "invoice_id",
  "status": "settled",
  "amount": "5.00",
  "paidAt": "2024-01-15T00:30:00.000Z"
}
```

#### GET /payment/history
Obtenir l'historique des paiements.

**Headers :** `Authorization: Bearer <token>`

**Réponse :**
```json
{
  "payments": [
    {
      "id": "uuid",
      "amount": 5.00,
      "currency": "EUR",
      "status": "completed",
      "planType": "monthly",
      "createdAt": "2024-01-15T00:00:00.000Z"
    }
  ]
}
```

---

### Webhooks

#### POST /webhooks/btcpay
Webhook pour les notifications BTCPay.

**Headers :**
- `BTCPAY-SIG` : Signature HMAC

**Body :** Payload BTCPay (voir documentation BTCPay)

---

### Admin

Tous les endpoints admin nécessitent le rôle "admin".

#### GET /admin/users
Lister tous les utilisateurs.

**Query params :**
- `page`, `limit` : Pagination
- `search` : Recherche par email
- `status` : "active" | "inactive" | "expired"

**Réponse :**
```json
{
  "users": [
    {
      "id": "uuid",
      "email": "user@example.com",
      "role": "user",
      "subscriptionStatus": "active",
      "subscriptionEnd": "2025-01-15T00:00:00.000Z",
      "createdAt": "2024-01-15T00:00:00.000Z"
    }
  ],
  "pagination": {...}
}
```

#### GET /admin/users/:id
Détails d'un utilisateur.

#### PUT /admin/users/:id
Modifier un utilisateur.

**Body :**
```json
{
  "role": "admin",
  "subscriptionStatus": "active",
  "subscriptionEnd": "2025-12-31T00:00:00.000Z"
}
```

#### DELETE /admin/users/:id
Supprimer un utilisateur.

#### GET /admin/payments
Lister tous les paiements.

**Query params :**
- `page`, `limit` : Pagination
- `status` : "pending" | "completed" | "failed"
- `from`, `to` : Filtrage par date

#### GET /admin/stats
Statistiques du dashboard.

**Réponse :**
```json
{
  "totalUsers": 150,
  "activeSubscriptions": 120,
  "monthlyRevenue": 600.00,
  "newUsersThisMonth": 15,
  "subscriptionsByPlatform": {
    "plex": 100,
    "jellyfin": 20
  }
}
```

#### POST /admin/catalog/sync
Forcer une synchronisation du catalogue Plex.

**Réponse :**
```json
{
  "message": "Sync started",
  "itemsFound": 500
}
```

#### GET /admin/settings
Obtenir les paramètres.

#### PUT /admin/settings
Modifier les paramètres.

**Body :**
```json
{
  "site_name": "PlexSub",
  "monthly_price": 5,
  "yearly_price": 50
}
```

---

## Codes d'erreur

| Code | Signification |
|------|---------------|
| 200 | Succès |
| 201 | Créé |
| 400 | Requête invalide |
| 401 | Non authentifié |
| 403 | Accès interdit |
| 404 | Non trouvé |
| 409 | Conflit (ex: email déjà utilisé) |
| 422 | Données invalides |
| 429 | Trop de requêtes (rate limit) |
| 500 | Erreur serveur |

## Format des erreurs

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid email format",
    "details": {
      "field": "email",
      "reason": "Must be a valid email address"
    }
  }
}
```

## Rate Limiting

- 100 requêtes par minute par IP
- 1000 requêtes par heure par utilisateur authentifié

Headers de réponse :
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1705312800
```
