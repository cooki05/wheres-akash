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

## Google Calendar sync

Cloud Functions (in `functions/`) keep your Google Calendar in step with the site every 15 minutes.
The Google refresh token is encrypted and stored where no browser can read it (`serverOnly/*`), and the
encryption key, client ID and client secret live in Secret Manager. Synced events start as **Busy only** or
**Private** (your choice) and are never made Public unless you open one and choose Public.

One-time setup (needs the Blaze plan):

1. **Blaze plan:** Firebase console → wheres-akash → Usage and billing → Modify plan → Blaze.
2. **Budget alert:** Google Cloud console → Billing → Budgets & alerts → Create budget, $5/month, alerts at 50/90/100%.
3. **Turn on the Calendar API:** https://console.cloud.google.com/apis/library/calendar-json.googleapis.com?project=wheres-akash → Enable.
4. **Consent screen:** https://console.cloud.google.com/auth/overview?project=wheres-akash
   - Audience: External, then **Publish app** (in "Testing", Google expires the connection every 7 days).
   - Data access → Add scope `.../auth/calendar.readonly`.
   - Google will show a "Google hasn't verified this app" screen when you connect. That's expected for a personal app: Advanced → Go to wheres-akash.
5. **OAuth client:** https://console.cloud.google.com/auth/clients?project=wheres-akash → Create client → Web application
   - Name: `Calendar sync`
   - Authorized redirect URI: `https://us-central1-wheres-akash.cloudfunctions.net/gcalOauthCallback`
   - Copy the client ID and secret.
6. **Secrets and deploy** (from `~/TheLab/wheres-akash`):

   ```sh
   git pull
   (cd functions && npm ci)
   firebase functions:secrets:set GOOGLE_CLIENT_ID --project wheres-akash
   firebase functions:secrets:set GOOGLE_CLIENT_SECRET --project wheres-akash
   openssl rand -base64 32 | firebase functions:secrets:set GCAL_TOKEN_KEY --data-file=- --project wheres-akash
   firebase deploy --only functions --project wheres-akash
   ```

7. **Connect:** /admin → Settings → Connect Google Calendar → tick calendars, pick a category for each → Save and sync.

Admins for the functions are listed in `functions/src/admins.ts`; keep it in step with `firestore.rules`.
Disconnecting revokes Google's access and removes synced events (your own events are untouched).
