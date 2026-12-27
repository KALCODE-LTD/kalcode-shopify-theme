# KALCODE product assistant — deploy in 5 minutes

This is the backend for the "AI product assistant" section in your Shopify theme.
It runs on Cloudflare Workers (free tier is plenty).

## 1. Prerequisites
- A free Cloudflare account: https://dash.cloudflare.com/sign-up
- An Anthropic API key: https://console.anthropic.com/settings/keys
- Node.js 18+ installed

## 2. Deploy
```bash
cd worker
npm install -g wrangler        # once
wrangler login                 # opens your browser
wrangler secret put ANTHROPIC_API_KEY   # paste your key when prompted
wrangler deploy
```
The last command prints a URL like `https://kalcode-assistant.<your-subdomain>.workers.dev`.

## 3. Connect it to the theme
In Shopify admin → Online Store → Themes → *KALCODE — AI assistant + golden spiral* → Customize.
Open the **AI product assistant** section and paste the Worker URL into **Assistant endpoint URL**. Save.

## 4. Turn on lead capture (recommended)
The assistant collects name, company, contact and project details and can save each lead as a **Customer** in Shopify (tagged `lead`, with the conversation in the notes).

1. Shopify admin → Settings → Apps and sales channels → **Develop apps** → Create an app (e.g. "KALCODE Assistant").
2. Configure Admin API scopes: tick **read_customers** and **write_customers**. Save, then **Install app**.
3. Copy the Admin API access token (shown once) and run: `wrangler secret put SHOPIFY_ADMIN_TOKEN`
4. `wrangler deploy` again.

Optional: set `LEAD_WEBHOOK_URL` in `wrangler.toml` to also push leads to Zapier / Make / your CRM.

Edit `SERVICES_CONTEXT` in `wrangler.toml` to change what the consultant knows (timelines, offers, wording).

## 5. If you use a custom domain
Edit `ALLOWED_ORIGINS` in `wrangler.toml` to include it (comma-separated), then `wrangler deploy` again.

## Notes
- The worker reads your live catalogue from `/products.json` every 5 minutes, so new products and price changes show up automatically. Only active, published products are visible to it.
- Change `MODEL` or the system prompt in `src/index.js` to adjust tone or rules.
- Test locally: `wrangler dev` then
  `curl -X POST http://localhost:8787 -H 'Content-Type: application/json' -d '{"question":"What can I customise?"}'`
