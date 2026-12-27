/**
 * KALCODE product assistant — Cloudflare Worker
 *
 * POST { question, history } → { answer, products: [{title,url,image,price}] }
 *
 * - Pulls the live catalogue from the store's public /products.json (only
 *   active, published products appear there), cached for a few minutes.
 * - Sends the catalogue + question to Claude with a strict "products only"
 *   system prompt.
 * - Returns JSON the theme section renders.
 *
 * Secrets (set with `wrangler secret put`):
 *   ANTHROPIC_API_KEY      required
 *   SHOPIFY_ADMIN_TOKEN    optional — saves leads as Shopify customers (needs write_customers + read_customers)
 * Vars (in wrangler.toml):
 *   SERVICES_CONTEXT       what the company builds, for the consultant persona
 *   LEAD_WEBHOOK_URL       optional — also POST each lead to Zapier/Make/etc.
 * Vars (in wrangler.toml):
 *   SHOP_DOMAIN     e.g. 5804d3-d8.myshopify.com
 *   ALLOWED_ORIGINS comma-separated list of storefront origins allowed to call this
 *   ASSISTANT_NAME  display name used in the prompt
 */

const MODEL = 'claude-sonnet-4-6';
const CACHE_TTL_MS = 5 * 60 * 1000;

let catalogueCache = { at: 0, text: '', byHandle: new Map() };

export default {
  async fetch(request, env) {
    const cors = corsHeaders(request, env);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return json({ error: 'POST only' }, 405, cors);

    let body;
    try { body = await request.json(); } catch { return json({ error: 'Invalid JSON' }, 400, cors); }

    const question = String(body.question || '').trim().slice(0, 500);
    if (!question) return json({ error: 'Missing question' }, 400, cors);
    const history = sanitizeHistory(body.history);

    try {
      const catalogue = await getCatalogue(env).catch((e) => { console.error(e); return { text: '(catalogue temporarily unavailable)', byHandle: new Map() }; });
      const result = await askClaude(env, catalogue, question, history);
      return json(result, 200, cors);
    } catch (err) {
      console.error(err);
      return json({ answer: "Sorry, I couldn't reach the catalogue just now. Please try again.", products: [] }, 200, cors);
    }
  },
};

/* ---------- Catalogue ---------- */

async function getCatalogue(env) {
  if (Date.now() - catalogueCache.at < CACHE_TTL_MS && catalogueCache.text) return catalogueCache;

  const products = [];
  for (let page = 1; page <= 5; page++) {
    const res = await fetch(`https://${env.SHOP_DOMAIN}/products.json?limit=250&page=${page}`, {
      headers: { 'User-Agent': 'kalcode-assistant' },
    });
    if (!res.ok) throw new Error(`products.json ${res.status}`);
    const data = await res.json();
    products.push(...(data.products || []));
    if ((data.products || []).length < 250) break;
  }

  const byHandle = new Map();
  const lines = products.map((p) => {
    const variants = p.variants || [];
    const prices = variants.map((v) => parseFloat(v.price)).filter((n) => !isNaN(n));
    const min = Math.min(...prices), max = Math.max(...prices);
    const priceStr = prices.length ? (min === max ? `${min.toFixed(2)}` : `${min.toFixed(2)}–${max.toFixed(2)}`) : 'n/a';
    const available = variants.some((v) => v.available);
    const options = (p.options || [])
      .filter((o) => o.name !== 'Title')
      .map((o) => `${o.name}: ${o.values.join(', ')}`)
      .join('; ');
    const desc = stripHtml(p.body_html || '').slice(0, 900);

    byHandle.set(p.handle, {
      title: p.title,
      url: `https://${env.SHOP_DOMAIN}/products/${p.handle}`,
      image: p.images?.[0]?.src ? p.images[0].src.replace(/(\.[a-z]+)(\?.*)?$/i, '_400x$1') : null,
      price: priceStr === 'n/a' ? '' : `From ${min.toFixed(2)}`,
    });

    return [
      `### ${p.title}`,
      `handle: ${p.handle}`,
      `type: ${p.product_type || '-'} | tags: ${(p.tags || []).join(', ') || '-'}`,
      `price: ${priceStr} | in stock: ${available ? 'yes' : 'no'}`,
      options ? `options: ${options}` : null,
      `description: ${desc || '-'}`,
    ].filter(Boolean).join('\n');
  });

  catalogueCache = { at: Date.now(), text: lines.join('\n\n'), byHandle };
  return catalogueCache;
}

function stripHtml(html) {
  return html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
}

/* ---------- Claude ---------- */

