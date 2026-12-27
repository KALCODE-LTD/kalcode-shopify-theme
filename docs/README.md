# kalcode.com — static site
Served by GitHub Pages from this `docs/` folder. Pure HTML/CSS/JS, no build step.
- `index.html` — the whole homepage (hero, process, case studies, marquee, partners, KPIs, FAQ, CTA, footer, AI panel)
- `assets/story*.css|js` — identical copies of the Shopify theme's motion engine (`../theme/assets`), keep them in sync
- `assets/site.css|js` — replaces what the Shopify layout used to provide (fonts, header, footer, marquee builder)
- `assets/kalcode-assistant.js` — chat panel; set `data-endpoint` on `<kalcode-assistant>` in index.html to the deployed worker URL to enable the AI
- `CNAME` — custom domain for GitHub Pages
