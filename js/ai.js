/* Manpreet's AI — home page "ask me anything" chat.
   Asks /api/ask (Claude, answering only from the site's content). If that isn't available
   (no API key yet, offline, rate-limited) it answers from the built-in replies below,
   so the chat always works. Every answer carries links to the right page. */
(() => {
  const root = document.getElementById('ask-ai');
  if (!root) return;
  const log = root.querySelector('.mai__log');
  const form = root.querySelector('.mai__form');
  const input = root.querySelector('.mai__in');
  const send = root.querySelector('.mai__send');
  const reset = root.querySelector('.mai__new');
  const UP = 'https://www.upwork.com/freelancers/~0199f7520e8c05b6f7';
  const history = []; // [{role:'user'|'assistant', text}]
  let busy = false;

  const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>';
  const GREETING = 'Hi! I’m Manpreet’s AI. Ask me about her work, prices, process or availability, and I’ll point you to the right page.';

  // only links to this site or the Upwork profile are ever shown
  const safeHref = (h) => {
    try {
      const u = new URL(h, location.origin);
      if (u.origin === location.origin || u.hostname === 'uiuxflow.co.in') return u.pathname + u.search + u.hash;
      if (u.href.startsWith(UP)) return UP;
    } catch (_) {}
    return null;
  };

  const scrollDown = () => { log.scrollTop = log.scrollHeight; };

  function addMe(text) {
    const m = document.createElement('div'); m.className = 'mai__m mai__m--me';
    const p = document.createElement('p'); p.className = 'mai__txt'; p.textContent = text;
    m.appendChild(p); log.appendChild(m); scrollDown();
  }
  function addAi(a) {
    const m = document.createElement('div'); m.className = 'mai__m';
    m.innerHTML = '<span class="mai__ava" aria-hidden="true"></span><div class="mai__body"></div>';
    const body = m.lastChild;
    const p = document.createElement('p'); p.className = 'mai__txt'; p.textContent = a.text; body.appendChild(p);
    const links = (a.links || []).map((l) => ({ label: String(l.label || '').slice(0, 40), href: safeHref(l.href) })).filter((l) => l.label && l.href).slice(0, 3);
    if (links.length) {
      const wrap = document.createElement('div'); wrap.className = 'mai__links';
      links.forEach((l) => {
        const el = document.createElement('a'); el.className = 'mai__link'; el.href = l.href;
        if (l.href.startsWith('http')) { el.target = '_blank'; el.rel = 'noopener'; }
        el.textContent = l.label; el.insertAdjacentHTML('beforeend', ARROW); wrap.appendChild(el);
      });
      body.appendChild(wrap);
    }
    if (a.source) { const s = document.createElement('span'); s.className = 'mai__src'; s.textContent = 'From: ' + String(a.source).slice(0, 60); body.appendChild(s); }
    log.appendChild(m); scrollDown();
  }
  function thinking(on) {
    const old = log.querySelector('.mai__wait'); if (old) old.remove();
    if (on) {
      const m = document.createElement('div'); m.className = 'mai__m mai__wait';
      m.innerHTML = '<span class="mai__ava" aria-hidden="true"></span><span class="mai__dots" aria-label="Thinking"><i></i><i></i><i></i></span>';
      log.appendChild(m); scrollDown();
    }
  }

  // built-in answers (used until the AI is connected, or if it is unavailable)
  function local(q) {
    const s = q.toLowerCase();
    const agency = /(agenc|white.?label|partner|retainer|overflow|studio|reseller)/.test(s);
    if (/(price|pricing|cost|charge|rate|budget|how much|\$|fee|quote)/.test(s) && !agency)
      return { text: 'A landing page is $99. Website design starts at $599 (up to 7 pages, 5 rounds of revisions), and product or SaaS design starts at $1,499.', links: [{ label: 'See pricing', href: '/services#pricing' }, { label: 'Get a quote', href: '/contact' }], source: 'Services · Pricing' };
    if (agency)
      return { text: 'Yes, Manpreet works white-label for agencies: overflow support at $23/hour, retainers from $799/month for 40 hours, or 10% off any project. Your brand on every file, with an NDA.', links: [{ label: 'White-label partnership', href: '/white-label' }, { label: 'Partner form', href: '/white-label#partner-form' }], source: 'White-label page' };
    if (/(saas|dashboard|web ?app|product design|platform)/.test(s))
      return { text: 'SaaS dashboards and web apps are her core work: user flows, dashboards, design systems and clickable prototypes in Figma. Two good examples are NexusFlow and FlowDeck.', links: [{ label: 'NexusFlow case study', href: '/work/nexusflow-workflow-saas-dashboard' }, { label: 'FlowDeck case study', href: '/work/flowdeck-ai-workspace-saas' }], source: 'Work · Services' };
    if (/(mobile|ios|android|app design)/.test(s))
      return { text: 'Yes, she designs mobile apps too, from onboarding to full app flows. Metapixel and MONEO are two examples.', links: [{ label: 'Metapixel case study', href: '/work/metapixel-crypto-banking-app' }, { label: 'MONEO case study', href: '/work/moneo-ai-finance-app' }], source: 'Work' };
    if (/(shopify|woocommerce|store|e-?commerce|shop)/.test(s))
      return { text: 'Yes, Shopify and WooCommerce stores are a big part of her work, designed to convert: product pages, collections, cart and checkout.', links: [{ label: 'See my work', href: '/work' }, { label: 'Services', href: '/services' }], source: 'Services' };
    if (/(how long|timeline|time|fast|deadline|deliver|when|days|weeks)/.test(s))
      return { text: 'It depends on the scope. After a free intro call she sends a clear quote with the timeline and deliverables, so you know exactly when you’ll get it.', links: [{ label: 'Book a free call', href: '/contact' }], source: 'Contact · FAQ' };
    if (/(revision|change|edit)/.test(s))
      return { text: 'The landing page includes 2 rounds of revisions and website design includes 5. For product and SaaS work, revision rounds are agreed in your quote.', links: [{ label: 'See pricing', href: '/services#pricing' }], source: 'Pricing · FAQ' };
    if (/(who|about|experience|year|upwork|certif|where|based|india|mohali|review|rating)/.test(s))
      return { text: 'Manpreet has freelanced since 2021, is Top Rated on Upwork with 100% Job Success and a 5.0 rating, holds the Google UX Design Certificate, and works from Mohali, India for clients worldwide.', links: [{ label: 'About me', href: '/about' }, { label: 'Upwork profile', href: UP }], source: 'About' };
    if (/(work|portfolio|project|case|example|best)/.test(s))
      return { text: 'You can browse 26 case studies: SaaS dashboards, e-commerce and Shopify stores, landing pages and mobile apps.', links: [{ label: 'See my work', href: '/work' }], source: 'Work' };
    if (/(tool|figma|framer|webflow|develop|code|build)/.test(s))
      return { text: 'She designs in Figma and hands off developer-ready files. Development isn’t included in her prices, but she can recommend developers.', links: [{ label: 'Services', href: '/services' }, { label: 'Contact', href: '/contact' }], source: 'Services' };
    if (/(hire|contact|start|talk|call|email|reach|available|availability)/.test(s))
      return { text: 'Send a short message about your project and Manpreet replies within 3–4 hours. The first call is free.', links: [{ label: 'Contact me', href: '/contact' }], source: 'Contact' };
    if (/^(hi|hello|hey|namaste|sat sri akal)\b/.test(s))
      return { text: 'Hello! What would you like to know: prices, her work, how she works, or how to start a project?', links: [{ label: 'See pricing', href: '/services#pricing' }, { label: 'See my work', href: '/work' }], source: '' };
    return { text: 'Good question. I don’t want to guess on that one, so Manpreet will answer you personally. It usually takes 3–4 hours.', links: [{ label: 'Ask Manpreet directly', href: '/contact' }], source: '' };
  }

  async function remote(q) {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 15000);
    try {
      const r = await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q, history: history.slice(-6) }), signal: ctrl.signal });
      if (!r.ok) return null;
      const a = await r.json();
      return a && typeof a.text === 'string' && a.text.trim() ? a : null;
    } catch (_) { return null; } finally { clearTimeout(t); }
  }

  async function ask(q) {
    q = q.trim().slice(0, 300);
    if (!q || busy) return;
    busy = true; send.disabled = true; input.value = '';
    addMe(q); thinking(true);
    const started = Date.now();
    let a = await remote(q);
    if (!a) a = local(q);
    const wait = 700 - (Date.now() - started); if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    thinking(false); addAi(a);
    history.push({ role: 'user', text: q }, { role: 'assistant', text: a.text });
    busy = false; send.disabled = false;
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); ask(input.value); });
  reset.addEventListener('click', () => { log.innerHTML = ''; history.length = 0; addAi({ text: GREETING }); input.focus({ preventScroll: true }); });

  // rotating example questions in the input
  const PH = ['Ask about prices…', 'Do you design SaaS dashboards?', 'Can you work with my agency?', 'How fast can you deliver?', 'Show me your best work'];
  let ph = 0;
  setInterval(() => { if (document.activeElement !== input && !input.value) { ph = (ph + 1) % PH.length; input.placeholder = PH[ph]; } }, 2600);

  addAi({ text: GREETING });
})();
