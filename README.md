# Zombie

Carnet de bord des parties **Call of Duty Zombies** (série Black Ops) : saisie en moins de 30 s sur mobile, parties partagées entre coéquipiers, statistiques. Interface en français, installable (PWA). Prod : <https://zb.beziau.dev>.

**Stack** : Next.js 16 (App Router, TS strict), Tailwind 4, SQLite + Drizzle ORM (`better-sqlite3`), Auth.js v5 (Credentials, bcrypt, sessions JWT), Recharts, Zod, service worker maison (`public/sw.js`).

## Lancement en local

```bash
npm install
cp .env.example .env          # puis renseigner AUTH_SECRET : openssl rand -base64 32
npm run dev                   # http://localhost:3000
```

Les migrations Drizzle et le seed du catalogue (jeux + maps) s'appliquent automatiquement au démarrage
(`instrumentation.ts` → `lib/db/bootstrap.ts`). Le seed est idempotent : ajouter une map dans `lib/catalog.ts` suffit.

- Compte de démo : `demo` / `demo1234` (+ un coéquipier `cousin`, même mot de passe). Désactiver avec `SEED_DEMO=false`.
- Fermer les inscriptions : `REGISTRATION_ENABLED=false`.
- Changer le schéma : modifier `lib/db/schema.ts`, puis `npm run db:generate` et committer `drizzle/`.

### Scripts

| Commande | Rôle |
|---|---|
| `npm run logos` | Télécharge les logos depuis le Call of Duty Wiki (API MediaWiki), convertit en WebP dans `public/logos/{games,maps}/`, écrit `public/logos/logos-manifest.json`. Génère un SVG de secours si rien n'est trouvé. `-- --force` pour tout refaire. |
| `npm run icons` | Régénère les icônes PWA (`public/icons/`). |
| `npm run db:migrate` | Migrations + catalogue sans lancer l'appli. |

Après `npm run logos`, redémarrer l'appli (ou `npm run db:migrate`) rattache les images au catalogue.


## Docker

```bash
docker network create public   # une seule fois (réseau partagé avec le reverse proxy)
cp .env.example .env           # renseigner AUTH_SECRET (obligatoire)
# local : port publié sur 127.0.0.1:3000
docker compose -f docker-compose.yml -f docker-compose.local.yml up -d --build
# prod : aucun port publié, le front est sur le réseau externe `public` (hôte `zombie`, port 3000)
docker compose up -d --build
```

Image multi-stage (build `standalone`, `node:22-alpine`, utilisateur non-root `nextjs`). Le volume `zombie-data` contient `/app/data/zombie.db` et `/app/data/uploads/`.

## Déploiement depuis GitHub

1. **Dépôt** (privé recommandé : `public/logos/` contient des visuels des jeux) :
   `git init && git add . && git commit -m "Zombie" && git branch -M main && git remote add origin git@github.com:DimiBeziau/zombie.git && git push -u origin main`
   (`.env`, `data/` et `*.db` sont ignorés.)
2. **Serveur** (une fois) : `git clone git@github.com:DimiBeziau/zombie.git && cd zombie`
   (dépôt privé : ajouter une *deploy key* en lecture seule, `ssh-keygen -t ed25519`, puis clé publique dans Settings → Deploy keys.)
3. `docker network create public` si absent, `cp .env.example .env`, puis renseigner `AUTH_SECRET` (`openssl rand -base64 32`). `AUTH_URL=https://zb.beziau.dev`, `SEED_DEMO=false` en prod.
4. `docker compose up -d --build` (migrations automatiques au démarrage).
5. **Reverse proxy** (Nginx Proxy Manager) : Proxy Host `zb.beziau.dev` → `http://zombie:3000`, SSL Let's Encrypt, Force SSL, Websockets inutiles.
6. **Mise à jour** : `git pull && docker compose up -d --build`. La base persiste dans le volume.

## Production derrière un reverse proxy (HTTPS obligatoire pour la PWA)

`AUTH_URL=https://zb.beziau.dev` et `AUTH_TRUST_HOST=true` dans `.env`.

**Nginx**

```nginx
server {
  listen 443 ssl http2;
  server_name zb.beziau.dev;
  ssl_certificate     /etc/letsencrypt/live/zb.beziau.dev/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/zb.beziau.dev/privkey.pem;
  client_max_body_size 6m;   # uploads d'images de maps

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
server { listen 80; server_name zb.beziau.dev; return 301 https://$host$request_uri; }
```

**Traefik** (labels sur le service `zombie`, réseau partagé avec Traefik)

```yaml
    labels:
      - traefik.enable=true
      - traefik.http.routers.zombie.rule=Host(`zb.beziau.dev`)
      - traefik.http.routers.zombie.entrypoints=websecure
      - traefik.http.routers.zombie.tls.certresolver=letsencrypt
      - traefik.http.services.zombie.loadbalancer.server.port=3000
```

## Sauvegarde de la base SQLite

La base est en mode WAL : ne pas copier le fichier à chaud avec `cp`. Utiliser la sauvegarde SQLite :

```bash
docker compose exec zombie node -e "require('better-sqlite3')('/app/data/zombie.db').backup('/app/data/backup.db').then(()=>console.log('ok'))"
docker compose cp zombie:/app/data/backup.db ./zombie-$(date +%F).db
# uploads
docker compose cp zombie:/app/data/uploads ./uploads-$(date +%F)
```

Restauration : arrêter le conteneur, remplacer `zombie.db` (supprimer les `-wal`/`-shm`) dans le volume, relancer.

## Architecture et sécurité

- Chaque page, route et server action appelle `requireUser()` / `getUser()` (`lib/session.ts`) ; les requêtes filtrent par utilisateur côté serveur (`lib/data.ts`, `lib/stats.ts`). Une partie n'est visible que de son créateur et de ses participants (non refusés) ; seul le créateur la modifie/supprime ; un participant modifie ses morts ou se retire.
- Les stats sont des agrégats SQL ; seules les parties **acceptées** comptent pour un coéquipier.
- Validation Zod côté serveur (`lib/validation.ts`).
- Index SQLite sur `matches(map_id, created_by, date, type)` et `match_players(user_id, status)`.

## Points ouverts

- **Catalogue BO6 / BO7** : la liste est issue de recherches web (le wiki n'a pas pu être parcouru pour les saisons récentes). Compléter `lib/catalog.ts` au fil des saisons ; vérifier notamment les maps Survie de BO7.
- **Logos** : le CDN du wiki exige un `Referer` ; le script l’envoie (autorisé par le propriétaire du projet). 65 images sur 66 récupérées, `Verrückt (Chronicles)` reste en visuel de secours.
