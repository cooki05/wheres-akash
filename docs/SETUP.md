# Where's Akash? Setup, deployment and launch guide

_Your guess is as good as mine._

Live site: https://wheresakash.com (also https://wheres-akash.web.app)
Admin: https://wheresakash.com/admin, or the **Admin** tab once you're signed in.

## 1. How it fits together

| Piece | What it is | Where to manage it |
|---|---|---|
| App | React, TypeScript, Tailwind CSS, Vite | This repo, `src/` |
| Hosting | Firebase Hosting, project `wheres-akash` | [Firebase console](https://console.firebase.google.com/project/wheres-akash/hosting/sites) |
| Login | Firebase Authentication, Google sign-in | Authentication > Sign-in method |
| Database | Cloud Firestore, locked down by `firestore.rules` | Firestore Database |
| Domain | `wheresakash.com` in AWS Route 53 | Route 53 hosted zone `wheresakash.com` |
| Deploys | GitHub Actions, `.github/workflows/deploy.yml` | GitHub > Actions |

### Who can do what

- **Visitors** can only read: the profile, categories, public events, Busy Only time blocks (no details), public trips and visited cities. They can also send a hangout request.
- **Admins** (the Google accounts listed in `firestore.rules`) can read and change everything, including private events and hangout requests.
- The database enforces this, not just the app. Private events live in `events/`, which visitors can never read. Visitors read a cleaned copy in `publicEvents/`.
- Hangout requests are stored as `pending`. When an admin accepts one, it's added to the calendar as an all-day event that visitors only see as "Busy". Declining it again removes that event.

### Firestore collections

- `profile/main`: name, slogan, bio, current city, next destination
- `categories/{id}`: label, emoji and color for each category
- `events/{id}`: every event with full details (admin only)
- `publicEvents/{id}`: what visitors see (written automatically when you save an event)
- `trips/{id}`: trips; visitors only see ones marked public
- `visited/{id}`: cities visited
- `hangoutRequests/{id}`: requests from visitors (admin only to read)

## 2. Everyday use

- Sign in at `/admin` with an admin Google account.
- **Events:** tap **+ New**. Choose a category, then who can see it:
  - **Public:** visitors see everything.
  - **Busy only:** visitors see "Busy" at that time, with no title or details.
  - **Private:** visitors see nothing.
- Events can be all-day, span several days, or repeat daily, weekly, monthly or yearly.
- **Trips:** add a destination with **Find**, set dates, and choose whether it shows publicly. Every trip also appears on the Calendar as an all-day ✈️ Travel event (hidden trips show as "Busy"), so there's no need to add a separate Travel event. Add past cities under **Visited**.
- **Profile:** update your current city, next destination, slogan and bio.
- **Requests:** accept or decline. Accepting adds it to your calendar automatically (visitors see "Busy"); use **Edit calendar event** to change its time or visibility.
- **Settings:** rename categories, change their emoji and colors, and manage sample data.

## 3. Sample data

The live database starts empty. To test with fake data:

- Go to **Admin > Settings > Sample data** and tap **Add samples**. Every sample item is marked **SAMPLE** in the dashboard.
- **Before launch:** tap **Remove samples**. It deletes only items marked SAMPLE and leaves your own events alone.
- Check the homepage afterwards. The "Preview mode" banner disappears once no sample items are left.

The sample content itself lives in `src/lib/sampleData.ts`. It is only used by the Add samples button and as a fallback if Firebase isn't configured.

## 4. Deploying changes

- **Automatic:** every push to `main` builds the site, deploys it live and publishes `firestore.rules`.
- **Preview first:** open a pull request. The workflow comments a 7-day preview link on it.
- **Check a deploy:** GitHub > Actions, or the green tick next to the latest commit.

### Work on it locally (Mac)

The local copy lives in `~/TheLab/wheres-akash`.

```
cd ~/TheLab/wheres-akash
git pull
npm install
npm run dev
```

- Then open http://localhost:5173. Local sign-in works because `localhost` is an authorized domain.

### Manual deploy (fallback only)

```
cd ~/TheLab/wheres-akash
npm run build
firebase deploy --only hosting,firestore:rules --project wheres-akash
```

## 5. Admin accounts

- The admin list lives in `firestore.rules`, in `isAdmin()`. (Until the security-hardening PR is merged, it is also in `ADMIN_EMAILS` in `src/lib/firebaseConfig.ts`; keep both in sync.)
- To add or remove an admin, edit that list, commit and push to `main`. The workflow publishes the new rules.
- No one else can sign in to the dashboard, and changes made with anyone else's account are rejected by the database.

## 6. One-time setup reference

You don't need to repeat this. It's here in case the project is ever rebuilt.

### Firebase

- Create project `wheres-akash` (Analytics not needed).
- Authentication > Sign-in method: turn on **Google**.
- Authentication > Settings > Authorized domains: `localhost`, `wheres-akash.web.app`, `wheres-akash.firebaseapp.com`, `wheresakash.com`, `www.wheresakash.com`.
- Firestore Database: create in **production mode**, US location.
- Project settings > Your apps: add a **Web** app and copy its config into `src/lib/firebaseConfig.ts`. The config is public by design; the rules are what keep data safe.

### GitHub deploy key

- Firebase console > Project settings > Service accounts > **Generate new private key**.
- Save it as a repo secret, then delete the downloaded file:

```
gh secret set FIREBASE_SERVICE_ACCOUNT_WHERES_AKASH --repo cooki05/wheres-akash < ~/Downloads/YOUR-KEY-FILE.json
```

- In [Google Cloud IAM](https://console.cloud.google.com/iam-admin/iam?project=wheres-akash), give `firebase-adminsdk-fbsvc@wheres-akash.iam.gserviceaccount.com` these roles so CI can publish rules:
  - **Service Usage Consumer**
  - **Firebase Rules Admin**

### Custom domain (Route 53 + Firebase)

- Route 53 hosted zone `wheresakash.com` holds:
  - `wheresakash.com` **A** `199.36.158.100`
  - `wheresakash.com` **TXT** `"hosting-site=wheres-akash"`
  - `www.wheresakash.com` **CNAME** `wheres-akash.web.app`
- Firebase Hosting > **Add custom domain**:
  - `wheresakash.com` with **no redirect** (a redirect on the bare domain causes a loop)
  - `www.wheresakash.com` redirecting to `wheresakash.com`
- The SSL certificate is issued automatically, usually within an hour.

## 7. Troubleshooting

- **Sign-in fails with `auth/unauthorized-domain`:** add the site's domain under Authentication > Settings > Authorized domains.
- **Sign-in popup doesn't appear (iPhone or home-screen app):** the app switches to a full-page Google sign-in automatically.
- **"Missing or insufficient permissions":** the rules didn't publish, or the account isn't an admin. Check the latest **firestore-rules** job in GitHub Actions.
- **Site shows old content:** hard-refresh. `index.html` is never cached, so a reload picks up the new version.

## 8. Costs

- Firebase Hosting, Auth and Firestore: $0 at personal-site traffic on the free tier. Google Calendar sync uses Cloud Functions, which needs the pay-as-you-go (Blaze) plan; expect about $0 at this size. Setup steps: [README, Google Calendar sync](../README.md#google-calendar-sync).
- Route 53: about $0.50/month for the hosted zone, plus the yearly domain renewal.
