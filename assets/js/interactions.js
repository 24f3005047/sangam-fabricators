// Theme switch, magnetic Imagine button, gliding filter pill, photo skeletons,
// saved designs (liquid heart + menu) and hold-to-confirm buttons. Runs after luxury.js.
document.addEventListener('DOMContentLoaded', () => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const root = document.documentElement;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Private browsing can refuse storage; the page still works, it just forgets
  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch { /* not saved */ } }
  };
  // Restart a one-off CSS animation
  const replay = (el, name) => {
    el.classList.remove(name);
    void el.getBoundingClientRect();
    el.classList.add(name);
  };

  // ==========================================================
  // THEME SWITCH (TOGGLE SQUASH)
  // ==========================================================
  const toggle = $('#themeToggle');
  const thumb = $('.theme-thumb', toggle);
  const themeColor = $('meta[name="theme-color"]');
  const isLight = () => root.dataset.theme === 'light';
  const showTheme = () => {
    toggle.setAttribute('aria-checked', String(isLight()));
    themeColor.content = isLight() ? '#ffffff' : '#020204';
  };
  const setTheme = (light) => {
    if (light) root.dataset.theme = 'light';
    else delete root.dataset.theme;
    showTheme();
  };
  showTheme();

  toggle.addEventListener('click', () => {
    const light = !isLight();
    store.set('theme', light ? 'light' : 'dark');
    replay(thumb, 'is-moving');
    if (calm || !document.startViewTransition) return setTheme(light);
    const box = toggle.getBoundingClientRect();
    root.style.setProperty('--theme-x', box.left + box.width / 2 + 'px');
    root.style.setProperty('--theme-y', box.top + box.height / 2 + 'px');
    root.classList.add('theme-change');
    document.startViewTransition(() => setTheme(light)).finished.finally(() => root.classList.remove('theme-change'));
  });

  // ==========================================================
  // MAGNETIC IMAGINE BUTTON
  // ==========================================================
  const magnet = $('#imagineBtn');
  if (magnet && hasMouse && !calm) {
    const label = $('span', magnet);
    const reach = 60; // pixels around the button where it starts to pull
    let x = 0, y = 0, speedX = 0, speedY = 0, goalX = 0, goalY = 0, frame = null;

    const step = () => {
      speedX = (speedX + (goalX - x) * 0.16) * 0.74;
      speedY = (speedY + (goalY - y) * 0.16) * 0.74;
      x += speedX;
      y += speedY;
      if (!goalX && !goalY && Math.abs(x) + Math.abs(y) + Math.abs(speedX) + Math.abs(speedY) < 0.05) {
        x = y = speedX = speedY = 0;
        frame = null;
        magnet.style.transform = label.style.transform = '';
        return;
      }
      magnet.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
      label.style.transform = `translate(${(x * 0.45).toFixed(2)}px, ${(y * 0.45).toFixed(2)}px)`;
      frame = requestAnimationFrame(step);
    };
    const pull = (toX, toY) => {
      goalX = toX;
      goalY = toY;
      if (frame === null && (toX || toY || x || y)) frame = requestAnimationFrame(step);
    };
    document.addEventListener('pointermove', (e) => {
      const box = magnet.getBoundingClientRect();
      const dx = e.clientX - (box.left - x + box.width / 2);
      const dy = e.clientY - (box.top - y + box.height / 2);
      const near = Math.abs(dx) < box.width / 2 + reach && Math.abs(dy) < box.height / 2 + reach;
      pull(near ? dx * 0.3 : 0, near ? dy * 0.3 : 0);
    }, { passive: true });
    root.addEventListener('mouseleave', () => pull(0, 0));
  }

  // ==========================================================
  // FILTER PILL GLIDE
  // ==========================================================
  const bar = $('.filter-bar');
  const pill = document.createElement('span');
  pill.className = 'filter-pill';
  bar.prepend(pill);
  bar.classList.add('has-pill');
  const placePill = () => {
    const active = $('.filter-btn.active', bar);
    pill.style.width = active.offsetWidth + 'px';
    pill.style.height = active.offsetHeight + 'px';
    pill.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
  };
  requestAnimationFrame(() => requestAnimationFrame(() => pill.classList.add('is-ready')));
  $$('.filter-btn', bar).forEach((button) => button.addEventListener('click', placePill));
  const barSize = new ResizeObserver(placePill); // before the first paint, when fonts arrive, when the phone is turned
  barSize.observe(bar);
  $$('.filter-btn', bar).forEach((button) => barSize.observe(button));

  // ==========================================================
  // SKELETON HANDOFF: SHIMMER UNTIL THE PHOTO IS READY
  // ==========================================================
  const waitFor = (img) => {
    const frame = img.parentElement;
    const ready = () => {
      if (!frame.classList.contains('photo-wait')) return;
      frame.classList.replace('photo-wait', 'photo-ready');
      setTimeout(() => frame.classList.remove('photo-ready'), 700);
    };
    const check = () => {
      frame.classList.remove('photo-ready', 'photo-wait');
      if (img.complete) return;
      frame.classList.add('photo-wait');
    };
    img.addEventListener('load', ready);
    img.addEventListener('error', ready);
    check();
    return check;
  };
  const cards = $$('.portfolio-card');
  cards.forEach((card) => waitFor($('img', card)));
  const viewerPhoto = $('.lightbox-photo img');
  if (viewerPhoto) {
    const check = waitFor(viewerPhoto);
    new MutationObserver(check).observe(viewerPhoto, { attributes: true, attributeFilter: ['src'] });
  }

  // ==========================================================
  // SAVED DESIGNS: LIQUID HEART AND A MENU THAT GROWS FROM THE HEADER HEART
  // ==========================================================
  const designs = new Map(cards.map((card) => [card.dataset.cutout, card]));
  const nameOf = (id) => $('h3', designs.get(id)).textContent.trim();
  // Hearts used to be kept by title, so a new title lost them. Old ones are turned into ids here.
  const oldNames = { 'Botanical Theme Event Portal': 'botanical-portal', 'Serene Buddha Wall Relief': 'buddha' };
  const toId = (entry) => (designs.has(entry) ? entry : oldNames[entry] || [...designs.keys()].find((id) => nameOf(id) === entry));
  let saved = [];
  try { saved = JSON.parse(store.get('savedDesigns')) || []; } catch { /* unreadable, start empty */ }
  saved = Array.isArray(saved) ? [...new Set(saved.map(toId))].filter((id) => designs.has(id)) : [];

  // After a deploy every design has a small page of its own (see luxury.js)
  const pageOf = (id) => location.origin + (root.hasAttribute('data-design-pages') ? '/design/' + id + '.html' : location.pathname + '#design-' + id);
  const menu = $('#savedMenu');
  const menuBtn = $('#savedBtn');
  const count = $('#savedCount');
  const list = $('.saved-list', menu);
  const hearts = new Map();

  const drawSaved = () => {
    const before = count.textContent;
    count.hidden = !saved.length;
    count.textContent = saved.length || '';
    if (before && saved.length && count.textContent !== before) replay(count, 'is-bumped');
    menuBtn.setAttribute('aria-label', 'Saved designs' + (saved.length ? ', ' + saved.length : ''));
    menu.classList.toggle('has-items', saved.length > 0);
    list.replaceChildren(...saved.map((id) => {
      const name = nameOf(id);
      const item = document.createElement('li');
      const photo = document.createElement('img');
      photo.src = $('img', designs.get(id)).getAttribute('srcset').split(' ')[0];
      photo.alt = '';
      photo.width = photo.height = 52;
      const label = document.createElement('span');
      label.textContent = name;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.setAttribute('aria-label', 'Remove ' + name);
      remove.innerHTML = '<svg aria-hidden="true" class="icon"><use href="#i-x"/></svg>';
      remove.addEventListener('click', () => {
        setSaved(id, false);
        ($('button', list) || menuBtn).focus({ preventScroll: true });
      });
      // The photo and name open the design
      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'saved-open';
      open.setAttribute('aria-label', 'Open ' + name);
      open.append(photo, label);
      open.addEventListener('click', () => {
        closeMenu(false);
        const card = designs.get(id);
        const show = () => {
          const opener = $('.card-open', card);
          opener.focus({ preventScroll: true }); // the viewer gives the focus back here when it closes
          opener.click();
        };
        if (card.style.display === 'none') {
          $('.filter-btn[data-filter="all"]').click(); // a filter or search was hiding it
          setTimeout(show, 80);
        } else show();
      });
      item.append(open, remove);
      return item;
    }));
  };

  const setSaved = (id, on) => {
    saved = saved.filter((other) => other !== id);
    if (on) saved.push(id);
    store.set('savedDesigns', JSON.stringify(saved));
    const heart = hearts.get(id);
    heart.setAttribute('aria-pressed', String(on));
    heart.classList.remove('is-filling', 'is-draining');
    replay(heart, on ? 'is-filling' : 'is-draining');
    drawSaved();
  };

  let heartNumber = 0;
  designs.forEach((card, id) => {
    const clip = 'heartClip' + (heartNumber += 1);
    const shape = 'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z';
    const heart = document.createElement('button');
    heart.type = 'button';
    heart.className = 'heart';
    heart.setAttribute('aria-label', 'Save ' + nameOf(id));
    heart.setAttribute('aria-pressed', String(saved.includes(id)));
    heart.innerHTML =
      `<svg viewBox="0 0 24 24" aria-hidden="true"><clipPath id="${clip}"><path d="${shape}"/></clipPath>` +
      `<g clip-path="url(#${clip})"><g class="heart-level"><path class="heart-wave" d="M0 2q6-4 12 0t12 0 12 0 12 0V30H0z"/></g></g>` +
      `<path class="heart-line" d="${shape}"/></svg>`;
    heart.addEventListener('click', () => setSaved(id, !saved.includes(id)));
    hearts.set(id, heart);
    $('img', card).parentElement.append(heart);
  });
  drawSaved();

  // ----- The list as text, with a link to each design: the phone's share menu, or copied on a computer -----
  const shareBtn = $('.saved-share', menu);
  const shareBtnText = shareBtn.textContent;
  let shareBtnTimer = null;
  shareBtn.addEventListener('click', async () => {
    const text = 'Designs I like on Krishna Fiber, a personal project by Om Shiv Verma:\n' +
      saved.map((id) => '• ' + nameOf(id) + '\n  ' + pageOf(id)).join('\n');
    if (navigator.share && !hasMouse) {
      navigator.share({ title: 'Krishna Fiber', text }).catch(() => {}); // closed without sharing
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      shareBtn.textContent = 'List copied';
    } catch {
      shareBtn.textContent = 'Could not copy the list';
    }
    clearTimeout(shareBtnTimer);
    shareBtnTimer = setTimeout(() => { shareBtn.textContent = shareBtnText; }, 2500);
  });

  // ----- Menu -----
  let hideTimer;
  const menuOpen = () => menu.classList.contains('is-open');
  const placeMenu = () => {
    const from = menuBtn.getBoundingClientRect();
    const width = menu.offsetWidth;
    const middle = from.left + from.width / 2;
    const left = Math.max(12, Math.min(root.clientWidth - width - 12, middle - width * 0.6));
    menu.style.left = left + 'px';
    menu.style.top = from.bottom + 10 + 'px';
    menu.style.setProperty('--from-x', middle - left + 'px');
  };
  const openMenu = () => {
    clearTimeout(hideTimer);
    menu.hidden = false;
    placeMenu();
    void menu.offsetWidth; // start the opening from its small size
    menu.classList.add('is-open');
    menuBtn.setAttribute('aria-expanded', 'true');
    menu.tabIndex = -1;
    menu.focus({ preventScroll: true });
  };
  const closeMenu = (returnFocus) => {
    if (!menuOpen()) return;
    menu.classList.remove('is-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    hideTimer = setTimeout(() => { menu.hidden = true; }, 240);
    if (returnFocus) menuBtn.focus({ preventScroll: true });
  };
  menuBtn.addEventListener('click', () => (menuOpen() ? closeMenu(true) : openMenu()));
  document.addEventListener('pointerdown', (e) => {
    // A removed row is no longer inside the menu by the time this runs, so check the path
    if (!e.composedPath().includes(menu) && !e.composedPath().includes(menuBtn)) closeMenu(false);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen()) closeMenu(true); });
  menu.addEventListener('focusout', (e) => {
    if (e.relatedTarget && !menu.contains(e.relatedTarget) && e.relatedTarget !== menuBtn) closeMenu(false);
  });
  window.addEventListener('resize', () => { if (menuOpen()) placeMenu(); });

  // ==========================================================
  // HOLD TO CONFIRM
  // ==========================================================
  const HOLD_MS = 1100;
  const actions = {
    saved: () => {
      [...saved].forEach((id) => setSaved(id, false));
      menu.focus({ preventScroll: true }); // the button goes away with the list
    },
    form: () => {
      const form = $('#ideaForm');
      form.reset();
      $('#scaleSlider', form).dispatchEvent(new Event('input'));
    }
  };
  $$('.hold-btn').forEach((button) => {
    const label = $('.hold-label', button);
    const text = label.textContent;
    let timer = null;
    let textTimer = null;
    let viaPress = false; // a finger, mouse or key started this
    let armed = false;

    const say = (message, ms) => {
      label.textContent = message;
      clearTimeout(textTimer);
      textTimer = setTimeout(() => { label.textContent = text; armed = false; }, ms);
    };
    const confirm = () => {
      timer = null;
      button.classList.remove('is-holding');
      replay(button, 'is-confirmed');
      actions[button.dataset.hold]();
      say('Cleared', 1600);
    };
    const start = () => {
      if (timer !== null) return;
      viaPress = true;
      button.classList.add('is-holding');
      timer = setTimeout(confirm, HOLD_MS);
    };
    const stop = () => {
      if (timer === null) return;
      clearTimeout(timer);
      timer = null;
      button.classList.remove('is-holding');
      say('Keep holding to clear', 1600);
    };
    button.addEventListener('pointerdown', (e) => { if (e.button === 0) start(); });
    ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach((type) => button.addEventListener(type, stop));
    button.addEventListener('contextmenu', (e) => e.preventDefault()); // long press on phones
    button.addEventListener('keydown', (e) => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      if (!e.repeat) start();
    });
    button.addEventListener('keyup', (e) => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      stop();
    });
    // Screen readers and voice control can only click: ask for a second click instead of a hold
    button.addEventListener('click', () => {
      if (viaPress) { viaPress = false; return; }
      if (armed) { armed = false; return confirm(); }
      armed = true;
      say('Press again to clear', 5000);
    });
  });
});
