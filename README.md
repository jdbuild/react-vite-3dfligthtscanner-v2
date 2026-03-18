# Generated Flight Tracker

Codex-CLi generated A GitHub-ready 3D flight tracking web app built with React, Vite, Three.js, and OpenSky data.

## Overview

This project renders live aircraft positions on an interactive 3D globe with:

- OpenSky flight data integration
- automatic mock-data fallback for local testing
- smooth spherical interpolation between updates
- clickable aircraft markers
- Europe as the default startup region
- 5-minute refresh cycle with countdown timer

## Tech Stack

- React
- Vite
- Three.js
- `@react-three/fiber`
- `@react-three/drei`
- `@react-three/postprocessing`

## Getting Started

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Create a production build:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

## Environment

Copy `.env.example` to `.env` if you want to override the defaults.

Available variables:

```bash
VITE_OPENSKY_BASE_URL=/api/opensky
VITE_OPENSKY_PROXY_TARGET=https://opensky-network.org
VITE_OPENSKY_POLL_MS=300000
VITE_MAX_FLIGHTS=900
```

## Notes

- OpenSky browser access may be limited by CORS or rate limits depending on deployment.
- If the OpenSky request fails, the app automatically falls back to generated mock flights so the UI remains testable.
- Earth textures are currently loaded from the Three.js examples texture source at runtime.

## Project Structure

```text
src/
  components/
  lib/
  App.jsx
  main.jsx
```

## Status

Production build verified with:

```bash
npm run build
```
