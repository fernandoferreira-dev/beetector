# Web

Angular frontend for Beetector. In production it is built into the API jar and served as static files by Spring Boot.

## Requirements

- Node.js 22 (same as the Dockerfile)
- npm 10+

## Run

```bash
npm ci
npm start          # dev server on http://localhost:4200
```

The API must be running on port 8080 and `CLIENT_URL` in `.env` must include `http://localhost:4200` (CORS).

## Build

```bash
npm run build -- --configuration production
```

The Dockerfile copies `dist/*/browser/` into `api/src/main/resources/static/`.

## Routing

Spring serves `index.html` for `/`, `/login`, `/user_menu` and `/landing-page` (see `PageController`). **A new frontend route needs to be added there too**, otherwise refreshing the page returns 404.

## Icons

Iconify icon names used in the app are listed in [`../docs/icons.txt`](../docs/icons.txt).

<!-- TODO: add folder structure and main pages -->
