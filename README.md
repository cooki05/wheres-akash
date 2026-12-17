# Where's Akash?

_Your guess is as good as mine._ A personal calendar, travel tracker and hangout-request app.

- **Stack:** React, TypeScript, Tailwind CSS, Vite. Firebase Hosting (Firestore + Firebase Auth coming in step 2).
- **Temp URL:** https://wheres-akash.web.app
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

All sample content lives in `src/lib/sampleData.ts` and is marked as such in the app with a "Preview mode" banner.
Full setup, data and launch instructions are added as the remaining steps land.
