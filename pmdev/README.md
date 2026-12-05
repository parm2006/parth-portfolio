# Personal website (`parthmohnot.dev`)

Public portfolio website for `parthmohnot.dev`. The repository-root `README.md` remains the GitHub project index.

## Stack

- **Build:** Vite (vanilla JavaScript + HTML + CSS)
- **Motion & scroll:** GSAP (`ScrollTrigger`) and Lenis smooth scroll
- **3D Solar System hero:** Three.js (Conduit as the central sun plus 9 procedurally textured planets from Mercury to Pluto with dotted orbital paths, twinkling starfield, and click-and-drag rotation; falls back to an inline SVG solar system when WebGL is unavailable or `prefers-reduced-motion` is enabled)
- **Client-hosted Pilot demo:** `@mediapipe/tasks-vision` (`FaceLandmarker`) with self-hosted WASM and `face_landmarker.task` in `public/mediapipe/`, warmed in the background on idle and activated on user click
- **Typography:** `@fontsource-variable/bricolage-grotesque` and `@fontsource-variable/jetbrains-mono`

## Running locally

```bash
cd pmdev
npm install
npm run dev
```

To build and preview the production bundle:

```bash
npm run build
npm run preview
```

## Vercel configuration

Set the Vercel project's **Root Directory** to `pmdev`. `pmdev/vercel.json` configures `npm run build`, `npm install`, `dist`, and long-term `immutable` cache headers for `/assets/*` and `/mediapipe/wasm/*`.

## Design & content principles

- **No hidden content:** Every project, experience entry, and explanation stays rendered in the page flow. Navigation links, category highlight chips, SER commands, and `⌘K` scroll to or highlight items rather than hiding them.
- **Client-side safety & privacy:** Both the Pilot camera demo and the Terraria pixel-to-block preview run strictly client-side in the browser with zero server uploads.
- **Assets & retired art:** `public/assets/` ships the real Conduit and Freezlit icons, the cropped IdeaQueue sticky note (`ideaqueue-note.png`), and organization marks for the timeline. `legacy-art/` retains earlier generated concept illustrations out of the build.
