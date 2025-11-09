# Connect-X Prototype Preview

This repository contains a lightweight Vite + React workspace that renders the Connect-X community PWA prototype. It is intended for quick canvas-style previews while iterating on the interface.

## Prerequisites

- Node.js 18 or newer
- npm 9+

> **Note:** The execution environment used for automated evaluation does not allow outbound network access, so `npm install` will fail there. Run the commands locally instead.

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the canvas preview server:
   ```bash
   npm run dev
   ```
   The dev server is configured to listen on all interfaces so it can be opened from external browsers when running in a container. By default it will be available at <http://localhost:5173>.

## Building for Production

To generate a production build:

```bash
npm run build
```

The output will be placed in the `dist/` directory.

## Available Scripts

- `npm run dev` – launches the interactive preview (canvas) workspace powered by Vite.
- `npm run build` – type-checks the project and bundles the production assets.
- `npm run preview` – serves the production build for inspection.

