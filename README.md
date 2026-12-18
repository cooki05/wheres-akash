# Where's Akash?

_Your guess is as good as mine._ A personal calendar, travel tracker and hangout-request app.

- **Live:** https://wheresakash.com (admin at `/admin`)
- **Stack:** React, TypeScript, Tailwind CSS, Vite, Firebase Hosting, Firestore and Firebase Auth (Google sign-in).
- **Full setup, deployment and launch guide:** [docs/SETUP.md](docs/SETUP.md)
- **Deploys:** push to `main` deploys live via GitHub Actions (`.github/workflows/deploy.yml`). Pull requests get a 7-day preview link.

## Run locally

```
npm install
npm run dev
```

## Manual deploy (fallback)

```
npm run build
firebase deploy --only hosting --project wheres-akash
```

## Sample data

Add or remove sample events from **Admin > Settings > Sample data**. See [docs/SETUP.md](docs/SETUP.md#3-sample-data).
