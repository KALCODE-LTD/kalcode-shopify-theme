# KALCODE — "Idea to Reality" Shopify theme: handoff

**Store:** 5804d3-d8.myshopify.com (kalcode.com) · **Base theme:** Shopify **Tinker** (Horizon family, Liquid + web components)
**Working theme:** "KALCODE — Idea to Reality v4 (mobile fix)" · theme ID `199311262070` · UNPUBLISHED at last check
**Status:** store is currently frozen on an unpaid Shopify bill. Once paid, the theme is intact on Shopify and can be downloaded whole
(Online Store → Themes → ⋯ → Download theme file). This bundle is a partial local reconstruction; see "What's in this bundle" below.

---

## 1. What the homepage is

A dark, scroll-driven, single-page "story" homepage on top of Tinker. Section order (`templates/index.json`):

```
void → strategy → preprod → postprod → public → projects → marquee → partners → kpi → faq → cta → spiral → assistant → fcta
```

| key | section type | what it does |
|---|---|---|
| `void` | `story-void` | Pinned hero. Headline "An idea has no life." fades → 3-layer isometric wireframe (Data / Services & APIs / Interface) draws in via stroke-dashoffset while the BIG title swaps to each layer name and a caption narrates it → final message "KALCODE gives it one. / From wireframe to working product." |
| `strategy`, `preprod`, `postprod`, `public` | `story-stage` ×4 | The four process acts (01–04), each with heading, text, 3 cards, and an animated visual (`blueprint` / `colour` / `code` / `launch`). `flip` alternates layout side. |
| `projects` | `story-projects` | Pinned horizontal-scroll case-study track, 13 cards (p1–p13), scrubbed by vertical scroll. |
| `marquee` | `story-marquee` | Two counter-scrolling text marquees + one big-word row. Vintage dark palette: bg `#0b0a08`, fg `#efe6d2`, accent `#d9a441`, border `#3d3324`. |
| `partners` | `story-partners` | Scrolling partner-logo marquee (5 logos) + counter-scrolling "Technologies we build with" row. |
| `kpi` | `story-kpi` | Light section. 4 animated counters + ROI bar. |
| `faq` | `story-faq` | Light section. Accordion FAQ (10 Q&As) + FAQPage & Organization/ProfessionalService JSON-LD for SEO/GEO. |
| `cta` | `story-cta` | Light section. Heading + 2 buttons (WhatsApp consult / view products). |
| `spiral` | `golden-spiral` | Golden-ratio product tile grid. |
| `assistant` | `kalcode-ai-assistant` | Inline AI product/consultant chat (talks to a Cloudflare Worker endpoint; blank = demo mode). |
| `fcta` | `story-floating-cta` | The "Talk to our team" CTA + slide-in AI consultant panel. Desktop: JS mounts the button INSIDE the header's right-hand cluster. Mobile: fixed bottom-right. Animated gradient border. |

Shared assets:
- `assets/story.css` — all layout/motion styles for every story section + floating CTA + responsive breakpoints.
- `assets/story-hero.css` — hero (void) phase choreography.
- `assets/story-extra.css` — partners marquee, FAQ accordion, marquee colour overrides **(not in this bundle — see §3)**.
- `assets/story.js` — scroll engine: scroll-progress `--p` per `[data-scene]`, fixed-position pinning (`is-pinned` / `is-after`), reveal observers, counters, horizontal track `--x`, CTA mounting.
- `assets/kalcode-assistant.js` — `<kalcode-assistant>` web component **(not in this bundle — see §3)**.

---

## 2. Hard-won technical decisions (do not undo)

