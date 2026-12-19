window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-4D47KGGFRD');

  // Contact tracking: which pages and links bring enquiries.
  (function(){
    function send(name, params){ try { gtag('event', name, Object.assign({ page_path: location.pathname }, params || {})); } catch(_){} }
    window.uxTrack = send;
    // A form lead, then go on: waits for GA, or 800ms if GA is blocked.
    window.uxLead = function(form, next){
      var done = false; var go = function(){ if (!done) { done = true; if (next) next(); } };
      try { gtag('event', 'generate_lead', { form: form, page_path: location.pathname, event_callback: go, event_timeout: 800 }); } catch(_){}
      setTimeout(go, 800);
    };
    function where(el){
      var s = el.closest('[data-talk-dlg],.talk,header,nav,footer,.cta,.wa-float,.float,[class*="float"],section');
      if (!s) return 'page';
      return (s.id || (s.className && String(s.className).split(' ')[0]) || s.tagName).toString().toLowerCase().slice(0, 40);
    }
    document.addEventListener('click', function(e){
      var t = e.target.closest && e.target.closest('a[href],[data-talk]');
      if (!t) return;
      if (t.hasAttribute('data-talk') && !t.getAttribute('href')) { send('open_lets_talk', { link_location: where(t) }); return; }
      var h = (t.getAttribute('href') || '').toLowerCase();
      var loc = { link_location: where(t), link_text: (t.textContent || '').trim().slice(0, 60) };
      if (t.hasAttribute('data-talk')) send('open_lets_talk', loc);
      else if (h.indexOf('wa.me') > -1 || h.indexOf('whatsapp') > -1) send('contact_whatsapp', loc);
      else if (h.indexOf('mailto:') === 0 || h.indexOf('mail.google.com') > -1) send('contact_email', loc);
      else if (h.indexOf('calendar.google.com/calendar/appointments') > -1) send('book_call', loc);
      else if (h.indexOf('upwork.com') > -1) send('click_upwork', loc);
      else if (h.indexOf('linkedin.com') > -1 || h.indexOf('behance.net') > -1 || h.indexOf('instagram.com') > -1 || h.indexOf('youtube.com') > -1) send('click_social', Object.assign(loc, { link_url: h.slice(0, 80) }));
    }, true);
  })();
