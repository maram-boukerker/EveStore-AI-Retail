# Eve Ops Desktop (Electron)

## Dev workflow

From `frontend/`:

```bash
npm run dev:ops:desktop
```

This starts:

- Ops CRA renderer on `http://localhost:4310`
- Electron shell, which waits for port `4310` and then launches

## Packaging workflow (macOS)

Before packaging, provide the app icon:

- `frontend/electron/assets/icon.icns`

Set explicit backend URL (packaged app does not use CRA proxy):

```bash
REACT_APP_API_BASE_URL=https://your-backend-host npm run package:ops:dir
REACT_APP_API_BASE_URL=https://your-backend-host npm run package:ops:mac
```

## Artifacts

- Unpacked app (for local QA): `frontend/dist-ops-desktop/mac-arm64/Eve Ops.app` (or `mac/` on Intel)
- macOS installer: `.dmg` in `frontend/dist-ops-desktop`
