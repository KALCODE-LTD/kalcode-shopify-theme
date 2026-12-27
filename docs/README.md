# kalcode.com — static site (GitHub Pages, served from this `docs/` folder)
Pure HTML/CSS/JS, no build step, deploys on push to `main`.
- `index.html` — the whole site (hero, capabilities + industries, process, work strip, results, partners, FAQ, contact, chat panel)
- `assets/kalcode.css` / `assets/kalcode.js` — design system + motion (word masks, rolling buttons, panel grounds, read line, typing logo, drag strip)
- `assets/kalcode-assistant.js` — chat panel; set `data-endpoint` on `<kalcode-assistant>` to the deployed Cloudflare worker URL to enable the AI (otherwise it runs in concierge mode and hands off to WhatsApp/email)
- `logo-animated.svg` — the motion logo as a standalone file (CSS-animated, works in `<img>`); `favicon.svg`
- `_old/index-story.html` — the previous "Idea to Reality" static page, kept for reference (uses `assets/story*.css|js`, `site.css|js`)
- `CNAME` — custom domain
