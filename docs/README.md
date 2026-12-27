# kalcode.com — static site (GitHub Pages, served from this `docs/` folder)
Pure HTML/CSS/JS, no build step; deploys on push to `main`. Design follows the Osmo-style brief: light canvas, floating dark pill nav, violet/lime panels, centred big type, typing `<KALCODE/>` logo.
- `index.html` — the whole site
- `assets/kalcode.css` / `assets/kalcode.js` — design system + motion (typing logo, word masks, rolling buttons, drag strip, menu overlay, chat)
- `assets/kalcode-assistant.js` — chat panel; set `data-endpoint` on `<kalcode-assistant>` to the deployed Cloudflare worker URL to enable the AI
- `_fonts/` — self-hosted Inter Tight, Caveat, Open Sans 800, JetBrains Mono (OFL)
- `logo-animated.svg` — the motion logo as a standalone CSS-animated SVG; `favicon.svg`
- `_old/` — previous versions kept for reference (story page, v1 paper/ink design)
- `CNAME` — custom domain
