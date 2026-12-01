/* Manpreet's AI — home page "ask me anything" chat.
   1. Asks /api/ask (Claude, answering only from the site's own content), when an API key is set.
   2. Otherwise (no key yet, offline, rate-limited) it answers from the knowledge base below,
      built only from facts published on this site. Every answer carries links to the right page.
   Anything the site doesn't say is passed to Manpreet personally instead of guessed. */
(() => {
  const root = document.getElementById('ask-ai');
  if (!root) return;
  const log = root.querySelector('.mai__log');
  const form = root.querySelector('.mai__form');
  const input = root.querySelector('.mai__in');
  const send = root.querySelector('.mai__send');
  const reset = root.querySelector('.mai__new');
  const UP = 'https://www.upwork.com/freelancers/~0199f7520e8c05b6f7';
  const CAL = 'https://calendar.google.com/calendar/appointments/schedules/AcZssZ1UZaHdWdPZfNbz6EbeKSVkB_2joCzfSsNoj5VowWSXTNTKhWIxMsYi6u_b1enccbM40qFm4Rm3';
  const SOCIAL = {
    instagram: 'https://www.instagram.com/uiuxflow.design19/',
    youtube: 'https://www.youtube.com/@UIUXFlow19',
    linkedin: 'https://www.linkedin.com/in/manpreet-kaur-uiux/',
    behance: 'https://www.behance.net/uiuxflow19',
  };
  const OUTSIDE = [UP, CAL, ...Object.values(SOCIAL)];
  const history = []; // [{role:'user'|'assistant', text}]
  let busy = false;
  let lastTopic = null;

  const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>';
  const GREETING = 'Hi! I’m Manpreet’s AI. Ask me about her work, prices, process, location or availability, and I’ll point you to the right page.';

  // only this site, the free-audit popup, Upwork, the booking calendar and Manpreet's own profiles are ever linked
  const safeHref = (h) => {
    if (h === '#free-audit') return h;
    try {
      const u = new URL(h, location.origin);
      if (u.origin === location.origin || u.hostname === 'uiuxflow.co.in') return u.pathname + u.search + u.hash;
      const hit = OUTSIDE.find((o) => u.href.startsWith(o));
      if (hit) return hit;
    } catch (_) {}
    return null;
  };

  const scrollDown = () => { log.scrollTo({ top: log.scrollHeight, behavior: 'smooth' }); };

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
        if (l.href === '#free-audit') {
          if (window.maiOpenAudit) el.addEventListener('click', (e) => { e.preventDefault(); window.maiOpenAudit(); });
          else el.href = '/?audit=1'; // the audit form lives on the home page
        } else if (l.href.startsWith('http')) { el.target = '_blank'; el.rel = 'noopener'; }
        else {
          // a link to the page we're already on scrolls to the section (Contact → the form) instead of reloading
          const u = new URL(l.href, location.origin);
          const here = u.pathname.replace(/\.html$/, '').replace(/\/$/, '') === location.pathname.replace(/\.html$/, '').replace(/\/$/, '');
          if (here) {
            const id = u.hash ? u.hash.slice(1) : (document.getElementById('form') ? 'form' : 'top');
            el.href = '#' + id;
            el.addEventListener('click', (e) => {
              const target = document.getElementById(id); if (!target) return;
              e.preventDefault();
              if (typeof lenis !== 'undefined' && lenis.scrollTo) lenis.scrollTo(target, { offset: -90 }); else target.scrollIntoView({ behavior: 'smooth' });
            });
          }
        }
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

  /* ---------------- knowledge base (facts published on uiuxflow.co.in) ----------------
     Each topic: keys = phrases/word-starts that signal it (multi-word phrases count double).
     Order matters only for ties: more specific topics come first. */
  const L = {
    pricing: { label: 'See pricing', href: '/services#pricing' },
    quote: { label: 'Get a quote', href: '/contact' },
    contact: { label: 'Contact Manpreet', href: '/contact' },
    call: { label: 'Book a free call', href: CAL },
    about: { label: 'About Manpreet', href: '/about' },
    location: { label: 'See her location', href: '/about#location' },
    work: { label: 'See her work', href: '/work' },
    services: { label: 'Services', href: '/services' },
    process: { label: 'Her process', href: '/#process' },
    reviews: { label: 'Client reviews', href: '/#reviews' },
    upwork: { label: 'Upwork profile', href: UP },
    wl: { label: 'White-label partnership', href: '/white-label' },
    partner: { label: 'Partner form', href: '/white-label#partner-form' },
    audit: { label: 'Get a free audit', href: '#free-audit' },
    faq: { label: 'FAQ', href: '/contact#faq' },
    blog: { label: 'Read the blog', href: '/blog' },
    quiz: { label: 'Play the UX quiz', href: '/quiz' },
    industries: { label: 'Industries', href: '/about#industries' },
    strengths: { label: 'Her strengths', href: '/about#strengths' },
    how: { label: 'How she works', href: '/about#how-i-work' },
    journey: { label: 'Her journey', href: '/about#journey' },
  };
  const P = (name, slug) => ({ label: name + ' case study', href: '/work/' + slug });

  const KB = [
    { id: 'isbot', keys: ['are you (an? )?(ai|bot|robot|human|real|person)', 'is this (an? )?(ai|bot|human|real)', 'who am i (talking|chatting|speaking) (to|with)', 'am i (talking|chatting|speaking) (to|with)'],
      text: 'I’m Manpreet’s AI assistant, trained on her website. For anything I can’t answer, Manpreet replies herself, usually within 3–4 hours.', links: [L.contact, L.about], source: '' },
    { id: 'location', keys: ['where (are|do|is|r) (you|u|she|manpreet)\\b', 'where.{0,20}(based|located|live|living|from|stay|situated)', '(you|u|she|manpreet) (are |is |r )?based\\b', 'based (in|out of|at)', 'location', 'located', 'locate', 'city', 'country', '(you|she) (live|lives|stay)', 'live in', 'living in', 'from where', 'which place', 'which state', 'india', 'indian', 'mohali', 'punjab', 'chandigarh', 'address', 'situated', 'hometown', 'nearby', 'come from', 'are you from'],
      text: 'Manpreet is based in Mohali, Punjab, India (next to Chandigarh), on India Standard Time (IST, UTC+5:30). She works remotely with clients worldwide.', links: [L.location, L.contact], source: 'About · Location' },
    { id: 'timezone', keys: ['time ?zone', 'timezone', 'ist', 'utc', 'gmt', 'est', 'pst', 'working hours', 'office hours', 'work hours', 'overlap', 'what time', 'local time', 'night', 'weekend', 'us clients?', 'usa', 'uk', 'europe', 'australia', 'canada', 'america'],
      text: 'She works from Mohali, India on IST (UTC+5:30) and schedules calls in an overlap that suits you, with async updates in between. Time zones haven’t been a problem for her clients worldwide.', links: [L.call, L.location], source: 'About · Contact FAQ' },
    { id: 'languages', keys: ['language', 'languages', 'speak', 'english', 'hindi', 'punjabi', 'arabic', 'communicat', 'fluent'],
      text: 'She speaks English, Hindi and Punjabi. Client calls, files and docs are in English, and she has designed landing pages in English and Arabic.', links: [L.location, L.contact], source: 'About · Languages' },
    { id: 'timeline', keys: ['how long', 'timeline', 'time (will|does|would) it take', 'duration', 'fast', 'quick', 'quickly', 'deadline', 'deliver', 'delivery', 'turnaround', 'weeks?', 'days?', 'urgent', 'asap', 'rush', 'by when', 'how soon'],
      text: 'A landing page usually takes 1–2 weeks, and a full website or SaaS product design takes 3–6 weeks, depending on scope. You get the exact timeline in your quote after a free intro call.', links: [L.call, L.process], source: 'Home FAQ · Process' },
    { id: 'audit', keys: ['audit', 'review my', 'look at my', 'check my', 'feedback on my', 'critique', 'analy[sz]e my', 'drop ?off', 'not converting', 'isn.?t converting', 'converting', 'no sales', 'low sales', 'low conversion', 'conversion', 'cro', 'improve my (site|website|app|store|page)', 'why (are|aren.?t) (users|people|visitors)', 'bounce'],
      text: 'Manpreet offers a free UX audit: send your link and she records a short video walkthrough showing what’s costing you sign-ups and sales, with 3 quick wins to fix it. No sales pitch.', links: [L.audit, L.contact], source: 'Free UX audit' },
    { id: 'behind', keys: ['clients know', 'client know', 'behind the scenes', 'credit', 'your name', 'my brand', 'client calls'],
      text: 'In white-label work your clients won’t know she designed it: she works under your brand and stays behind the scenes. If you’d like her on client calls, she joins as part of your team.', links: [L.wl, L.partner], source: 'White-label FAQ' },
    { id: 'nda', keys: ['nda', 'non ?-?disclosure', 'confidential', 'secret', 'privacy of', 'sign (an|a|your)'],
      text: 'Yes, Manpreet is happy to sign your NDA before you share any client details or files.', links: [L.wl, L.contact], source: 'White-label FAQ' },
    { id: 'agency', keys: ['agency', 'agencies', 'white ?-?label', 'whitelabel', 'partner', 'partnership', 'retainer', 'overflow', 'studio', 'resell', 'subcontract', 'outsourc', 'my clients', 'under (my|our) brand', 'hourly', 'per hour', 'monthly'],
      text: 'Yes, she works white-label for agencies and SaaS teams: overflow support at $23/hour (5-hour minimum), retainers from $799/month for 40 hours or $1,499 for 80, or 10% off any project. Your brand on every file, with an NDA.', links: [L.wl, L.partner], source: 'White-label page' },
    { id: 'upwork', keys: ['upwork', 'fiverr', 'freelancer\\.com', 'hire directly', 'direct', 'payment protection', 'contract'],
      text: 'Both work: you can hire Manpreet directly through her contact form or email, or through Upwork if you prefer its payment protection and contracts. She is Top Rated there with 100% Job Success.', links: [L.upwork, L.contact], source: 'Contact FAQ' },
    { id: 'payment', keys: ['payment', 'pay', 'paying', 'refunds?', 'invoice', 'paypal', 'wise', 'bank transfer', 'upfront', 'advance', 'deposit', 'milestone', 'installment', 'refund', 'money back', 'guarantee'],
      text: 'Payment terms are agreed in your quote, and you can also hire her through Upwork for its payment protection. For anything specific, like refunds or payment methods, Manpreet will answer you personally.', links: [L.contact, L.upwork], source: 'Contact FAQ' },
    { id: 'dev', keys: ['develop', 'developer', 'development', 'code', 'coding', 'program', 'build (it|my|the)', 'frontend', 'front-end', 'html', 'css', 'react', 'implement', 'launch', 'go live', 'host'],
      text: 'Manpreet focuses on design in Figma, and development is quoted separately. Your developers get organised Figma files, components, specs and a clickable prototype, plus her support while they build.', links: [L.pricing, L.contact], source: 'Pricing · FAQ' },
    { id: 'fintech', keys: ['fintech', 'finance', 'bank', 'banking', 'wallet', 'crypto', 'budget app', 'money', 'payments? app', 'trading'],
      text: 'Fintech is one of her strengths: banking, wallets, budgets and AI money coaching, designed to feel calm and trustworthy. See Metapixel, MONEO and FINORA.', links: [P('Metapixel', 'metapixel-crypto-banking-app'), P('FINORA', 'finora-personal-finance-app'), P('MONEO', 'moneo-ai-finance-app')], source: 'About · Strengths' },
    { id: 'aiproducts', keys: ['ai (product|products|tool|tools|app|apps|agent|agents|feature|features|saas|startup)', 'ai.{1,14}(products?|tools?|apps?|agents?|features?|saas|startups?|platforms?)\\b', 'design (for|an?) ai', 'artificial intelligence', 'chatbot', 'llm', 'gpt', 'machine learning'],
      text: 'Yes, she designs AI products: AI agents, AI money coaches and AI career tools, showing what the AI did and why while keeping people in control. See FlowDeck, MONEO and CareerPilot AI.', links: [P('FlowDeck', 'flowdeck-ai-workspace-saas'), P('CareerPilot AI', 'careerpilot-ai-career-coach-app'), P('MONEO', 'moneo-ai-finance-app')], source: 'About · Journey' },
    { id: 'landing', keys: ['landing', 'landing pages?', 'one page', 'single page', 'sales page', 'squeeze', 'lead page'],
      text: 'A landing page is $99: one conversion-focused page, desktop + mobile, a developer-ready Figma file, copy and structure suggestions, and 2 rounds of revisions. It usually takes 1–2 weeks.', links: [L.pricing, P('Tree Yoga', 'tree-yoga-studio-landing-page'), L.quote], source: 'Services · Pricing' },
    { id: 'website', keys: ['websites?', 'web design', 'site', 'wordpress', 'webflow', 'framer', 'pages', 'redesign', 'homepage', 'home page', 'company site', 'business site'],
      text: 'Website design starts at $599: up to 7 pages, desktop + mobile, an animated hero section, reusable components, 5 rounds of revisions and a developer-ready handoff. She designs for Shopify, WordPress, Webflow and Framer. A full website usually takes 3–6 weeks.', links: [L.pricing, L.work, L.quote], source: 'Services · Pricing' },
    { id: 'ecommerce', keys: ['shopify', 'woocommerce', 'e-?commerce', 'ecom', 'online store', 'store', 'shop', 'product page', 'checkout', 'cart', 'sell online', 'collection'],
      text: 'Yes, e-commerce is a big part of her work: Shopify and WooCommerce stores, product pages, collections and checkouts built to sell, from fashion to beauty. See NOVA, Clubhouse Skin and BACIX.', links: [P('NOVA', 'nova-fashion-ecommerce-website'), P('BACIX', 'bacix-shopify-apparel-store'), L.pricing], source: 'About · Strengths' },
    { id: 'saas', keys: ['saas', 'dashboard', 'dashboards', 'web ?app', 'web.{0,12}apps?\\b', 'admin panel', 'admin', 'platform', 'b2b', 'crm', 'erp', 'portal', 'product design', 'startup', 'mvp', 'workflow', 'data viz', 'analytics'],
      text: 'SaaS dashboards and web apps are core work for Manpreet: user flows, dashboards, design systems and clickable prototypes in Figma. Product and SaaS design starts at $1,499 and usually takes 3–6 weeks. NexusFlow and FlowDeck are good examples.', links: [P('NexusFlow', 'nexusflow-workflow-saas-dashboard'), P('FlowDeck', 'flowdeck-ai-workspace-saas'), L.pricing], source: 'Services · Work' },
    { id: 'mobile', keys: ['mobile', 'app', 'apps', 'ios', 'android', 'iphone', 'play store', 'app store', 'native'],
      text: 'Yes, she designs iOS and Android apps with clear flows, native components and micro-interactions, from onboarding to full app flows. Mobile app design is quoted per project after a free intro call. See Metapixel and MONEO.', links: [P('Metapixel', 'metapixel-crypto-banking-app'), P('MONEO', 'moneo-ai-finance-app'), L.quote], source: 'Services · Work' },
    { id: 'motion', keys: ['animat', 'motion', 'hero', 'prototype', 'prototyping', 'smart animate', 'interactive', 'interaction', 'micro ?-?interaction', 'scroll'],
      text: 'She makes scroll-stopping hero animations and clickable Figma prototypes that sell the idea before it’s built, using Smart Animate. See Halcyon, KORA and VELA.', links: [P('Halcyon', 'halcyon-sneaker-ecommerce-website'), P('KORA', 'kora-headphones-launch-website'), L.services], source: 'Services · Strengths' },
    { id: 'designsystem', keys: ['design system', 'design systems', 'components?', 'tokens?', 'variables', 'style ?guide', 'ui kit', 'library', 'consisten'],
      text: 'Yes, she builds design systems in Figma: components, variables and tokens with documentation, so every screen stays consistent as your product grows.', links: [L.services, L.quote], source: 'Services' },
    { id: 'uxresearch', keys: ['research', 'user research', 'usability', 'testing', 'personas?', 'user flows?', 'wireframes?', 'information architecture', 'ux strategy'],
      text: 'Her UI/UX work starts with real user journeys: research, user flows and wireframes come first, so you agree on structure before any UI design, then polished UI and a prototype.', links: [L.process, L.services], source: 'Services · Process' },
    { id: 'services', keys: ['services?', 'what (do|can) (you|she) (do|offer|design)', '(do|can) (you|she) offer', 'speciali', 'expertise', 'skills?', 'capabilit', 'what kind', 'type of (work|projects|design)'],
      text: 'Manpreet offers six services: UI/UX design for web and mobile apps, SaaS dashboards, website and landing page design, mobile apps, animated prototypes, and design systems, all in Figma.', links: [L.services, L.pricing, L.work], source: 'Services' },
    { id: 'pricing', keys: ['price', 'prices', 'pricing', 'cost', 'costs', 'charge', 'charges', 'rate', 'rates', 'budget', 'how much', 'fee', 'fees', 'expensive', 'cheap', 'afford', 'quote', 'packages?', 'plans?', 'usd', 'dollar', 'inr', 'rupee', '\\$'],
      text: 'A landing page is $99. Website design starts at $599 (up to 7 pages, 5 rounds of revisions), and product or SaaS design starts at $1,499. After a short call she sends a clear quote with the timeline and deliverables.', links: [L.pricing, L.quote], source: 'Services · Pricing' },
    { id: 'revisions', keys: ['revision', 'revisions', 'changes', 'edit', 'edits', 'iteration', 'not happy', 'don.?t like', 'modif'],
      text: 'The landing page includes 2 rounds of revisions and website design includes 5. For product and SaaS work, revision rounds are agreed in your quote. Revisions happen at the wireframe and UI stage, so the final design feels right.', links: [L.pricing, L.faq], source: 'Pricing · FAQ' },
    { id: 'process', keys: ['process', 'steps?', 'how (do|does) (you|she) work', 'approach', 'method', 'phases?', 'stages?', 'what happens'],
      text: 'Her 4-step process: 1. Discover (day 1–2): goals, users and an audit of your screens. 2. Wireframe (week 1): flows and structure. 3. Design (week 2–3): high-fidelity UI and a clickable prototype. 4. Handoff: clean files, specs and support while you build.', links: [L.process, L.how], source: 'Home · Process' },
    { id: 'availability', keys: ['availab', 'avail', 'free (now|to|for)', 'are you free', 'capacity', 'bandwidth', 'busy', 'open to', 'taking (on )?(new )?(projects?|clients?|work)', 'accepting', 'currently (working|booked|free)', 'right now', 'this (week|month)', 'can you take'],
      text: 'Manpreet is open to new projects worldwide. Send a quick message or book a free intro call: she replies within 3–4 hours, and you agree a start date on the first call.', links: [L.call, L.contact], source: 'Work · Contact' },
    { id: 'start', keys: ['start', 'begin', 'get started', 'kick ?off', 'next step', 'how (do|can) (i|we) hire', 'hire (you|her|manpreet)', 'work with (you|her)', 'onboard', 'take (on|my) (project|work)'],
      text: 'Getting started is easy: book a free intro call or send a message with what you’re building and what isn’t working. She replies within 3–4 hours, and you agree a start date on the first call.', links: [L.call, L.contact], source: 'Contact · FAQ' },
    { id: 'call', keys: ['call', 'meeting', 'meet', 'zoom', 'google meet', 'video call', 'consult', 'discovery', 'intro call', 'appointment', 'schedule a', 'book'],
      text: 'You can book a free intro call straight into Manpreet’s calendar. It’s a quick chat about your project, with no obligation.', links: [L.call, L.contact], source: 'Contact' },
    { id: 'contact', keys: ['contact', 'email', 'e-?mail', 'gmail', 'mail', 'reach', 'message', 'whatsapp', 'phone', 'number', 'dm', 'get in touch', 'talk to (you|her|manpreet)', 'speak to'],
      text: 'You can reach Manpreet through the contact form, by email at uiuxflow19@gmail.com, or on Upwork. She replies within 3–4 hours.', links: [L.contact, L.upwork], source: 'Contact' },
    { id: 'message', keys: ['what should i (send|include|write|share)', 'what (info|information|details)', 'brief', 'what do you need'],
      text: 'Just the basics: what you’re building, who it’s for and what isn’t working today. A link to your website, app or Figma file helps a lot, and rough ideas are completely fine.', links: [L.contact], source: 'Contact FAQ' },
    { id: 'tools', keys: ['tools?', 'figma', 'figjam', 'sketch', 'adobe', ' xd', 'photoshop', 'illustrator', 'software', 'auto layout', 'notion', 'slack', 'trello', 'jira'],
      text: 'She designs in Figma and FigJam (Auto Layout, variables and tokens, Smart Animate, prototyping), and happily works inside your Figma, Slack, Notion or Trello.', links: [L.about, L.how], source: 'About · Tools' },
    { id: 'handoff', keys: ['handoff', 'hand ?off', 'deliverables?', 'what (will|do) i get', 'source files?', 'figma files?', 'files', 'specs'],
      text: 'You get organised Figma files, reusable components, specs and a clickable prototype your developers can build from with confidence, plus support during the build.', links: [L.how, L.services], source: 'About · How I work' },
    { id: 'international', keys: ['international', 'worldwide', 'global', 'abroad', 'foreign', 'overseas', 'other countries', 'outside india', 'uae', 'dubai', 'gcc', 'saudi', 'remote'],
      text: 'Yes, she works with clients worldwide, on Upwork and directly, from Mohali, India, with call overlap in most time zones and async updates in between.', links: [L.contact, L.reviews], source: 'Home FAQ' },
    { id: 'experience', keys: ['experience', 'experienced', 'years?', 'since', 'how long have', 'background', 'career', 'journey', 'freelancing', 'senior', 'hours'],
      text: 'Manpreet has been freelancing since 2021, with 1,300+ hours delivered, Top Rated on Upwork, 100% Job Success and a 5.0 average rating.', links: [L.journey, L.upwork], source: 'About' },
    { id: 'credentials', keys: ['education', 'degree', 'certificat', 'certifi', 'qualif', 'google ux', 'university', 'study', 'studied', 'course', 'college', 'graduat', 'bachelor'],
      text: 'She holds the Google UX Design Professional Certificate and a Bachelor’s in Graphics & Web Designing from Guru Nanak Dev University, plus Advanced UI/UX Design & Product Experience (2026).', links: [L.about, L.journey], source: 'About · Credentials' },
    { id: 'reviews', keys: ['reviews?', 'rating', 'ratings', 'testimonials?', 'feedback', 'top rated', 'job success', 'trust', 'reliable', 'legit', 'trustworthy', 'good (designer|at)', 'clients say'],
      text: 'Manpreet is Top Rated on Upwork with 100% Job Success and a 5.0 average rating. You can read client reviews on her site and Upwork profile.', links: [L.reviews, L.upwork], source: 'Reviews' },
    { id: 'team', keys: ['team', 'solo', 'alone', 'by yourself', 'employees', 'staff', 'agency or', 'freelancer or', 'who will (work|design)', 'in-?house'],
      text: 'Manpreet is a freelance designer, so you work with her directly, from the first call to the final handoff.', links: [L.about, L.contact], source: 'About' },
    { id: 'industries', keys: ['industr', 'niche', 'sector', 'domain', 'health', 'healthcare', 'clinic', 'dental', 'travel', 'hospitality', 'hotel', 'fashion', 'beauty', 'skincare', 'edtech', 'education app', 'logistics', 'delivery app', 'fitness', 'wellness', 'yoga', 'food', 'restaurant', 'electronics', 'kitchen', 'real estate'],
      text: 'She has designed for fintech, SaaS and AI, fashion, beauty and skincare, health and wellness, travel and hospitality, mobility and logistics, career and EdTech, consumer electronics, and home and kitchen brands.', links: [L.industries, L.work], source: 'About · Industries' },
    { id: 'bestone', keys: ['any (1|one)', 'just (1|one)', 'only (1|one)', 'pick (1|one)', '(1|one) (top|best|project|favou?rite)', 'top (1|one)', 'number (1|one)', '#1', 'single (best|project)', 'favou?rite', 'most proud', 'if i (see|look at) (1|one|only)', 'which (one|project) (is|should)', 'start with'],
      text: 'If you look at just one, start with Metapixel, the first project in Manpreet’s “Work I’m proud of” selection: a crypto and digital banking app with 190+ screens covering onboarding, cards, transfers and crypto.', links: [P('Metapixel', 'metapixel-crypto-banking-app'), L.work], source: 'Home · Work I’m proud of' },
    { id: 'best', keys: ['best', 'best (work|projects?|designs?)', 'top (work|projects?|designs?)', 'good (work|projects?)', 'top', 'proud', 'highlight', 'flagship', 'strongest', 'standout', 'impressive', 'featured', 'recommend', 'must see', 'greatest'],
      text: 'Manpreet’s own picks are: Metapixel (fintech banking app), FlowDeck (AI workspace SaaS), Halcyon (animated sneaker website), NexusFlow (enterprise workflow dashboard), NOVA (fashion e-commerce) and MONEO (AI money coach app).', links: [P('Metapixel', 'metapixel-crypto-banking-app'), P('FlowDeck', 'flowdeck-ai-workspace-saas'), L.work], source: 'Home · Work I’m proud of' },
    { id: 'portfolio', keys: ['portfolio', 'work', 'projects?', 'case stud', 'examples?', 'samples?', 'previous', 'past work', 'show me', 'behance', 'dribbble'],
      text: 'You can browse 26 case studies: mobile apps, SaaS dashboards, e-commerce stores, landing pages and animated websites, each with an interactive and a read-through version.', links: [L.work, { label: 'Behance', href: SOCIAL.behance }], source: 'Work' },
    { id: 'social', keys: ['instagram', 'insta', 'youtube', 'linkedin', 'social', 'tutorials?', 'reels?', 'videos?', 'follow'],
      text: 'Manpreet shares Figma tutorials on YouTube, quick UI tips as Instagram reels, and her work on LinkedIn and Behance.', links: [{ label: 'YouTube', href: SOCIAL.youtube }, { label: 'Instagram', href: SOCIAL.instagram }, { label: 'LinkedIn', href: SOCIAL.linkedin }], source: 'About · Beyond the screen' },
    { id: 'blog', keys: ['blog', 'articles?', 'guides?', 'read', 'tips', 'learn'],
      text: 'Her blog has practical guides on SaaS UX, Shopify conversion, app onboarding and white-label design.', links: [L.blog], source: 'Blog' },
    { id: 'quiz', keys: ['quiz', 'game', 'test (my|your)', 'play'],
      text: 'Try her free UX quiz, “How UX are you?”: 8 real design decisions and a personal UX report card at the end.', links: [L.quiz], source: 'Quiz' },
    { id: 'about', keys: ['who', 'about', 'yourself', 'tell me', 'introduc', 'manpreet', 'designer', 'kaur', 'uiuxflow', 'bio'],
      text: 'Manpreet Kaur is a freelance UI/UX designer from Mohali, India, helping SaaS teams, startups and online stores build products people enjoy using. Since 2021 she has designed SaaS dashboards, Shopify and WooCommerce stores, landing pages and mobile apps for clients worldwide.', links: [L.about, L.work], source: 'About' },
  ];

  // case studies by name (from the Work page)
  const PROJECTS = [['metapixel', 'Metapixel', 'metapixel-crypto-banking-app'], ['nova', 'NOVA', 'nova-fashion-ecommerce-website'], ['flowdeck', 'FlowDeck', 'flowdeck-ai-workspace-saas'], ['halcyon', 'Halcyon', 'halcyon-sneaker-ecommerce-website'], ['moneo', 'MONEO', 'moneo-ai-finance-app'], ['pinehaven', 'Pinehaven', 'pinehaven-lodge-booking-website'], ['nexusflow', 'NexusFlow', 'nexusflow-workflow-saas-dashboard'], ['puresmile', 'Puresmile', 'puresmile-dental-clinic-landing-page'], ['careerpilot', 'CareerPilot AI', 'careerpilot-ai-career-coach-app'], ['kora', 'KORA', 'kora-headphones-launch-website'], ['luxury kitchen', 'Luxury Kitchen', 'luxury-kitchen-arabic-product-landing-page'], ['sihara', 'Sihara', 'sihara-ai-saas-landing-page'], ['dropp', 'DROPP', 'dropp-parcel-delivery-app'], ['vekta', 'VEKTA', 'vekta-running-shoe-website'], ['tree yoga', 'Tree Yoga', 'tree-yoga-studio-landing-page'], ['finora', 'FINORA', 'finora-personal-finance-app'], ['trailo', 'Trailo', 'trailo-trek-booking-platform'], ['simpler', 'Simpler', 'simpler-one-click-checkout'], ['vela', 'VELA', 'vela-luxury-travel-website'], ['clubhouse', 'Clubhouse Skin', 'clubhouse-skincare-ecommerce-website'], ['pulse', 'Pulse', 'pulse-fitness-app'], ['bacix', 'BACIX', 'bacix-shopify-apparel-store'], ['flowora', 'Flowora', 'flowora-ai-form-builder-saas'], ['hok', 'HOK Beauty', 'hok-beauty-animated-website'], ['zipp', 'Zipp', 'zipp-ride-booking-app'], ['nerds', 'Nerds', 'nerds-custom-merch-store-landing-page']];

  const SMALL = [
    { re: /^(hi+|hello+|hey+|hiya|yo|namaste|namaskar|sat ?sri ?akal|good (morning|afternoon|evening))\b/, text: 'Hello! What would you like to know: her prices, her work, how she works, where she’s based, or how to start a project?', links: [L.pricing, L.work] },
    { re: /^(thanks?|thank you|thx|ty|great|awesome|perfect|cool|nice|ok(ay)?|got it|helpful)\b/, text: 'Happy to help! When you’re ready, you can book a free call or send Manpreet a message.', links: [L.call, L.contact] },
    { re: /^(bye|goodbye|see you|cya)\b/, text: 'Thanks for stopping by! Manpreet is just a message away whenever you need her.', links: [L.contact] },
  ];

  // typo tolerance: a word in the question matches a key word of 6+ letters with 1 wrong letter (2 for 9+ letters)
  const lev = (a, b) => {
    if (Math.abs(a.length - b.length) > 2) return 9;
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  };
  const FZ = KB.map((t) => t.keys.filter((k) => /^[a-z]{6,}$/.test(k)));
  const KNOWN = new Set(FZ.flat());
  // 0 = no match; 0.9 = a shortened/misspelt form of the key (proces → process); 0.8 = one letter off elsewhere
  const fuzzyHit = (words, k) => {
    let best = 0;
    for (const w of words) {
      if (w.length < 5 || w === k || KNOWN.has(w)) continue; // correctly spelt known words are never "typos" of another
      const d = lev(w.length > k.length + 2 ? w.slice(0, k.length) : w, k);
      if (d <= (k.length >= 9 ? 2 : 1)) best = Math.max(best, k.startsWith(w) || w.startsWith(k.slice(0, -1)) ? 0.9 : 0.8);
    }
    return best;
  };
  const RX = KB.map((t) => t.keys.map((k) => ({ re: new RegExp('(^|[^a-z0-9])' + k, 'i'), w: /\s/.test(k) ? 2 : 1 })));

  function local(q) {
    const s = ' ' + q.toLowerCase().replace(/[’']/g, '\'').replace(/\s+/g, ' ').trim() + ' ';
    const t = s.trim();
    if (t.split(' ').length <= 4) for (const m of SMALL) if (m.re.test(t)) return { text: m.text, links: m.links, source: '' };

    // a named case study wins when the question isn't about price
    const proj = PROJECTS.find(([k]) => new RegExp('(^|[^a-z])' + k + '([^a-z]|$)').test(t));
    const DESC = {
      metapixel: 'a crypto and digital banking app with 190+ screens: onboarding, KYC, wallets, cards, transfers and crypto',
      flowdeck: 'an AI workspace SaaS that routes every request to a person or an AI agent, with a dashboard, mobile app and website',
      halcyon: 'an animated sneaker website with a loader, three colourways, 360° product angles and a bag flow',
      nexusflow: 'an enterprise workflow SaaS dashboard with a requests table, executive views and an AI assistant',
      nova: 'a fashion e-commerce website: home, product listing, product page and checkout',
      moneo: 'an AI money coach app that tracks spending, finds money leaks and helps you budget',
    };
    if (proj && !/(price|cost|how much)/.test(t)) {
      const d = DESC[proj[0]];
      return { text: d ? `${proj[1]} is ${d}. It’s one of Manpreet’s favourite projects, and you can explore it interactively or read it through.` : `${proj[1]} is one of Manpreet’s case studies. You can explore it interactively or read it through, with the problem, the process and the final screens.`, links: [P(proj[1], proj[2]), L.work], source: 'Work' };
    }

    let best = null, bestScore = 0;
    const words = t.split(/[^a-z0-9#$]+/).filter(Boolean);
    const scoreOf = (i) => {
      let sc = 0; RX[i].forEach((k) => { if (k.re.test(s)) sc += k.w; });
      FZ[i].forEach((k) => { if (!new RegExp('(^|[^a-z])' + k).test(t)) sc += fuzzyHit(words, k); });
      return sc;
    };
    KB.forEach((topic, i) => {
      const sc = scoreOf(i);
      if (sc > bestScore) { bestScore = sc; best = topic; }
    });
    // "how much is a SaaS dashboard?" -> the SaaS answer (which has its price), not the general price list
    if (best && best.id === 'pricing') {
      let svc = null, svcScore = 0;
      KB.forEach((topic, i) => {
        if (!['landing', 'website', 'ecommerce', 'saas', 'mobile', 'agency', 'fintech', 'aiproducts'].includes(topic.id)) return;
        const sc = scoreOf(i);
        if (sc > svcScore) { svcScore = sc; svc = topic; }
      });
      if (svc) best = svc;
    }
    // short follow-ups ("and the price?", "what about mobile?") lean on the last topic
    if (!best && lastTopic && /^(and|what about|how about|i mean|for|also)\b/.test(t)) best = lastTopic;
    if (best) { lastTopic = best; return { text: best.text, links: best.links, source: best.source }; }
    return { text: 'Good question. I don’t want to guess on that one, so Manpreet will answer you personally. She usually replies within 3–4 hours.', links: [{ label: 'Ask Manpreet directly', href: '/contact' }, L.call], source: '' };
  }

  // null = use the built-in answers this time; 'off' = the AI isn't set up, stop asking for this visit
  async function remote(q) {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 15000);
    try {
      const r = await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q, history: history.slice(-6) }), signal: ctrl.signal });
      if (r.status === 404 || r.status === 405 || r.status === 501 || r.status === 503) return 'off';
      if (!r.ok) return null;
      const a = await r.json();
      return a && typeof a.text === 'string' && a.text.trim() ? a : null;
    } catch (_) { return null; } finally { clearTimeout(t); }
  }

  let remoteOff = false; // after the first "not configured" answer, stop asking the server
  async function ask(q) {
    q = q.trim().slice(0, 300);
    if (!q || busy) return;
    busy = true; send.disabled = true; input.value = '';
    addMe(q); thinking(true);
    const started = Date.now();
    let a = remoteOff ? null : await remote(q);
    if (a === 'off') { remoteOff = true; a = null; }
    if (!a) a = local(q);
    const wait = 700 - (Date.now() - started); if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    thinking(false); addAi(a);
    history.push({ role: 'user', text: q }, { role: 'assistant', text: a.text });
    busy = false; send.disabled = false;
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); ask(input.value); });
  reset.addEventListener('click', () => { log.innerHTML = ''; history.length = 0; lastTopic = null; addAi({ text: GREETING }); input.focus({ preventScroll: true }); });

  // rotating example questions in the input
  const PH = ['Ask about prices…', 'Where are you based?', 'Do you design SaaS dashboards?', 'Can you work with my agency?', 'How long does a website take?', 'Show me your best work'];
  let ph = 0;
  setInterval(() => { if (document.activeElement !== input && !input.value) { ph = (ph + 1) % PH.length; input.placeholder = PH[ph]; } }, 2600);

  addAi({ text: GREETING });
  window.__maiLocal = local; // handy for checking answers in the console
})();
