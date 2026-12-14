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

- **Organizer login:** `katadmin` / `katadmin1204`
- **Sample accounts (after clicking "Add sample participants"):** `demo0`–`demo6` / `demo123`