1. **No `position: sticky` for pinning.** Tinker wraps the page in `.page-wrapper` and the nested overflow context made sticky fail unpredictably (worked on desktop preview, broke on real phones). `story.js` computes the section's scroll progress and toggles `.is-pinned` (`position: fixed; top:0`) / `.is-after` (`position:absolute; bottom:0`) on `.void__stage` and `.hs__pin`. CSS v13.
2. **Desktop scrolls `.page-wrapper`, not `window`.** `getScroller()` detects it; a capture-phase `document` scroll listener is a safety net.
3. **Pinned layers are `pointer-events: none`** (CSS v16). A `position:fixed` layer's wheel events target the locked window, not `.page-wrapper`, so the page dead-stopped on desktop the moment a scene pinned. Scenes hold nothing clickable, so this is safe.
4. **Header must stack above pinned scenes**: `.header-section { z-index: 900 }`, pinned stages `z-index:1`; hero top-anchored text offset by `var(--header-height)`.
5. **Hero caption/title timing**: each of the 3 layers owns an exclusive third of the build phase (`--seg-start/--seg-end`, ×18 slope, 0.055 crossfade) so two captions never show at once.
6. **Projects section is sized in `dvh` units** (CSS v8) so the heading + cards always fit inside one pinned screen; mobile also uses the scrubbed track (not native swipe).
7. **Text-scrambler in `theme.liquid`** is scoped to short, single-line UI text (SKIP list includes all story sections) — earlier it broke paragraphs.
8. **Header colours**: white bar, `#0a0a0a` text; menu links invert to black-on-white → white-on-black on hover/focus/open (inline `<style>` in `layout/theme.liquid`).
9. **Sharp corners everywhere** (`border-radius: 0 !important` on cards/buttons/tags) — deliberate brand choice.

---

## 3. What's in this bundle vs. what's only on Shopify

**Verbatim, final versions (exactly what was last pushed):**
- `assets/story.css`, `assets/story-hero.css`, `assets/story.js`
- `sections/story-void.liquid`, `sections/story-floating-cta.liquid`
- `sections/golden-spiral.liquid`, `sections/kalcode-ai-assistant.liquid`
- `sections/header-group.json`, `layout/theme.liquid`, `templates/index.json`

**NOT in this bundle — only recoverable from Shopify once the store unfreezes:**
- `sections/story-stage.liquid`, `story-projects.liquid`, `story-marquee.liquid`, `story-partners.liquid`, `story-kpi.liquid`, `story-faq.liquid`, `story-cta.liquid`
- `assets/story-extra.css`, `assets/kalcode-assistant.js`

If these must be rebuilt before then, `templates/index.json` is the exact spec of their settings/blocks (every `id` the schema must expose), and `story.css` already contains all their styles (class names: `.stage__*`, `.vis-*`, `.hs__*`, `.proj*`, `.mq*`, `.partners__*`, `.kpi__*`, `.cta__*`). The missing pieces are only the Liquid markup + schema that emit those classes, the FAQ accordion/JSON-LD, and the assistant web component. Conventions they follow:
- Every section: `{{ 'story.css' | asset_url | stylesheet_tag }}` + `<script src="{{ 'story.js' | asset_url }}" defer>`; root `<section class="story <name>" style="--st-bg:…; --st-fg:…">` with `.story__inner`, `.story__kicker`, `.story__h`, `.story__p`.
- Reveal-on-scroll elements use class `rv` (+ `rv--scale` / `rv--line`, `--d` delay var); `story.js` toggles `.in`. Counters use `data-count="59"`.
- Pinned/scrubbed sections carry `data-scene`; `story-projects` wraps content in `.hs > .hs__pin > (.hs__head, .hs__track > .proj…, .hs__hint)`.
- Marquee: `.mq > .mq__inner > .mq__row(.mq__row--big|--rev) > span…` with `--dur` from `speed`.

---

## 4. Backend (AI assistant)
Cloudflare Worker in `../worker/` (`src/index.js`, `wrangler.toml`, `README.md`). Deploy with Wrangler, then paste the worker URL into the `endpoint` setting of both `kalcode-ai-assistant` and `story-floating-cta`. Not yet deployed as of this handoff.

## 5. Open to-dos
- Pay Shopify balance → unfreeze → download full theme zip → publish v4.
- Deploy the Worker; set `endpoint` on both assistant sections.
- FAQ section: fill `email` (reach@kalcode.com); `same_as` already has LinkedIn + Facebook.
- Homepage meta title/description: Online Store → Preferences (not a theme file).
- Contact points everywhere: WhatsApp +971 52 304 3799 (wa.me/971523043799) and reach@kalcode.com — set in `templates/index.json` (faq.phone/email, cta.btn_1_link, fcta.whatsapp) and in `docs/`.
