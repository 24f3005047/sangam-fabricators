document.addEventListener('DOMContentLoaded', () => {
  document.documentElement.classList.add('js-ready');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // True only for a real mouse/trackpad. Hover effects stay off on touch screens,
  // where an emulated mousemove would leave cards stuck mid-tilt after a tap.
  const hasMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // A number set in business.js replaces the one in index.html on every call and WhatsApp link
  const ownNumber = String((window.BUSINESS || {}).phone || '').replace(/\D/g, '').replace(/^0+/, '').replace(/^(\d{10})$/, '91$1');
  if (/^\d{11,15}$/.test(ownNumber)) {
    document.querySelectorAll('a[href^="tel:"]').forEach((link) => { link.href = 'tel:+' + ownNumber; });
    document.querySelectorAll('a[href^="https://wa.me/"]').forEach((link) => {
      link.href = link.getAttribute('href').replace(/wa\.me\/\d+/, 'wa.me/' + ownNumber);
    });
  }

  // Everything else on the page reads the number from the first call link
  const phone = document.querySelector('a[href^="tel:"]').getAttribute('href').replace(/\D/g, '');
  document.querySelectorAll('[data-phone-text]').forEach((el) => {
    el.textContent = phone.replace(/^(\d{2})(\d{5})(\d{5})$/, '+$1 $2 $3');
  });

  // After a deploy every design also has a small page of its own (vercel-build.sh). Shared, it shows that
  // design's photo and name in WhatsApp; in an enquiry it shows the workshop exactly which design is meant.
  const designPages = document.documentElement.hasAttribute('data-design-pages');
  const designPage = (id) => (designPages && id ? location.origin + '/design/' + id + '.html' : '');
  document.querySelectorAll('.portfolio-card').forEach((card) => {
    const ask = card.querySelector('a[href*="wa.me/"]');
    const page = designPage(card.dataset.cutout);
    if (!ask || !page || !ask.getAttribute('href').includes('?text=')) return;
    const [start, message] = ask.getAttribute('href').split('?text=');
    ask.href = start + '?text=' + encodeURIComponent(decodeURIComponent(message) + '\n' + page);
  });

  // ==========================================================
  // COMPARISON SLIDER (mouse, touch and keyboard)
  // ==========================================================
  const baContainer = document.getElementById('referenceSlider');
  if (baContainer) {
    const handle = baContainer.querySelector('.ba-handle');
    let position = 50;
    let dragging = false;
    let touch = null; // where a finger went down, until it is clear which way it moves

    function setPosition(pct) {
      position = Math.min(100, Math.max(0, pct));
      baContainer.style.setProperty('--ba-pos', position + '%');
      handle.setAttribute('aria-valuenow', String(Math.round(position)));
    }

    function moveToPointer(e) {
      const rect = baContainer.getBoundingClientRect();
      setPosition(((e.clientX - rect.left) / rect.width) * 100);
    }

    baContainer.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      baContainer.setPointerCapture(e.pointerId);
      dragging = e.pointerType === 'mouse';
      touch = dragging ? null : { x: e.clientX, y: e.clientY };
      if (dragging) moveToPointer(e);
    });
    baContainer.addEventListener('pointermove', (e) => {
      // Scrolling past with a finger must not shift the divider: only a clear sideways move does
      if (touch) {
        const dx = Math.abs(e.clientX - touch.x);
        const dy = Math.abs(e.clientY - touch.y);
        if (Math.max(dx, dy) < 8) return;
        dragging = dx > dy;
        touch = null;
      }
      if (dragging) moveToPointer(e);
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((type) => {
      baContainer.addEventListener(type, () => { dragging = false; touch = null; });
    });

    handle.addEventListener('keydown', (e) => {
      const targets = {
        ArrowLeft: position - 5,
        ArrowDown: position - 5,
        ArrowRight: position + 5,
        ArrowUp: position + 5,
        Home: 0,
        End: 100
      };
      if (!(e.key in targets)) return;
      e.preventDefault();
      setPosition(targets[e.key]);
    });
  }

  // ==========================================================
  // PORTFOLIO FILTER TABS
  // ==========================================================
  const filterButtons = document.querySelectorAll('.filter-btn');
  const portfolioCards = document.querySelectorAll('.portfolio-card');

  let showing = new Set(portfolioCards);
  const showCards = (matches) => {
    const shown = new Set([...portfolioCards].filter(matches));
    const apply = () => portfolioCards.forEach((card) => { card.style.display = shown.has(card) ? '' : 'none'; });
    const same = [...portfolioCards].every((card) => showing.has(card) === shown.has(card));
    showing = shown;
    if (!same) (window.glideCards || ((change) => change()))(apply); // motion.js makes them glide
    return shown.size;
  };

  // ----- Search: the round button opens into a field over the filters -----
  const search = document.getElementById('designSearch');
  const searchInput = document.getElementById('searchInput');
  const searchOpen = search.querySelector('.search-open');
  const searchClose = search.querySelector('.search-close');
  const searchEmpty = document.getElementById('searchEmpty');
  const allWorks = document.querySelector('.filter-btn[data-filter="all"]');

  // Letters of every script count, so "\u0939\u0928\u0941\u092e\u093e\u0928" works as well as "Hanuman". "21ft" is read as "21 ft".
  const toWords = (text) => text.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .replace(/(\p{N})(\p{L})/gu, '$1 $2').split(' ').filter(Boolean);
  const skipWords = new Set(toWords('ji jee shri shree sri lord maa the of a an for with and in ki ka ke me ' +
    '\u091c\u0940 \u0936\u094d\u0930\u0940 \u092e\u093e\u0901 \u092e\u093e\u0902 \u0915\u0940 \u0915\u093e \u0915\u0947'));
  const sizeWords = new Set(toWords('ft feet foot fit height tall size \u092b\u0940\u091f \u092b\u093f\u091f \u092b\u0941\u091f'));
  // "Hanumanji" is Hanuman, "gates" is gate
  const stem = (word) => word.replace(/^(.{4,})ji$/, '$1').replace(/^(.{3,}[^s])s$/, '$1');
  // What people call each kind of design, on top of the words on its card
  const kindWords = {
    religious: 'idol statue murti moorti moorthi murthi pratima god bhagwan mandir temple ' +
      '\u092e\u0942\u0930\u094d\u0924\u093f \u092d\u0917\u0935\u093e\u0928 \u092e\u0902\u0926\u093f\u0930',
    events: 'gate arch portal entrance entry dwar darwaza wedding shaadi shadi marriage party event function',
    custom: 'sculpture statue idol murti custom'
  };
  const cardWords = new Map([...portfolioCards].map((card) => [card, toWords([
    ...[...card.querySelectorAll('h3, h3 + p, span:first-child')].map((el) => el.textContent),
    card.querySelector('img').nextElementSibling.textContent, card.dataset.keywords, kindWords[card.dataset.category],
    'fiber fibre \u092b\u093e\u0907\u092c\u0930' // every design is made of it
  ].join(' '))]));

  const setSearch = (open) => {
    search.classList.toggle('is-open', open);
    searchOpen.setAttribute('aria-expanded', String(open));
    searchInput.tabIndex = open ? 0 : -1;
    searchClose.tabIndex = open ? 0 : -1;
  };
  // A line above the cards: nothing found, or the size asked for isn't on show
  const say = (message, withCards) => {
    searchEmpty.hidden = !message;
    searchEmpty.textContent = message;
    searchEmpty.classList.toggle('is-note', Boolean(withCards));
  };
  const closeSearch = () => {
    setSearch(false);
    searchInput.value = '';
    say('');
  };
  searchOpen.addEventListener('click', () => {
    if (!allWorks.classList.contains('active')) allWorks.click(); // search looks through every design
    setSearch(true);
    searchInput.focus({ preventScroll: true });
  });
  searchInput.addEventListener('input', () => {
    const typed = toWords(searchInput.value);
    const numbers = typed.filter((word) => /^\p{N}+$/u.test(word));
    let words = typed.filter((word) => !skipWords.has(word) && !numbers.includes(word) && !sizeWords.has(word)).map(stem);
    if (!words.length && !numbers.length) words = typed.map(stem); // only a word like "shri" so far
    const fits = (card) => words.every((word) => cardWords.get(card).some((own) => own.startsWith(word)));
    const rightSize = (card) => numbers.every((number) => cardWords.get(card).includes(number));

    const exact = [...portfolioCards].filter((card) => fits(card) && rightSize(card));
    if (exact.length) {
      showCards((card) => exact.includes(card));
      return say('');
    }
    const anySize = numbers.length ? [...portfolioCards].filter(fits) : [];
    showCards((card) => anySize.includes(card));
    if (anySize.length) return say('Every piece is made to order, so ' + (anySize.length > 1 ? 'any of these' : 'this one') + ' can be built in the height you need.', true);
    say('No design here matches \u201c' + searchInput.value.trim() + '\u201d. Send us a photo and we can make it.');
  });
  const leaveSearch = () => {
    allWorks.click(); // shows every card again and closes the field
    searchOpen.focus({ preventScroll: true });
  };
  searchClose.addEventListener('click', leaveSearch);
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); leaveSearch(); }
  });

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterButtons.forEach((b) => {
        const selected = b === btn;
        b.classList.toggle('active', selected);
        b.classList.toggle('border-[#3b82f6]', selected);
        b.classList.toggle('text-[#3b82f6]', selected);
        b.classList.toggle('border-white/10', !selected);
        b.classList.toggle('text-[#9aa0a6]', !selected);
        b.setAttribute('aria-pressed', String(selected));
      });

      closeSearch();
      showCards((card) => {
        const filter = btn.getAttribute('data-filter');
        return filter === 'all' || card.getAttribute('data-category') === filter;
      });
    });
  });

  // Footer links jump to the collection with the matching filter already on
  document.querySelectorAll('[data-show-filter]').forEach((link) => {
    link.addEventListener('click', () => {
      document.querySelector('.filter-btn[data-filter="' + link.dataset.showFilter + '"]').click();
    });
  });

  // ==========================================================
  // FILL THE QUOTE FORM FROM A DESIGN (photo viewer, real-size viewer)
  // ==========================================================
  const formCategories = {
    religious: 'God Statue',
    events: 'Event Gate',
    custom: 'Custom Sculpture / Portrait'
  };
  let autoDetails = '';
  document.addEventListener('quote:fill', (e) => {
    const { category, feet, title, id } = e.detail;
    const form = document.getElementById('conciergeForm');
    form.querySelectorAll('input[name="conciergeCategory"]').forEach((input) => {
      input.checked = input.value === formCategories[category];
    });
    if (feet) {
      const scale = document.getElementById('scaleSlider');
      scale.value = feet;
      scale.dispatchEvent(new Event('input', { bubbles: true }));
    }
    // Never overwrite something the visitor typed
    const details = document.getElementById('projectDetails');
    if (!details.value.trim() || details.value === autoDetails) {
      autoDetails = 'Similar to: ' + title + (designPage(id) ? '\n' + designPage(id) : '');
      details.value = autoDetails;
    }
    form.dispatchEvent(new Event('input'));
    // Start at the first question, already answered. Focusing the name field would hide it behind the phone's keyboard.
    form.scrollIntoView();
    form.querySelector('input[name="conciergeCategory"]:checked').focus({ preventScroll: true });
  });

  // ==========================================================
  // COLLECTION PHOTO VIEWER
  // ==========================================================
  const lightbox = document.getElementById('lightbox');
  if (lightbox && lightbox.showModal) {
    const part = (selector) => lightbox.querySelector(selector);
    const photo = part('img');
    const photoBox = part('.lightbox-photo');
    let current = null;

    const cardInfo = (card) => {
      const img = card.querySelector('img');
      return {
        src: img.getAttribute('src'),
        alt: img.alt,
        size: img.nextElementSibling.textContent.trim(),
        title: card.querySelector('h3').textContent.trim(),
        text: card.querySelector('p').textContent.trim(),
        enquire: card.querySelector('a[href*="wa.me"]').href
      };
    };

    const shownCards = () => [...portfolioCards].filter((card) => card.style.display !== 'none');

    const show = (card) => {
      current = card;
      const info = cardInfo(card);
      photo.src = info.src;
      photo.alt = info.alt;
      part('.lightbox-size').textContent = info.size;
      part('#lightboxTitle').textContent = info.title;
      part('.lightbox-text').textContent = info.text;
      part('.lightbox-enquire').href = info.enquire;
      // The address can be shared, and the phone's Back button closes the photo instead of leaving the site
      const address = '#design-' + card.dataset.cutout;
      if (location.hash.startsWith('#design-')) history.replaceState(history.state, '', address);
      else history.pushState({ viewer: true }, '', address);
      const several = shownCards().length > 1;
      part('.lightbox-prev').hidden = part('.lightbox-next').hidden = !several;
    };

    const openNow = (card) => {
      show(card);
      lightbox.showModal();
      document.body.style.overflow = 'hidden';
    };
    // The card's photo grows into the viewer, where the browser supports it
    const openViewer = (card) => {
      if (reduceMotion || !document.startViewTransition) return openNow(card);
      const root = document.documentElement;
      const thumb = card.querySelector('img');
      thumb.style.viewTransitionName = 'design';
      root.classList.add('design-change');
      document.startViewTransition(async () => {
        openNow(card);
        thumb.style.viewTransitionName = '';
        photo.style.viewTransitionName = 'design';
        // Give the larger photo a moment to arrive, but never keep anyone waiting for it
        await Promise.race([photo.decode().catch(() => {}), new Promise((done) => setTimeout(done, 300))]);
      }).finished.finally(() => {
        photo.style.viewTransitionName = '';
        root.classList.remove('design-change');
      });
    };

    // Moves through the cards that the current filter shows
    const move = (by) => {
      const shown = shownCards();
      if (shown.length < 2) return;
      show(shown[(shown.indexOf(current) + by + shown.length) % shown.length]);
    };

    portfolioCards.forEach((card) => {
      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'card-open';
      open.setAttribute('aria-label', 'View larger: ' + card.querySelector('h3').textContent.trim());
      open.innerHTML = '<svg aria-hidden="true" class="icon"><use href="#i-expand"/></svg>';
      open.addEventListener('click', () => openViewer(card));
      card.querySelector('img').parentElement.appendChild(open);
    });

    let movingOn = false; // closing because another part of the page comes next
    const closeFor = (next) => {
      movingOn = true;
      lightbox.close();
      next();
    };
    lightbox.addEventListener('close', () => {
      document.body.style.overflow = '';
      const opened = history.state && history.state.viewer;
      if (location.hash.startsWith('#design-')) {
        if (opened && !movingOn) history.back(); // undo the step that opening added
        else history.replaceState(null, '', location.pathname + location.search);
      }
      movingOn = false;
    });
    window.addEventListener('popstate', () => {
      if (lightbox.open && !location.hash.startsWith('#design-')) lightbox.close();
    });

    // A press on the dark area around the panel closes it. One that starts inside and slips out doesn't.
    const outside = (e) => {
      const box = lightbox.getBoundingClientRect();
      return e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom;
    };
    let pressedOutside = false;
    lightbox.addEventListener('pointerdown', (e) => { pressedOutside = e.target === lightbox && outside(e); });
    lightbox.addEventListener('click', (e) => {
      if (pressedOutside && e.target === lightbox && outside(e)) lightbox.close();
    });
    lightbox.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') move(-1);
      if (e.key === 'ArrowRight') move(1);
    });
    part('.lightbox-close').addEventListener('click', () => lightbox.close());
    part('.lightbox-prev').addEventListener('click', () => move(-1));
    part('.lightbox-next').addEventListener('click', () => move(1));

    // Swipe left or right on the photo
    let touchStart = null;
    photoBox.addEventListener('pointerdown', (e) => {
      touchStart = e.pointerType === 'mouse' || !e.isPrimary ? null : e.clientX;
    });
    photoBox.addEventListener('pointerup', (e) => {
      if (touchStart === null) return;
      const distance = e.clientX - touchStart;
      touchStart = null;
      if (Math.abs(distance) > 50) move(distance < 0 ? 1 : -1);
    });
    photoBox.addEventListener('pointercancel', () => { touchStart = null; });

    const feetOf = (card) => Number((cardInfo(card).size.match(/\d+/) || [0])[0]);

    part('.lightbox-quote').addEventListener('click', () => {
      closeFor(() => document.dispatchEvent(new CustomEvent('quote:fill', {
        detail: { category: current.dataset.category, feet: feetOf(current), title: cardInfo(current).title, id: current.dataset.cutout }
      })));
    });
    part('.lightbox-real').addEventListener('click', () => {
      closeFor(() => document.dispatchEvent(new CustomEvent('size:show', { detail: { id: current.dataset.cutout, feet: feetOf(current) } })));
    });

    // Share the link to this design: the phone's share sheet, or copy it on a computer
    const shareLabel = part('.lightbox-share span');
    let shareTimer = null;
    part('.lightbox-share').addEventListener('click', async () => {
      const url = designPage(current.dataset.cutout) || location.origin + location.pathname + '#design-' + current.dataset.cutout;
      const title = cardInfo(current).title;
      if (typeof window.gtag === 'function') window.gtag('event', 'design_share', { design: title });
      const say = (message) => {
        shareLabel.textContent = message;
        clearTimeout(shareTimer);
        shareTimer = setTimeout(() => { shareLabel.textContent = 'Share'; }, 2500);
      };
      if (navigator.share && !hasMouse) {
        navigator.share({ title, text: title + ' by Krishna Fiber', url }).catch(() => {}); // closed without sharing
        return;
      }
      try {
        await navigator.clipboard.writeText(url);
        say('Link copied');
      } catch {
        say('Copy it from the address bar');
      }
    });

    // Links like /#design-shiva open that design straight away
    const openFromLink = () => {
      const card = [...portfolioCards].find((c) => location.hash === '#design-' + c.dataset.cutout);
      if (!card || (lightbox.open && card === current)) return;
      if (lightbox.open) return show(card);
      card.scrollIntoView({ block: 'center', behavior: 'instant' });
      openNow(card);
    };
    window.addEventListener('hashchange', openFromLink);
    openFromLink();
  }

  // ==========================================================
  // QUOTE FORM -> WHATSAPP MESSAGE
  // ==========================================================
  const conciergeForm = document.getElementById('conciergeForm');
  if (conciergeForm) {
    const scaleSlider = document.getElementById('scaleSlider');
    const scaleDisplay = document.getElementById('scaleDisplay');
    const nameInput = document.getElementById('clientName');
    const cityInput = document.getElementById('clientCity');
    const detailsInput = document.getElementById('projectDetails');
    const qtyBox = conciergeForm.querySelector('.bulk-qty');
    const qtyInput = document.getElementById('orderQty');
    const budgetInput = document.getElementById('budget');
    const submitBtn = conciergeForm.querySelector('button[type="submit"]');
    const submitLabel = submitBtn.querySelector('span');
    const submitText = submitLabel.textContent;
    let resetTimer = null;

    const scaleText = () =>
      scaleSlider.value + (scaleSlider.value === scaleSlider.max ? '+' : '') + ' Feet';
    const updateScale = () => {
      scaleDisplay.textContent = scaleText();
      scaleSlider.setAttribute('aria-valuetext', scaleText());
    };
    scaleSlider.addEventListener('input', updateScale);
    updateScale(); // browsers can restore an old slider value on reload

    // "required" accepts spaces, so reject blank-looking answers as well
    const requireText = (input, message) => {
      const check = () => input.setCustomValidity(input.value.trim() ? '' : message);
      input.addEventListener('input', check);
      check();
    };
    requireText(nameInput, 'Please enter your name.');
    requireText(cityInput, 'Please enter your city or location.');

    // Links that promise wholesale information open the form with Wholesale selected
    document.querySelectorAll('[data-order-type="wholesale"]').forEach((link) => {
      link.addEventListener('click', () => {
        document.getElementById('orderWholesale').checked = true;
        conciergeForm.dispatchEvent(new Event('input'));
      });
    });

    const checkedValue = (name) =>
      conciergeForm.querySelector('input[name="' + name + '"]:checked').value;

    // How many pieces is asked only for bulk orders
    const isBulk = () => checkedValue('orderType').startsWith('Wholesale');
    const showQty = () => { qtyBox.hidden = !isBulk(); };
    conciergeForm.addEventListener('input', showQty);
    conciergeForm.addEventListener('reset', () => setTimeout(showQty));
    showQty(); // browsers can restore an old choice on reload

    // Optional date, from today on
    const neededBy = document.getElementById('neededBy');
    const today = new Date();
    neededBy.min = new Date(today - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const dateText = () => {
      if (!neededBy.value) return 'Not decided yet';
      const [year, month, day] = neededBy.value.split('-').map(Number);
      return new Date(year, month - 1, day).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    };

    const message = () =>
      '*✨ NEW ENQUIRY — KRISHNA FIBER (LUCKNOW)*\n\n' +
      '• *Client Name:* ' + nameInput.value.trim() + '\n' +
      '• *City:* ' + cityInput.value.trim() + '\n' +
      '• *Category:* ' + checkedValue('conciergeCategory') + '\n' +
      '• *Approx Scale:* ' + scaleText() + '\n' +
      '• *Finish:* ' + checkedValue('finish') + '\n' +
      '• *Placement:* ' + checkedValue('placement') + '\n' +
      '• *Order Volume:* ' + checkedValue('orderType') + '\n' +
      (isBulk() && qtyInput.value.trim() ? '• *Quantity:* ' + qtyInput.value.trim() + '\n' : '') +
      '• *Needed By:* ' + dateText() + '\n' +
      (budgetInput.value.trim() ? '• *Budget:* ' + budgetInput.value.trim() + '\n' : '') +
      '• *Requirement Details:* ' + (detailsInput.value.trim() || 'Custom reference discussion') + '\n\n' +
      '_Please send me a quote. I can share a reference photo or sketch here._';

    // The same message, shown in the form as it is filled in (without WhatsApp's * and _ marks)
    const bubble = conciergeForm.querySelector('.msg-bubble');
    const updateBubble = () => {
      bubble.textContent = message().replace(/\*([^*\n]+)\*/g, '$1').replace(/^_(.+)_$/m, '$1');
    };
    conciergeForm.addEventListener('input', updateBubble);
    conciergeForm.addEventListener('reset', () => setTimeout(updateBubble));
    updateBubble();

    // The browser validates first, so this only runs when every field is valid
    conciergeForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (submitBtn.classList.contains('is-sending')) return;
      if (typeof window.gtag === 'function') window.gtag('event', 'quote_form_sent', { category: checkedValue('conciergeCategory'), size: scaleText() });

      const waUrl = 'https://wa.me/' + phone + '?text=' + encodeURIComponent(message());

      // The button becomes a progress bar, then a confirmation, then itself again.
      // WhatsApp opens at once (below); the animation never delays it.
      submitBtn.classList.add('is-sending');
      submitLabel.textContent = 'Opening WhatsApp...';
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        submitBtn.classList.add('is-done');
        submitLabel.textContent = 'WhatsApp opened. Press send there';
        resetTimer = setTimeout(() => {
          submitBtn.classList.remove('is-sending', 'is-done');
          submitLabel.textContent = submitText;
        }, 3000);
      }, 1300);

      // Open straight away: browsers block pop-ups that are opened after a delay.
      const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      if (isMobile) {
        window.location.href = waUrl;
        return;
      }
      // Don't pass "noopener" here: it makes window.open return null even on success,
      // so a blocked pop-up can't be told apart from an opened one.
      const newWin = window.open(waUrl, '_blank');
      if (newWin) {
        newWin.opener = null;
      } else {
        window.location.href = waUrl;
      }
    });
  }

  // ==========================================================
  // SCROLL PROGRESS BAR
  // ==========================================================
  const scrollProgressBar = document.getElementById('scrollProgressBar');
  if (scrollProgressBar) {
    let queued = false;
    const draw = () => {
      queued = false;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      scrollProgressBar.style.transform = 'scaleX(' + progress + ')';
    };
    const queue = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(draw);
    };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    draw();
  }

  // ==========================================================
  // NAVIGATION HIGHLIGHT: FOLLOW THE SECTION ON SCREEN
  // ==========================================================
  const navLinks = document.querySelectorAll('.nav-link-item, .mobile-nav-link');
  // Sections without their own link light up the closest one
  const sectionToLink = {
    heroMuseum: '#heroMuseum',
    portfolio: '#portfolio',
    size: '#portfolio',
    'reference-lab': '#reference-lab',
    material: '#reference-lab',
    wholesale: '#wholesale',
    visit: '#visit',
    faq: '#faq',
    concierge: '#concierge',
    atelierFinale: '#concierge'
  };
  const navObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const href = sectionToLink[entry.target.id];
      navLinks.forEach((link) => {
        const current = link.getAttribute('href') === href;
        link.classList.toggle('active', current);
        if (current) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-40% 0px -59% 0px' }); // a thin line 40% down the screen
  Object.keys(sectionToLink).forEach((id) => {
    const section = document.getElementById(id);
    if (section) navObserver.observe(section);
  });

  // ==========================================================
  // SCROLL REVEAL
  // ==========================================================
  // Section titles rise in like the cards below them
  document.querySelectorAll('main section:not(#heroMuseum):not(#atelierFinale) h2').forEach((title) => {
    title.parentElement.firstElementChild.classList.add('scroll-reveal');
    title.classList.add('scroll-reveal');
  });

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('revealed');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal-init, .scroll-reveal').forEach((el) => revealObserver.observe(el));

  // ==========================================================
  // FINALE: PORTAL AND STARLIGHT PARTICLES
  // ==========================================================
  const atelierFinale = document.getElementById('atelierFinale');
  const finaleCanvas = document.getElementById('finaleCanvas');

  if (finaleCanvas && atelierFinale) {
    const ctx = finaleCanvas.getContext('2d');
    let width = 0;
    let height = 0;
    let frameId = null;

    // Draw each glowing dot once and reuse it; canvas shadows are slow on phones
    const makeGlow = (rgb) => {
      const dot = document.createElement('canvas');
      dot.width = dot.height = 32;
      const c = dot.getContext('2d');
      const g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
      g.addColorStop(0, 'rgba(' + rgb + ', 1)');
      g.addColorStop(0.2, 'rgba(' + rgb + ', 0.9)');
      g.addColorStop(0.35, 'rgba(59, 130, 246, 0.35)');
      g.addColorStop(1, 'rgba(59, 130, 246, 0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 32, 32);
      return dot;
    };
    const glows = [makeGlow('59, 130, 246'), makeGlow('255, 255, 255')];

    const count = window.innerWidth < 768 ? 28 : 50;
    const particles = Array.from({ length: count }, () => ({
      x: Math.random(), // position as a fraction of the section, so resizing is safe
      y: Math.random(),
      size: (Math.random() * 2 + 0.6) * 7,
      alpha: Math.random() * 0.7 + 0.2,
      speedY: Math.random() * 0.45 + 0.15,
      speedX: (Math.random() - 0.5) * 0.25,
      glow: glows[Math.random() > 0.4 ? 0 : 1]
    }));

    const drawParticles = () => {
      ctx.clearRect(0, 0, width, height);
      particles.forEach((p) => {
        ctx.globalAlpha = p.alpha;
        ctx.drawImage(p.glow, p.x * width - p.size / 2, p.y * height - p.size / 2, p.size, p.size);
      });
    };

    let last = 0;
    const animate = (now) => {
      // Same speed on 60Hz and 120Hz screens
      const step = last ? Math.min(3, (now - last) / 16.67) : 1;
      last = now;
      particles.forEach((p) => {
        p.y -= (p.speedY * step) / height;
        p.x += (p.speedX * step) / width;
        if (p.y < 0) p.y = 1;
        if (p.x < 0) p.x = 1;
        if (p.x > 1) p.x = 0;
      });
      drawParticles();
      frameId = requestAnimationFrame(animate);
    };

    new ResizeObserver(() => {
      width = finaleCanvas.width = atelierFinale.offsetWidth;
      height = finaleCanvas.height = atelierFinale.offsetHeight;
      drawParticles();
    }).observe(atelierFinale);

    new IntersectionObserver((entries) => {
      const onScreen = entries[entries.length - 1].isIntersecting;
      atelierFinale.classList.toggle('on-screen', onScreen);
      if (onScreen && frameId === null && !reduceMotion) {
        last = 0;
        frameId = requestAnimationFrame(animate);
      } else if (!onScreen && frameId !== null) {
        cancelAnimationFrame(frameId);
        frameId = null;
      }
    }, { threshold: 0.05 }).observe(atelierFinale);
  }

  // ==========================================================
  // BACK TO TOP
  // ==========================================================
  const backToTopBtn = document.getElementById('backToTopBtn');
  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  // ==========================================================
  // MOBILE MENU
  // ==========================================================
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileMenuOverlay = document.getElementById('mobileMenuOverlay');
  const mobileMenuClose = document.getElementById('mobileMenuClose');

  if (mobileMenuBtn && mobileMenuOverlay && mobileMenuClose) {
    // While the menu is open, nothing behind it can be focused or clicked
    const behindMenu = document.querySelectorAll('.lourve-header, .saved-menu, main, footer, .floating-actions-dock');
    const isOpen = () => mobileMenuOverlay.classList.contains('active');

    const setMenu = (open) => {
      const from = mobileMenuBtn.getBoundingClientRect();
      if (from.width) {
        mobileMenuOverlay.style.setProperty('--from-x', from.left + from.width / 2 + 'px');
        mobileMenuOverlay.style.setProperty('--from-y', from.top + from.height / 2 + 'px');
      }
      mobileMenuOverlay.classList.toggle('active', open);
      mobileMenuBtn.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
      behindMenu.forEach((el) => { el.inert = open; });
    };
    // Opening adds a step to the history, so the phone's Back button closes the menu instead of leaving the site
    const inMenu = () => Boolean(history.state && history.state.menu);
    const closeAndReturnFocus = () => {
      setMenu(false);
      mobileMenuBtn.focus({ preventScroll: true });
      if (inMenu()) history.back();
    };
    window.addEventListener('popstate', () => {
      if (isOpen() && !inMenu()) closeAndReturnFocus();
    });

    mobileMenuBtn.addEventListener('click', () => {
      setMenu(true);
      if (!inMenu()) history.pushState({ menu: true }, '');
      mobileMenuClose.focus({ preventScroll: true });
    });
    mobileMenuClose.addEventListener('click', closeAndReturnFocus);
    mobileMenuOverlay.addEventListener('click', (e) => {
      if (e.target === mobileMenuOverlay) return closeAndReturnFocus();
      const link = e.target.closest('.mobile-nav-link');
      if (!link) return;
      e.preventDefault();
      setMenu(false);
      location.replace(link.getAttribute('href')); // takes the place of the menu's own step
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen()) closeAndReturnFocus();
    });
    // Rotating or widening past the mobile layout must not leave the page locked
    window.matchMedia('(min-width: 1024px)').addEventListener('change', (e) => {
      if (e.matches && isOpen()) closeAndReturnFocus();
    });
  }

  // ==========================================================
  // HERO: A PICTURE AT ONCE, THE 3D MODEL (SKETCHFAB) WHEN IT IS READY
  // ==========================================================
  const heroStage = document.getElementById('heroMuseum');
  const apiFrame = document.getElementById('api-frame');
  const heroStill = document.getElementById('heroStill');

  if (heroStage && apiFrame && heroStill) {
    const showModel = () => {
      heroStill.classList.add('is-hidden');
      apiFrame.classList.add('is-visible');
    };

    const startModel = () => {
      const script = document.createElement('script');
      script.src = 'https://static.sketchfab.com/api/sketchfab-viewer-1.12.1.js';
      script.onload = () => {
        try {
          new Sketchfab('1.12.1', apiFrame).init('46f25917718e48338536689c48b160d5', {
            success: (api) => {
              api.start();
              api.addEventListener('viewerready', () => {
                showModel();
                matchTheme(api);
                if (hasMouse && !reduceMotion) followCursor(api);
              });
            },
            error: () => {}, // the picture stays
            max_texture_size: smallScreen ? 512 : 1024, // looks the same here, for a fifth of the download
            autostart: 1,
            transparent: 1,
            ui_hint: 0,
            ui_infos: 0,
            ui_watermark_link: 0,
            ui_watermark: 0,
            ui_theme: 'dark',
            ui_stop: 0,
            ui_controls: 0,
            ui_help: 0,
            orbit_constraint_pan: 1,
            scrollwheel: 0,
            orbit_constraint_zoom_in: 0.4,
            orbit_constraint_zoom_out: 0.4
          });
        } catch (err) {
          console.warn('Sketchfab could not start:', err);
        }
      };
      document.head.appendChild(script);
    };

    // The scene darkens its own edges, which only shows on the light page.
    // Switch that off there, and put it back for the dark design.
    const matchTheme = (api) => {
      api.getPostProcessing((settings) => {
        if (!settings) return;
        let plain = false;
        const apply = () => {
          const light = document.documentElement.dataset.theme === 'light';
          if (light === plain) return;
          plain = light;
          api.setPostProcessing({
            vignetteEnable: light ? false : settings.vignetteEnable,
            grainEnable: light ? false : settings.grainEnable
          });
        };
        apply();
        new MutationObserver(apply).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      });
    };

    // Turn the statue gently towards the cursor, easing instead of jumping
    const followCursor = (api) => {
      api.getCameraLookAt((err, camera) => {
        if (err) return;
        const target = camera.target;
        const [dx, dy, dz] = camera.position.map((v, i) => v - target[i]);
        const distance = Math.hypot(dx, dy, dz);
        const baseTheta = Math.atan2(dy, dx);
        const basePhi = Math.acos(dz / distance);

        let goalX = 0;
        let goalY = 0;
        let x = 0;
        let y = 0;
        let running = false;
        let heroVisible = true;

        const step = () => {
          x += (goalX - x) * 0.12;
          y += (goalY - y) * 0.12;
          const theta = baseTheta - x * 0.6;
          const phi = Math.max(0.1, Math.min(Math.PI - 0.1, basePhi - y * 0.3));
          api.setCameraLookAt([
            target[0] + distance * Math.sin(phi) * Math.cos(theta),
            target[1] + distance * Math.sin(phi) * Math.sin(theta),
            target[2] + distance * Math.cos(phi)
          ], target, 0);

          const settled = Math.abs(goalX - x) < 0.002 && Math.abs(goalY - y) < 0.002;
          running = heroVisible && !settled;
          if (running) requestAnimationFrame(step);
        };

        // No 3D work while the hero is scrolled out of view
        new IntersectionObserver((entries) => {
          heroVisible = entries[entries.length - 1].isIntersecting;
        }).observe(heroStage);

        document.addEventListener('mousemove', (e) => {
          if (!heroVisible) return;
          goalX = (e.clientX / window.innerWidth) * 2 - 1;
          goalY = (e.clientY / window.innerHeight) * 2 - 1;
          if (!running) {
            running = true;
            requestAnimationFrame(step);
          }
        }, { passive: true });
      });
    };

    // The model is several megabytes, so slow or limited connections and small devices keep the picture
    const smallScreen = window.matchMedia('(max-width: 1023px)').matches;
    const net = navigator.connection || {};
    const tooSlow = net.saveData || /2g|3g/.test(net.effectiveType || '') || net.downlink < 1.5 || navigator.deviceMemory < 3;
    if (!tooSlow) {
      const whenFree = window.requestIdleCallback || ((run) => setTimeout(run, 300));
      const begin = () => {
        // Someone who arrived on a design's own link sees that photo first, and the model waits
        const viewer = document.getElementById('lightbox');
        if (viewer && viewer.open) viewer.addEventListener('close', startModel, { once: true });
        else whenFree(startModel, { timeout: 2000 });
      };
      if (document.readyState === 'complete') begin();
      else window.addEventListener('load', begin, { once: true });
    }
  }

  // ==========================================================
  // MOUSE-ONLY EFFECTS: MAGNETIC BUTTONS AND VELOCITY TILT
  // ==========================================================
  if (hasMouse && !reduceMotion) {
    document.querySelectorAll('.float-btn').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const rect = btn.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        btn.style.transform = `translate(${x * 0.3}px, ${y * 0.3}px) scale(1.06)`;
      });
      btn.addEventListener('mouseleave', () => { btn.style.transform = ''; });
    });

    // Velocity tilt: cards lean with the speed of the mouse and spring back when it slows
    portfolioCards.forEach((card) => {
      const limit = (v) => Math.max(-14, Math.min(14, v));
      let frame = null;
      let last = null;
      let goalX = 0, goalY = 0; // where the mouse speed pushes the card, in degrees
      let x = 0, y = 0, speedX = 0, speedY = 0;

      const step = () => {
        speedX = (speedX + (goalX - x) * 0.14) * 0.78;
        speedY = (speedY + (goalY - y) * 0.14) * 0.78;
        x += speedX;
        y += speedY;
        goalX *= 0.86;
        goalY *= 0.86;
        const still = Math.abs(x) + Math.abs(y) + Math.abs(speedX) + Math.abs(speedY) + Math.abs(goalX) + Math.abs(goalY) < 0.05;
        if (still) {
          frame = null;
          card.style.transform = '';
          card.classList.remove('is-tilting');
          return;
        }
        card.style.transform = `perspective(900px) translateY(-4px) rotateX(${x.toFixed(2)}deg) rotateY(${y.toFixed(2)}deg)`;
        frame = requestAnimationFrame(step);
      };

      card.addEventListener('mousemove', (e) => {
        if (last) {
          const ms = Math.max(4, e.timeStamp - last.time);
          goalY = limit(goalY * 0.5 + ((e.clientX - last.x) / ms) * 7);
          goalX = limit(goalX * 0.5 - ((e.clientY - last.y) / ms) * 7);
        }
        last = { x: e.clientX, y: e.clientY, time: e.timeStamp };
        if (frame === null && Math.abs(goalX) + Math.abs(goalY) > 0.3) {
          card.classList.add('is-tilting');
          frame = requestAnimationFrame(step);
        }
      });
      card.addEventListener('mouseleave', () => { last = null; });
    });
  }

  // ==========================================================
  // VISIT COUNTING: once Google Analytics is switched on (index.html), taps on WhatsApp and
  // call buttons are counted too, with the design they were about
  // ==========================================================
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href*="wa.me/"], a[href^="tel:"]');
    if (!link || typeof window.gtag !== 'function') return;
    const card = link.closest('.portfolio-card');
    const viewer = link.closest('#lightbox');
    const area = link.closest('section[id], dialog[id], footer, .saved-menu, .floating-actions-dock');
    window.gtag('event', link.href.startsWith('tel:') ? 'call_tap' : 'whatsapp_tap', {
      design: card ? card.querySelector('h3').textContent.trim() : viewer ? viewer.querySelector('h2').textContent.trim() : '',
      place: !area ? '' : area.matches('.floating-actions-dock') ? 'floating buttons' : area.matches('footer') ? 'footer' : area.id
    });
  });
});
