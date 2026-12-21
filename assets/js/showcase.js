// Real-size viewer, sketch-to-statue scroll scene, card glow, and the workshop section
// that fills itself from business.js. Runs after luxury.js.
document.addEventListener('DOMContentLoaded', () => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

  // ==========================================================
  // REAL-SIZE VIEWER
  // ==========================================================
  const size = $('#size');
  const stage = $('.size-stage', size);
  const guides = $('canvas', stage);
  const ctx = guides.getContext('2d');
  const piece = $('.size-piece', stage);
  const person = $('.size-person', stage);
  const slider = $('#sizeSlider');
  const PERSON = 5.5; // feet

  // The designs come from the collection cards, so there is one list to maintain
  const designs = $$('.portfolio-card').map((card) => ({
    id: card.dataset.cutout,
    name: $('h3', card).textContent.trim(),
    feet: Number($('img', card).nextElementSibling.textContent.match(/\d+/)[0]),
    kind: card.dataset.category,
    thumb: $('img', card).getAttribute('srcset').split(' ')[0]
  }));
  let design = null;
  let shape = 1;        // width of the piece for each unit of height
  let goal = 3;         // feet chosen on the slider
  let feet = 3;         // feet drawn right now, easing towards the goal
  let frame = null;
  let last = 0;
  let width = 0;
  let height = 0;

  const draw = () => {
    if (!width || !design) return;
    const small = width < 560;
    const side = small ? 48 : 92;       // room for the labels on the left
    const floor = height - (small ? 30 : 44);
    const tall = floor - (small ? 44 : 60);
    const isGate = design.kind === 'events';
    const personWide = PERSON * (100 / 275);
    const gap = 0.9;
    const pieceWide = feet * shape;
    const totalWide = isGate ? Math.max(pieceWide, personWide) : pieceWide + gap + personWide;
    const scale = Math.min(tall / Math.max(feet, 6.4), (width - side - (small ? 16 : 70)) / totalWide);

    const groupLeft = side + (width - side - (small ? 8 : 40) - totalWide * scale) / 2;
    const pieceLeft = groupLeft + (isGate ? (totalWide - pieceWide) * scale / 2 : 0);
    const personLeft = isGate ? groupLeft + (totalWide - personWide) * scale / 2 : groupLeft + (pieceWide + gap) * scale;
    const top = floor - feet * scale;

    // Both pictures are as tall as the stage before scaling
    piece.style.transform = `translate(${pieceLeft}px, ${floor - height}px) scale(${(feet * scale) / height})`;
    person.style.transform = `translate(${personLeft}px, ${floor - height}px) scale(${(PERSON * scale) / height})`;

    // Guide lines every few feet, broken around the piece so they never cross it
    ctx.clearRect(0, 0, width, height);
    ctx.font = `500 ${small ? 11 : 12}px "Space Grotesk", sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 1;
    const visible = floor / scale;
    const step = visible > 18 ? 5 : visible > 9 ? 2 : 1;
    const right = groupLeft + totalWide * scale;
    for (let ft = step; ft * scale < floor - 14; ft += step) {
      const y = Math.round(floor - ft * scale) + 0.5;
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.13)';
      ctx.beginPath();
      ctx.moveTo(small ? 34 : 50, y);
      ctx.lineTo(pieceLeft - 26, y);
      ctx.moveTo(right + 12, y);
      ctx.lineTo(width, y);
      ctx.stroke();
      if (small && Math.abs(y - (top - 16)) < 15) continue; // the height label sits here
      ctx.fillStyle = '#8b98ad';
      ctx.textAlign = 'right';
      ctx.fillText(String(ft), small ? 26 : 40, y);
    }
    ctx.textAlign = 'left';
    ctx.fillText('ft', small ? 12 : 26, floor - 4);

    // The measuring line beside the piece
    const x = Math.round(pieceLeft - 14) + 0.5;
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - 6, top); ctx.lineTo(x + 6, top);
    ctx.moveTo(x - 6, floor); ctx.lineTo(x + 6, floor);
    ctx.moveTo(x, top); ctx.lineTo(x, floor);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `600 ${small ? 14 : 16}px "Space Grotesk", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(Math.round(feet) + ' ft', Math.max(x, 26), top - 16);
  };

  const ease = (now) => {
    const part = 1 - Math.pow(0.88, last ? Math.min(4, (now - last) / 16.67) : 1);
    last = now;
    feet += (goal - feet) * part;
    if (Math.abs(goal - feet) < 0.02) feet = goal;
    draw();
    frame = feet === goal ? null : requestAnimationFrame(ease);
  };
  const grow = () => {
    if (calm) { feet = goal; draw(); return; }
    if (frame === null) { last = 0; frame = requestAnimationFrame(ease); }
  };

  // Plain-language comparison. One floor of a house is taken as 10 feet.
  const compare = (ft) => {
    if (ft <= 3) return 'Small enough for a home temple or a table.';
    if (ft <= 4) return 'About chest height on a grown person.';
    if (ft <= 6) return 'About as tall as a person.';
    if (ft <= 9) return 'Taller than a person, and it fits under most ceilings. Measure yours first.';
    const floors = Math.round(ft / 5) / 2;
    return `About as tall as ${floors === 1 ? 'one floor' : floors + ' floors'} of a house, and ` +
      `${Math.round((ft / PERSON) * 10) / 10} times the height of the person shown.`;
  };

  const describe = (ft) => {
    goal = clamp(Math.round(ft), Number(slider.min), Number(slider.max));
    slider.value = goal;
    const label = goal + (goal === Number(slider.max) ? '+' : '') + ' ft';
    slider.setAttribute('aria-valuetext', label.replace('ft', 'feet'));
    $('.size-number').textContent = label;
    $('.size-words').textContent = compare(goal);
    $('.size-quote span').textContent = 'Get a quote at ' + label;
  };
  const setFeet = (ft) => {
    describe(ft);
    grow();
  };

  const choose = (id, ft) => {
    const next = designs.find((d) => d.id === id) || designs[0];
    $$('.size-thumb').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.id === next.id)));
    $('.size-name').textContent = next.name;
    slider.min = next.kind === 'events' ? 8 : 2;
    $('.size-min').textContent = slider.min + ' ft';
    const image = new Image();
    image.src = 'assets/images/cutouts/' + next.id + '.webp';
    const ready = () => {
      if (design !== next) return; // another design was picked while this one loaded
      shape = image.naturalWidth / image.naturalHeight || 1;
      piece.src = image.src;
      piece.alt = next.name;
      stage.classList.remove('is-loading');
      draw();
    };
    design = next;
    stage.classList.add('is-loading');
    image.decode().then(ready, ready);
    setFeet(ft || next.feet);
  };

  designs.forEach((d) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'size-thumb';
    button.dataset.id = d.id;
    button.setAttribute('aria-label', d.name);
    button.title = d.name;
    button.innerHTML = '<img alt="" width="56" height="56" loading="lazy" decoding="async">';
    button.firstChild.src = d.thumb;
    button.addEventListener('click', () => choose(d.id));
    $('.size-thumbs').append(button);
  });

  size.hidden = false;
  slider.addEventListener('input', () => setFeet(Number(slider.value)));
  new ResizeObserver(() => {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    width = stage.clientWidth;
    height = stage.clientHeight;
    guides.width = width * ratio;
    guides.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  }).observe(stage);
  document.fonts.ready.then(draw);

  // The words are there from the start, so nothing below moves later. The first design itself is
  // loaded, and grows to its size, when the section comes into view.
  $('.size-name').textContent = designs[0].name;
  describe(designs[0].feet);
  new IntersectionObserver((entries, observer) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    if (!design) choose(designs[0].id);
  }, { rootMargin: '0px 0px -25% 0px' }).observe(stage);

  // "See real size" in the photo viewer
  document.addEventListener('size:show', (e) => {
    choose(e.detail.id, e.detail.feet);
    $('.size-layout', size).scrollIntoView({ block: window.innerWidth < 1024 ? 'start' : 'center' });
  });
  $('.size-quote').addEventListener('click', () => {
    if (!design) return;
    document.dispatchEvent(new CustomEvent('quote:fill', {
      detail: { category: design.kind, feet: goal, title: design.name, id: design.id }
    }));
  });

  // ==========================================================
  // SKETCH TO STATUE: THE SCROLL MOVES THE PIECE FROM DRAWING TO FINISHED
  // ==========================================================
  const making = $('#making');
  const steps = $$('.making-step', making);
  const roomy = window.matchMedia('(min-height: 560px)');
  if (!calm) {
    let queued = false;
    let current = -1;
    const span = (p, from, to) => clamp((p - from) / (to - from), 0, 1);

    const paint = () => {
      queued = false;
      if (!making.classList.contains('is-live')) return;
      const box = making.getBoundingClientRect();
      // Off screen nothing needs drawing, except the first time: it has to start as an empty sheet
      if (current !== -1 && (box.bottom < -50 || box.top > window.innerHeight + 50)) return;
      const pin = making.firstElementChild;
      const p = clamp((parseFloat(getComputedStyle(pin).top) - box.top) / (box.height - pin.offsetHeight), 0, 1);
      const cast = span(p, 0.48, 0.72);
      const finish = span(p, 0.76, 0.95);
      making.style.setProperty('--progress', p.toFixed(4));
      making.style.setProperty('--cast', cast.toFixed(4));
      making.style.setProperty('--finish', finish.toFixed(4));
      making.style.setProperty('--scan', (finish > 0 ? finish : cast).toFixed(4));
      making.classList.toggle('is-scanning', (cast > 0 && cast < 1) || (finish > 0 && finish < 1));
      making.classList.toggle('is-done', finish > 0.97);
      const step = p < 0.22 ? 0 : p < 0.46 ? 1 : p < 0.74 ? 2 : 3;
      if (step === current) return;
      current = step;
      making.dataset.step = step + 1;
      steps.forEach((el, i) => {
        el.classList.toggle('is-active', i === step);
        el.classList.toggle('is-past', i < step);
      });
    };
    const queue = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(paint);
    };
    // Short screens (phones held sideways) get the plain list instead
    const setLive = () => {
      making.classList.toggle('is-live', roomy.matches);
      current = -1;
      queue();
    };
    roomy.addEventListener('change', setLive);
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    setLive();
    new IntersectionObserver((entries, observer) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      making.classList.add('is-drawn'); // the sketch draws itself once
    }, { threshold: 0.12 }).observe(making);
  }

  // ==========================================================
  // LIGHT FOLLOWS THE MOUSE ALONG CARD EDGES
  // ==========================================================
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && !calm) {
    $$('.card-clean, .glass-panel, .size-panel').forEach((card) => {
      const glow = document.createElement('span');
      glow.className = 'edge-glow';
      glow.setAttribute('aria-hidden', 'true');
      card.classList.add('has-glow');
      card.append(glow);
      card.addEventListener('pointermove', (e) => {
        const box = card.getBoundingClientRect();
        glow.style.setProperty('--x', e.clientX - box.left + 'px');
        glow.style.setProperty('--y', e.clientY - box.top + 'px');
      }, { passive: true });
    });
  }

  // ==========================================================
  // WHAT A PIECE IS MADE OF: A ROW LIFTS ITS LAYER OUT OF THE STACK
  // ==========================================================
  const layers = $('#layers');
  const rows = $$('.layer-row', layers);
  let kept = 0; // the layer picked with a tap, 0 for none
  const pick = (number) => {
    $('.layers-art', layers).classList.toggle('has-pick', number > 0);
    $$('.layer', layers).forEach((sheet) => sheet.classList.toggle('is-pick', Number(sheet.dataset.layer) === number));
  };
  rows.forEach((row) => {
    const number = Number(row.dataset.layer);
    row.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pick(number); });
    row.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') pick(kept); });
    row.addEventListener('click', () => {
      kept = kept === number ? 0 : number;
      rows.forEach((r) => r.setAttribute('aria-pressed', String(Number(r.dataset.layer) === kept)));
      pick(kept);
    });
  });

  // ==========================================================
  // THE FLOATING CALL BUTTONS STEP ASIDE FOR ANYTHING THAT CAN BE TAPPED BENEATH THEM
  // ==========================================================
  const dock = $('.floating-actions-dock');
  const beneath = new Set();
  const controls = $$('.filter-btn, .search, .portfolio-card a, .size-panel, .layer-row, #wholesale a, #conciergeForm, .finale-content a, footer a');
  let dockWatch = null;
  let dockTimer = null;
  const watchDock = () => {
    // The place where the buttons float, measured from the edges of the screen
    const place = getComputedStyle(dock);
    const area = [dock.offsetTop, parseFloat(place.right), parseFloat(place.bottom), dock.offsetLeft];
    if (dockWatch) dockWatch.disconnect();
    beneath.clear();
    dockWatch = new IntersectionObserver((entries) => {
      entries.forEach((entry) => beneath[entry.isIntersecting ? 'add' : 'delete'](entry.target));
      clearTimeout(dockTimer); // wait for the scroll to settle, so they don't flicker past every card
      dockTimer = setTimeout(() => dock.classList.toggle('is-aside', beneath.size > 0), 160);
    }, { rootMargin: area.map((edge) => `${-edge}px`).join(' ') });
    controls.forEach((el) => dockWatch.observe(el));
  };
  watchDock();
  let dockResize = null;
  window.addEventListener('resize', () => {
    clearTimeout(dockResize);
    dockResize = setTimeout(watchDock, 200);
  });

  // ==========================================================
  // SMALL THINGS
  // ==========================================================
  // The moving strip can be stopped, by its button or with a tap
  const strip = $('.marquee-strip');
  const pause = $('.marquee-pause', strip);
  const setPaused = (paused) => {
    strip.classList.toggle('is-paused', paused);
    pause.setAttribute('aria-pressed', String(paused));
  };
  strip.addEventListener('click', () => setPaused(!strip.classList.contains('is-paused')));

  // A link to a question opens it
  const openQuestion = () => {
    const question = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (question && question.matches('details')) question.open = true;
  };
  window.addEventListener('hashchange', openQuestion);
  $$('a[href="#faqDelivery"]').forEach((a) => a.addEventListener('click', () => { $('#faqDelivery').open = true; }));
  openQuestion();

  // On paper every answer is open. Questions share a name so only one opens at a time; it is taken off meanwhile.
  let questions = [];
  let wasOpen = [];
  window.addEventListener('beforeprint', () => {
    if (questions.length && !questions[0].hasAttribute('name')) return; // already opened for printing
    questions = $$('.faq-item'); // with any answers added from business.js
    wasOpen = questions.filter((q) => q.open);
    questions.forEach((q) => { q.removeAttribute('name'); q.open = true; });
  });
  window.addEventListener('afterprint', () => {
    questions.forEach((q) => { q.open = wasOpen.includes(q); q.setAttribute('name', 'faq'); });
  });

  const year = String(new Date().getFullYear());
  $$('[data-year]').forEach((el) => { if (year > el.textContent) el.textContent = year; });

  // ==========================================================
  // WORKSHOP DETAILS FROM business.js (empty ones stay hidden)
  // ==========================================================
  const info = window.BUSINESS || {};
  const text = (value) => (typeof value === 'string' ? value.trim() : '');
  const link = (value) => (/^https?:\/\//i.test(text(value)) ? text(value) : '');
  const make = (tag, className, content) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (content) el.textContent = content;
    return el;
  };
  const makeLink = (href, label) => {
    const a = make('a', 'visit-link', label);
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
  };

  // "Open now" by the clock in India, wherever the visitor is
  const openStatus = () => {
    const minutes = (time) => {
      const m = /^(\d{1,2}):(\d{2})$/.exec(text(time));
      return m ? m[1] * 60 + Number(m[2]) : NaN;
    };
    const opens = minutes(info.opens);
    const closes = minutes(info.closes);
    if (!(opens < closes)) return null;
    const say = (mins) => {
      const hour = Math.floor(mins / 60);
      return (hour % 12 || 12) + (mins % 60 ? ':' + String(mins % 60).padStart(2, '0') : '') + (hour < 12 ? ' am' : ' pm');
    };
    const parts = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).forEach((part) => { parts[part.type] = part.value; });
    const now = parts.hour * 60 + Number(parts.minute);
    const off = (info.closedOn || []).map((day) => String(day).toLowerCase());
    const open = !off.includes(parts.weekday.toLowerCase()) && now >= opens && now < closes;
    return {
      open,
      now: open ? 'Open now, until ' + say(closes) : 'Closed right now',
      hours: say(opens) + ' to ' + say(closes) + (off.length ? ', closed ' + info.closedOn.join(' and ') : ', every day')
    };
  };

  const visit = $('#visit');
  const reviews = (info.reviews || []).filter((r) => r && text(r.text) && text(r.name));
  const photos = (info.photos || []).filter((p) => p && text(p.file));
  const status = openStatus();

  photos.forEach((p) => {
    const figure = make('figure', 'shop-photo');
    const img = make('img');
    img.loading = 'lazy';
    img.decoding = 'async';
    img.src = text(p.file);
    img.alt = text(p.caption) || 'From our workshop';
    img.addEventListener('error', () => figure.remove()); // a wrong file name leaves no broken box
    figure.append(img);
    if (text(p.caption)) figure.append(make('figcaption', '', text(p.caption)));
    $('.shop-photos', visit).append(figure);
  });

  reviews.forEach((r) => {
    const figure = make('figure', 'review card-clean');
    figure.append(make('blockquote', '', text(r.text)));
    const who = make('figcaption');
    who.append(make('strong', '', text(r.name)));
    if (text(r.place)) who.append(make('span', '', text(r.place)));
    figure.append(who);
    $('.reviews', visit).append(figure);
  });

  const facts = $('.visit-facts', visit);
  const addFact = (label, ...content) => {
    const row = make('div');
    const value = make('dd');
    value.append(...content);
    row.append(make('dt', '', label), value);
    facts.append(row);
  };
  if (text(info.owner)) {
    addFact('Owner', text(info.owner));
    $$('[data-owner]').forEach((el) => { el.textContent = text(info.owner); });
  }
  if (text(info.address)) addFact('Workshop', text(info.address), ...(link(info.mapLink) ? [makeLink(link(info.mapLink), 'Open in Google Maps')] : []));
  if (status) {
    addFact('Hours', status.hours);
    const badge = make('p', 'open-badge' + (status.open ? ' is-open' : ''), status.now);
    $('#wholesale [data-phone-text]').after(badge);
  }
  if (text(info.since)) addFact('Working since', text(info.since));
  if (text(info.gst)) addFact('GST number', text(info.gst));
  if (link(info.googleReviews)) addFact('Reviews', makeLink(link(info.googleReviews), 'Read our Google reviews'));

  // Email, and your pages on other sites
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text(info.email)) ? text(info.email) : '';
  const pages = [['Instagram', info.instagram], ['Facebook', info.facebook], ['YouTube', info.youtube], ['JustDial', info.justdial], ['IndiaMART', info.indiamart]]
    .map(([name, url]) => [name, link(url)])
    .filter(([, url]) => url);
  const mailTo = (className) => {
    const a = make('a', className, email);
    a.href = 'mailto:' + email;
    return a;
  };
  if (email) {
    addFact('Email', mailTo('visit-link'));
    const footerCall = $('footer a[data-phone-text]');
    if (footerCall) {
      const row = make('li');
      row.append(mailTo('hover:text-[#3b82f6] transition-colors block'));
      footerCall.closest('li').after(row);
    }
  }
  if (pages.length) {
    addFact('Find us on', ...pages.map(([name, url]) => makeLink(url, name)));
    const footerPages = $('[data-footer-pages]');
    footerPages.append(...pages.map(([name, url]) => {
      const a = makeLink(url, name);
      a.className = '';
      return a;
    }));
    footerPages.hidden = false;
  }

  // More answers for "Common questions", each shown once it is written
  const faqList = $('.faq-list');
  [
    ['leadTime', 'How long does an order take?'],
    ['payment', 'How do I pay?'],
    ['installation', 'Do you install the piece?'],
    ['guarantee', 'Is there a guarantee?'],
    ['rental', 'Do you rent out gates for events?']
  ].forEach(([key, question]) => {
    if (!faqList || !text(info[key])) return;
    const item = make('details', 'faq-item');
    item.setAttribute('name', 'faq');
    item.append(make('summary', '', question), make('p', '', text(info[key])));
    faqList.append(item);
  });
  if (text(info.prices) && $('#faqCost')) $('#faqCost').append(make('p', '', text(info.prices)));

  // A festival or season notice, shown until its last day (by the date in India)
  const notice = $('#seasonNotice');
  const day = {};
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date()).forEach((part) => { day[part.type] = part.value; });
  const today = day.year + '-' + day.month + '-' + day.day;
  const lastDay = text(info.noticeUntil);
  if (notice && text(info.notice) && !(/^\d{4}-\d{2}-\d{2}$/.test(lastDay) && today > lastDay)) {
    notice.textContent = text(info.notice);
    notice.hidden = false;
  }

  $('.shop-photos', visit).hidden = !photos.length;
  $('.reviews', visit).hidden = !reviews.length;
  facts.hidden = !facts.children.length;
  visit.hidden = !(photos.length || reviews.length || facts.children.length);
  $$('[data-visit-link]').forEach((el) => { el.hidden = visit.hidden; }); // "About" in the menus

  // Tell search engines the same facts
  const schema = $('script[type="application/ld+json"]');
  if (schema) {
    const data = JSON.parse(schema.textContent);
    data.telephone = $('a[href^="tel:"]').getAttribute('href').slice(4);
    if (text(info.address)) {
      // The city has its own field, so it is cut from the street line
      const address = text(info.address).replace(/\s*\n\s*/g, ', ');
      const pin = /\b[1-9]\d{2}\s?\d{3}\b/.exec(address);
      data.address.streetAddress = address.replace(/,\s*Lucknow\b.*$/i, '');
      if (pin) data.address.postalCode = pin[0].replace(/\s/, '');
    }
    if (link(info.mapLink)) data.hasMap = link(info.mapLink);
    if (text(info.since)) data.foundingDate = text(info.since);
    if (text(info.owner)) data.founder = { '@type': 'Person', name: text(info.owner) };
    if (email) data.email = email;
    if (pages.length) data.sameAs = pages.map(([, url]) => url);
    schema.textContent = JSON.stringify(data);
  }
});