async function askClaude(env, catalogue, question, history) {
  const name = env.ASSISTANT_NAME || 'KALCODE';
  const services = env.SERVICES_CONTEXT || '';
  const system = `You are the consultant for ${name}, a custom software development and IT services company (ERPs, CRMs, mobile apps, AI agents, cloud, automation, integrations) that also sells software products online.

Your two jobs:
1. Answer questions about what ${name} builds and sells, using ONLY the SERVICES and CATALOGUE below. Be specific and technically credible (architecture, stack, timelines, process) but never invent client names, prices or guarantees that aren't listed. If something isn't covered, say the team will confirm.
2. Convert interested visitors into leads. When someone describes a project, is asking for a quote, or shows buying intent, gather naturally — one or two questions at a time, never as a form dump — their: name, company, email or phone (at least one), what they want built, rough timeline, and budget range if they're willing. Confirm what you've got back to them. Do not nag; if they only want information, just help.

Rules:
- Stay on topic: decline anything unrelated to ${name}'s services or products in one friendly sentence and steer back.
- Plain text, short paragraphs, no markdown headings.
- Mention product handles in "product_handles" when you recommend catalogue products so the shop can show cards.
- "lead" must contain every detail collected so far across the whole conversation (merge earlier turns). Set "lead_complete" to true only once you have a name AND (email OR phone) AND a description of the project.

Respond ONLY with a JSON object of this exact shape and nothing else:
{"answer": "<reply to the visitor>", "product_handles": ["<handle>"], "lead": {"name": "", "company": "", "email": "", "phone": "", "project": "", "timeline": "", "budget": ""}, "lead_complete": false}

SERVICES:
${services}

CATALOGUE:
${catalogue.text}`;

  const messages = [...history, { role: 'user', content: question }];

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({ model: MODEL, max_tokens: 900, system, messages }),
  });
  if (!res.ok) throw new Error(`Anthropic ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const text = (data.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('');

  let parsed;
  try {
    parsed = JSON.parse(text.replace(/^```json|```$/g, '').trim());
  } catch {
    const m = text.match(/\{[\s\S]*\}/);
    parsed = m ? safeJson(m[0]) : null;
  }
  const answer = parsed?.answer || text || "Sorry, I didn't catch that.";
  const handles = Array.isArray(parsed?.product_handles) ? parsed.product_handles : [];
  const products = handles.map((h) => catalogue.byHandle.get(h)).filter(Boolean).slice(0, 4);

  let lead_saved = false;
  const lead = parsed?.lead || null;
  if (parsed?.lead_complete && lead && lead.name && (lead.email || lead.phone)) {
    lead_saved = await saveLead(env, lead, [...history, { role: 'user', content: question }, { role: 'assistant', content: answer }]);
  }
  return { answer, products, lead_saved };
}

/* ---------- Lead capture ---------- */

async function saveLead(env, lead, convo) {
  const summary = convo.map((m) => `${m.role === 'user' ? 'Visitor' : 'Assistant'}: ${m.content}`).join('\n').slice(0, 4000);
  const note = [
    `Source: website AI consultant`,
    `Company: ${lead.company || '-'}`,
    `Project: ${lead.project || '-'}`,
    `Timeline: ${lead.timeline || '-'}`,
    `Budget: ${lead.budget || '-'}`,
    ``, `--- Conversation ---`, summary,
  ].join('\n');
  let ok = false;

  // 1) Shopify customer (needs SHOPIFY_ADMIN_TOKEN with write_customers)
  if (env.SHOPIFY_ADMIN_TOKEN) {
    try {
      const [first, ...rest] = String(lead.name).trim().split(/\s+/);
      const input = { firstName: first, lastName: rest.join(' ') || undefined, note, tags: ['lead', 'ai-consultant'] };
      if (lead.email) input.email = lead.email;
      if (lead.phone) input.phone = normalisePhone(lead.phone);
      const q = `mutation($input: CustomerInput!) { customerCreate(input: $input) { customer { id } userErrors { field message } } }`;
      const r = await fetch(`https://${env.SHOP_DOMAIN}/admin/api/2025-07/graphql.json`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': env.SHOPIFY_ADMIN_TOKEN },
        body: JSON.stringify({ query: q, variables: { input } }),
      });
      const j = await r.json();
      const errs = j?.data?.customerCreate?.userErrors || [];
      if (j?.data?.customerCreate?.customer) ok = true;
      else if (errs.some((e) => /taken|already/i.test(e.message)) && lead.email) {
        // existing customer: append the note via search + update
        const s = await fetch(`https://${env.SHOP_DOMAIN}/admin/api/2025-07/graphql.json`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': env.SHOPIFY_ADMIN_TOKEN },
          body: JSON.stringify({ query: `{ customers(first: 1, query: "email:${lead.email}") { nodes { id note } } }` }),
        });
        const c = (await s.json())?.data?.customers?.nodes?.[0];
        if (c) {
          const u = await fetch(`https://${env.SHOP_DOMAIN}/admin/api/2025-07/graphql.json`, {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': env.SHOPIFY_ADMIN_TOKEN },
            body: JSON.stringify({ query: `mutation($input: CustomerInput!) { customerUpdate(input: $input) { customer { id } userErrors { message } } }`,
              variables: { input: { id: c.id, note: `${new Date().toISOString().slice(0, 10)} — new enquiry\n${note}\n\n${c.note || ''}`.slice(0, 5000), tags: ['lead', 'ai-consultant'] } } }),
          });
          ok = !!(await u.json())?.data?.customerUpdate?.customer;
        }
      } else console.error('customerCreate', JSON.stringify(errs));
    } catch (e) { console.error('shopify lead', e); }
  }

  // 2) Optional webhook (Zapier / Make / your own endpoint)
  if (env.LEAD_WEBHOOK_URL) {
    try {
      const r = await fetch(env.LEAD_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...lead, note, at: new Date().toISOString() }) });
      ok = ok || r.ok;
    } catch (e) { console.error('webhook', e); }
  }
  return ok;
}

function normalisePhone(p) {
  const d = String(p).replace(/[^\d+]/g, '');
  return d.startsWith('+') ? d : d.startsWith('00') ? '+' + d.slice(2) : d.startsWith('0') ? '+971' + d.slice(1) : '+' + d;
}

function safeJson(s) { try { return JSON.parse(s); } catch { return null; } }

/* ---------- Helpers ---------- */

function sanitizeHistory(h) {
  if (!Array.isArray(h)) return [];
  return h
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-8)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 1000) }));
}

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const ok = allowed.length === 0 || allowed.includes(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin || '*' : 'null',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function json(obj, status, extra = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json', ...extra },
  });
}
