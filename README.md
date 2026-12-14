# Year End Party — Secret Santa 3D Experience

Interactive 3D Secret Santa gift exchange web app with foil pack tearing, reveal choreography, connected 3D lanyard + ID badge physics, live card preview, PNG card download, and an organizer dashboard.

## Project Structure

```
ITSCETSO/
├── index.html          # Main HTML shell
├── css/
│   ├── base.css        # Design tokens, theme, typography, buttons, inputs, dialogs, toasts
│   └── screens.css     # Screen layouts, blur/fade transitions, reveal dock, admin, mobile
└── js/
    ├── config.js       # Constants, teams, font loader, DOM & dialog helpers
    ├── artwork.js      # Procedural Canvas 2D card & foil pack renderer
    ├── store.js        # LocalStorage state, SHA-256 hashing, derangement & bipartite matching
    ├── scene3d.js      # Three.js scenes, pack tear timeline, connected 3D lanyard + badge physics
    ├── registration.js # 5-step registration flow & live tilting card preview
    ├── admin.js        # Organizer dashboard, participant CRUD, draw & CSV export
    └── app.js          # Router, sign-in, waiting/reveal choreography, confetti & boot
```

## Running Locally

You can either double-click `index.html` directly in your browser or serve the folder over HTTP:

```powershell
python -m http.server 8080
```

Then open `http://localhost:8080`.

## Deploying to Vercel with Firebase

The project includes a root `.env` for local builds and `.env.example` as a template. Vercel does not read a local `.env` file from your computer, so add the same seven `FIREBASE_*` values from `.env` under **Vercel → Project → Settings → Environment Variables**, for Production (and Preview if needed). The Vercel build creates the browser Firebase config and publishes the static site from `dist/`.

The production build uses Vercel's production domain as Firebase's `authDomain` and proxies `/__/auth/*` to the Firebase sign-in helper, so a full-page redirect can take over if the browser blocks the popup. Add that production domain under **Firebase Console → Authentication → Settings → Authorized domains**. In the Google OAuth client, also allow `https://<your-production-domain>/__/auth/handler` as an authorized redirect URI.

- **Organizer login:** `katadmin` / `katadmin1204`
- **Sample accounts (after clicking "Add sample participants"):** `demo0`–`demo6` / `demo123`
