// Shared by every page: menu, text size, contact details, price estimate, enquiry form.
(() => {
  'use strict';
  const config = window.WEIZTECH_CONFIG || {}, root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const store = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
  $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

  // Menu
  const top = $('.top'), burger = $('.burger');
  const setMenu = open => { top.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen'); };
  burger.addEventListener('click', () => setMenu(!top.classList.contains('open')));
  document.addEventListener('click', e => { if (!top.contains(e.target) || e.target.closest('.menu a')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && top.classList.contains('open')) { setMenu(false); burger.focus(); } });

  // Larger text
  const sizer = $('.sizer');
  const setLarge = on => { if (on) root.dataset.text = 'large'; else delete root.dataset.text; sizer.setAttribute('aria-pressed', on); dispatchEvent(new Event('resize')); };
  setLarge(root.dataset.text === 'large');
  sizer.addEventListener('click', () => { const on = root.dataset.text !== 'large'; setLarge(on); store('weiztech-text', on ? 'large' : 'normal'); });

  // Contact details from config.js
  const phones = config.phones || [], email = config.email || 'weiztech@proton.me', whatsapp = String(config.whatsapp || '').replace(/\D/g, '');
  $$('[data-phone]').forEach(a => { const p = phones[a.dataset.phone]; if (p) a.href = `tel:${p.link}`; });
  $$('[data-phone-text]').forEach(el => { const p = phones[el.dataset.phoneText]; if (p) el.textContent = p.display; });
  $$('[data-email]').forEach(a => { a.href = `mailto:${email}`; }); $$('[data-email-text]').forEach(el => { el.textContent = email; });
  $$('[data-whatsapp]').forEach(a => { if (whatsapp) a.href = `https://wa.me/${whatsapp}?text=${encodeURIComponent('Hallo WeizTech, ich brauche Hilfe bei: ')}`; else (a.closest('li') || a).remove(); });
  if (!whatsapp) $('.dock')?.style.setProperty('grid-template-columns', '1fr 1fr');
  if (config.teamPhoto && $('#team')) { $('#team').src = config.teamPhoto; $('#team').hidden = false; $('#team').alt = 'Thomas und Julian von WeizTech'; }

  // Prices; an offer switches itself on and off by date
  const promo = config.promo && Date.now() < Date.parse(config.promo.ends) ? config.promo : null;
  const regular = Number(config.prices?.first30) || 45, first = Number(promo?.first30) || regular, extra = Number(config.prices?.extra30) || 20;
  const priceFor = minutes => first + Math.max(0, Math.ceil((minutes - 30) / 30)) * extra;
  $$('[data-first]').forEach(el => { el.textContent = `${first} €`; }); $$('[data-extra]').forEach(el => { el.textContent = `${extra} €`; });
  if (promo) $$('[data-promo]').forEach(el => { el.textContent = `${promo.name}: ${first} € statt ${regular} €, bis ${promo.endLabel}`; el.hidden = false; });

  // Price estimate. Minutes are rough guide values; edit freely.
  const PROBLEMS = {
    home: [
      ['Computer ist langsam', 'PC oder Laptop', 30, 60, 'Oft bremsen Programme im Hintergrund, ein voller Speicher oder fehlende Updates. Wir räumen auf und sagen ehrlich, ob sich ein Aufrüsten lohnt.'],
      ['Fehlermeldung', 'PC oder Laptop', 30, 60, 'Fotografieren Sie die Meldung, wenn möglich. Wir finden die Ursache vor Ort und erklären, was zu tun ist.'],
      ['WLAN bricht ab', 'WLAN oder Internet', 30, 60, 'Wir prüfen Standort, Funkkanal und Einstellungen des Routers und verbinden Ihre Geräte neu.'],
      ['Drucker druckt nicht', 'Drucker oder Zubehör', 30, 30, 'Meist liegt es an der Verbindung oder am Treiber. Wir richten den Drucker neu ein.'],
      ['Neues Gerät einrichten', 'Einrichtung', 60, 90, 'Konto, E-Mail, WLAN und Ihre wichtigsten Programme. Danach zeigen wir Ihnen in Ruhe, wie alles funktioniert.'],
      ['Daten übertragen', 'Datenübertragung', 60, 120, 'Wir übertragen Fotos, Dokumente und Kontakte und prüfen mit Ihnen, dass nichts fehlt. Die Dauer hängt von der Menge ab.'],
      ['Verdächtige Nachricht', 'Anderes', 30, 60, 'Geben Sie keine Passwörter oder Codes ein und rufen Sie keine Nummer aus der Nachricht zurück. Wir prüfen Ihr Gerät.', true],
      ['Kaufberatung', 'Kaufberatung', 30, 60, 'Wir klären, wofür Sie das Gerät brauchen, und empfehlen passende Modelle.']
    ],
    business: [
      ['Neuer Arbeitsplatz', 'Einrichtung', 60, 120, 'Wir bereiten den Computer vor, legen Konten an und richten E-Mail, Drucker und Programme ein.'],
      ['Büro-WLAN instabil', 'WLAN oder Internet', 60, 120, 'Wir messen, wo das Signal schwach ist, und prüfen Router und Verkabelung.'],
      ['Kein sicheres Backup', 'Anderes', 60, 120, 'Wir richten automatische Sicherungen ein und testen, ob sich die Daten wiederherstellen lassen.'],
      ['Firmen-E-Mail', 'Einrichtung', 60, 90, 'Adressen mit Ihrer Domain, gemeinsame Kalender und Kontakte, eingerichtet auf allen Geräten im Team.'],
      ['Drucker oder Scanner', 'Drucker oder Zubehör', 30, 60, 'Wir binden das Gerät ins Netzwerk ein und richten das Scannen in Ordner oder E-Mail ein.'],
      ['Phishing-Mail geöffnet', 'Anderes', 30, 60, 'Geben Sie keine weiteren Daten ein. Wir prüfen betroffene Geräte und Konten und sichern die Zugänge ab.', true],
      ['Neue Hardware', 'Kaufberatung', 30, 60, 'Wir klären, was Ihr Betrieb wirklich braucht, vergleichen Angebote und richten die Geräte danach ein.']
    ]
  };
  const calc = $('[data-calc]');
  if (calc) {
    const list = PROBLEMS[calc.dataset.calc], pick = $('.pick', calc), times = $('.times', calc); let current = 0, own = 0;
    pick.replaceChildren(...list.map(([label], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => { current = i; own = 0; show(); }; return b; }));
    times.replaceChildren(...[30, 60, 90, 120].map(m => { const b = document.createElement('button'), s = document.createElement('small'); b.type = 'button'; b.append(`${m} Min.`, s); s.textContent = `${priceFor(m)} €`; b.onclick = () => { own = m; show(); }; return b; }));
    const show = () => {
      const [, , a, b, text, urgent] = list[current], min = own || a, max = own || b;
      [...pick.children].forEach((el, i) => el.setAttribute('aria-pressed', i === current));
      [...times.children].forEach((el, i) => { const m = (i + 1) * 30; el.className = m <= min ? 'sure' : m <= max ? 'maybe' : ''; el.setAttribute('aria-pressed', own === m); });
      $('.advice', calc).textContent = text; $('.urgent', calc).hidden = !urgent;
      $('.sum strong', calc).textContent = min === max ? `${priceFor(min)} €` : `${priceFor(min)}–${priceFor(max)} €`;
      $('.sum span', calc).textContent = own ? `für ${own} Minuten` : min === max ? `etwa ${min} Minuten` : `etwa ${min} bis ${max} Minuten`;
    };
    show();
    $('[data-use]', calc).addEventListener('click', e => {
      const [label, topic] = list[current];
      if ($('#contact-form')) prefill(topic, label);
      else e.currentTarget.href = `index.html?anfrage=unternehmen&problem=${encodeURIComponent(label)}&thema=${encodeURIComponent(topic)}#kontakt`;
    });
  }

  // Enquiry form. The payload is the same the backend has always received.
  const form = $('#contact-form'); if (!form) return;
  const topic = $('#topic'), message = $('#message'), status = $('#form-status'), submit = $('button[value=server]', form);
  function prefill(t, label) {
    if ([...topic.options].some(o => o.text === t)) topic.value = t;
    if (label && (!message.value.trim() || message.dataset.filled === message.value)) { message.value = `${label}: `; message.dataset.filled = message.value; }
  }
  $$('[data-topic]').forEach(a => a.addEventListener('click', () => prefill(a.dataset.topic)));
  const updateWho = () => { const v = $('input[name=requestType]:checked').value; $('#org-field').hidden = v === 'privat'; $('#org-label').textContent = v === 'verein' ? 'Name des Vereins' : 'Name des Betriebs'; };
  $$('input[name=requestType]').forEach(r => r.addEventListener('change', updateWho));
  const query = new URLSearchParams(location.search), who = query.get('anfrage');
  if (who === 'unternehmen' || who === 'verein') $(`input[name=requestType][value=${who}]`).checked = true;
  if (query.get('thema')) prefill(query.get('thema').slice(0, 60), (query.get('problem') || '').slice(0, 80));
  updateWho();

  let startedAt = Date.now(), sending = false;
  const say = (text, good = false) => { status.textContent = text; status.classList.toggle('good', good); };
  const mailKey = String(config.mailKey || '').trim();
  const backend = mailKey ? 'https://api.web3forms.com/submit' : (() => { try { return new URL(config.backendUrl).protocol === 'https:' ? config.backendUrl : ''; } catch { return ''; } })();
  $$('[data-server]', form).forEach(el => { el.hidden = !backend; }); $$('[data-direct]', form).forEach(el => { el.hidden = !!backend; });
  if (!backend && !whatsapp) $('button[value=whatsapp]', form).hidden = true;
  let ready = '';
  $('#copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(ready); say('Die Nachricht ist kopiert. Sie können sie jetzt überall einfügen.', true); } catch { say(`Kopieren war nicht möglich. Bitte rufen Sie uns an: ${phones[0]?.display || ''}`); } });
  /** Without a server: open WhatsApp or the email app with the finished message. */
  function handOver(p, type, org, callback, by) {
    const lines = [`Name: ${p.name}`, `Telefon: ${p.phone}`, p.email && `E-Mail: ${p.email}`, `Ort: ${p.location}`, type !== 'privat' && `${type === 'verein' ? 'Verein' : 'Betrieb'}: ${org || 'ja'}`, `Thema: ${p.topic}`, callback && `Am besten erreichbar: ${callback}`].filter(Boolean);
    ready = `Anfrage über weiztech.store\n\n${lines.join('\n')}\n\n${p.message.slice(0, 1500)}`;
    const a = document.createElement('a'), chat = by === 'whatsapp' && whatsapp;
    a.href = chat ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(ready)}` : `mailto:${email}?subject=${encodeURIComponent(`Anfrage: ${p.topic}`)}&body=${encodeURIComponent(ready.replace(/\n/g, '\r\n'))}`;
    if (chat) { a.target = '_blank'; a.rel = 'noopener'; }
    document.body.append(a); a.click(); a.remove();
    say(`Fast fertig: Bitte tippen Sie ${chat ? 'in WhatsApp' : 'in Ihrem E-Mail-Programm'} noch auf „Senden“. Erst dann kommt die Anfrage bei uns an. Hat sich nichts geöffnet?`, true);
    $('#again').hidden = false; $('#again').scrollIntoView({ block: 'nearest' });
  }
  const fields = $$('input[required]:not([type=checkbox]),select[required],textarea[required]', form), good = el => el.checkValidity() && el.value.trim() !== '';
  const mark = el => el.setAttribute('aria-invalid', !good(el));
  fields.forEach(el => { el.addEventListener('blur', () => { if (el.value.trim() || el.dataset.seen) { el.dataset.seen = 1; mark(el); } }); el.addEventListener('input', () => { if (el.dataset.seen) mark(el); }); });
  form.addEventListener('submit', async event => {
    event.preventDefault(); if (sending) return; say('');
    const bad = fields.filter(el => !good(el)); bad.forEach(el => { el.dataset.seen = 1; mark(el); });
    if (bad.length) { say('Bitte füllen Sie die markierten Felder aus.'); bad[0].focus(); return; }
    fields.forEach(el => el.removeAttribute('aria-invalid'));
    const mail = $('#email'); if (!mail.checkValidity()) { mark(mail); mail.setAttribute('aria-invalid', true); say('Bitte prüfen Sie die E-Mail-Adresse oder lassen Sie das Feld leer.'); mail.focus(); return; }
    mail.removeAttribute('aria-invalid');
    const data = new FormData(form), value = k => String(data.get(k) || '').trim();
    const by = event.submitter?.value, direct = !backend || by === 'whatsapp' || by === 'email';
    if (!direct && data.get('consent') !== 'on') { say('Bitte stimmen Sie der Verwendung Ihrer Angaben zu.'); form.elements.consent.focus(); return; }
    const p = { name: value('name'), phone: value('phone'), email: value('email'), location: value('location'), topic: value('topic'), message: value('message'), consent: true, website: value('website'), startedAt };
    if (p.website) return;
    const type = value('requestType'), org = value('organisation'), callback = value('callback');
    if (direct) { handOver(p, type, org, callback, by || (whatsapp ? 'whatsapp' : 'email')); return; }
    // Extra details travel inside the message, so the backend needs no change.
    if (type !== 'privat') p.message = `Anfrage für: ${type === 'verein' ? 'Verein' : 'Unternehmen'}${org ? ` – ${org}` : ''}\n\n${p.message}`;
    if (callback) p.message += `\n\nAm besten erreichbar: ${callback}`;
    p.message = p.message.slice(0, 3000);
    const mail3 = { access_key: mailKey, subject: `Anfrage: ${p.topic} (${p.name}, ${p.location})`, from_name: 'WeizTech Website', Name: p.name, Telefon: p.phone, Ort: p.location, Thema: p.topic, Nachricht: p.message, ...(p.email && { email: p.email, replyto: p.email }) };
    sending = submit.disabled = true; form.setAttribute('aria-busy', 'true'); submit.textContent = 'Wird gesendet …';
    const abort = new AbortController(), timer = setTimeout(() => abort.abort(), 15000);
    try {
      const response = await fetch(backend, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(mailKey ? mail3 : p), signal: abort.signal });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success !== true) throw new Error('not confirmed');
      say(`Danke! Ihre Anfrage ist angekommen.${result.requestNumber ? ` Ihre Anfragenummer: #${result.requestNumber}.` : ''} Wir melden uns persönlich bei Ihnen.`, true);
      form.reset(); fields.forEach(el => { el.removeAttribute('aria-invalid'); delete el.dataset.seen; }); updateWho(); startedAt = Date.now();
    } catch (error) {
      $$('[data-direct]', form).forEach(el => { el.hidden = el.value === 'whatsapp' && !whatsapp; });
      say(error.name === 'AbortError' ? 'Die Bestätigung dauert zu lange. Vielleicht ist Ihre Anfrage schon angekommen. Bitte rufen Sie uns an, bevor Sie noch einmal senden.' : 'Ihre Anfrage konnte nicht gesendet werden. Ihre Angaben sind noch da. Bitte senden Sie sie per WhatsApp oder E-Mail oder rufen Sie uns an.');
    } finally {
      clearTimeout(timer); sending = submit.disabled = false; submit.textContent = 'Anfrage senden'; form.setAttribute('aria-busy', 'false'); status.focus({ preventScroll: true }); status.scrollIntoView({ block: 'nearest' });
    }
  });
})();
