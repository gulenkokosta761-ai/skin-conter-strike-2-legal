# CS2 Skin Studio

Electron + React + TypeScript desktop catalog for Counter-Strike 2 finishes.

## Current scope

- Live skin catalog loaded from the public ByMykel CSGO-API dataset.
- Remote artwork fetched by the Electron main process and cached under the app user-data directory.
- Three.js / React Three Fiber model viewer for locally cached GLB assets.
- Search, weapon-category filters, favorites, wear/seed/StatTrak selection and JSON export.
- Hardened Electron boundary: context isolation, sandboxed renderer, no Node integration.

This repository starts as a visual skin-library and preview launcher. It does not contain a game-process injector, anti-cheat evasion, memory patching, or code that modifies the CS2 process.

## Requirements

- Windows 11
- Node.js 20.18+ or 22+
- npm 10+

## Development

```powershell
npm install
npm run dev
```

## Production build

```powershell
npm run build
npm run dist
```

The NSIS installer is written to `release/`.

## Asset sources

- Catalog metadata and artwork: https://github.com/ByMykel/CSGO-API
- Optional GLB weapon models: configure a direct public GLB URL in the model metadata. The viewer loads only user-configured/public model URLs and caches the result locally.

The upstream catalog is fetched at runtime; image assets are not committed to this repository.
