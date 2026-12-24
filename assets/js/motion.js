// Animations built on anime.js: opening screen, section titles, the pen drawing of the statue,
// the layered view and gliding cards. None of it is needed to use the page: without this file,
// or when someone asks their device for less motion, everything simply shows. Runs last.
document.addEventListener('DOMContentLoaded', () => {
  const root = document.documentElement;
  const lib = window.anime;
  if (!lib || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    root.classList.remove('intro');
    return;
  }
  const { animate, createTimeline, createDrawable, createMotionPath, createLayout, onScroll, scrambleText, splitText, stagger } = lib;
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  // Asked for with the next frame: asking right now would make the browser lay out the whole page twice
  const fontsReady = new Promise((done) => requestAnimationFrame(() => {
    document.fonts.ready.then(done);
    setTimeout(done, 900);
  }));

  // ==========================================================
  // TITLES IN LETTERS
  // ==========================================================
  // Splits a title into letters that sit exactly where the browser had put them (spacing
  // between letter pairs included), so nothing shifts when the plain title comes back.
  const PAD = 0.22; // em around each gradient letter, so slanted ones aren't cut off

  const letterPlaces = (title) => {
    const places = [];
    const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (walker.nextNode()) {
      const node = walker.currentNode;
      for (let i = 0; i < node.length; i++) {
        if (!node.data[i].trim()) continue;
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        places.push(range.getBoundingClientRect().left);
      }
    }
    return places;
  };

  const intoLetters = (title) => {
    const places = letterPlaces(title);
    const gradients = $$('.text-accent-gradient', title).map((span) => {
      const lines = [...span.getClientRects()];
      return { lines, image: getComputedStyle(span).backgroundImage, total: lines.reduce((sum, line) => sum + line.width, 0) };
    });
    const split = splitText(title, { words: true, chars: true });
    title.classList.add('in-letters');

    const gradientOf = new Map();
    const gradientSpans = $$('.text-accent-gradient', title).filter((span) => $('[data-char]', span)); // not the copy for screen readers
    gradientSpans.forEach((span, i) => {
      span.style.backgroundImage = 'none';
      $$('[data-char]', span).forEach((letter) => gradientOf.set(letter, gradients[i]));
    });
    split.chars.forEach((letter, i) => {
      const shift = places[i] - letter.getBoundingClientRect().left;
      if (Math.abs(shift) > 0.04 && Math.abs(shift) < 30) letter.style.marginLeft = shift + 'px';
    });
    // Each letter carries its own slice of the title's gradient
    gradientOf.forEach((gradient, letter) => {
      const box = letter.getBoundingClientRect();
      const pad = parseFloat(getComputedStyle(letter).fontSize) * PAD;
      let before = 0;
      const line = gradient.lines.find((l) => {
        if (box.top + box.height / 2 >= l.top && box.top + box.height / 2 <= l.bottom) return true;
        before += l.width;
        return false;
      });
      if (!line) return;
      Object.assign(letter.style, {
        padding: `0 ${pad}px`,
        marginLeft: (parseFloat(letter.style.marginLeft) || 0) - pad + 'px',
        marginRight: -pad + 'px',
        backgroundImage: gradient.image,
        backgroundRepeat: 'no-repeat',
        backgroundSize: `${gradient.total}px ${line.height}px`,
        backgroundPosition: `${line.left - box.left + pad - before}px ${line.top - box.top}px`,
        webkitBackgroundClip: 'text',
        backgroundClip: 'text'
      });
    });
    return {
      letters: split.chars,
      done: () => { split.revert(); title.classList.remove('in-letters'); }
    };
  };

  const riseTitle = (title) => {
    title.style.opacity = '';
    const { letters, done } = intoLetters(title);
    animate(letters, {
      y: { from: '0.75em' },
      rotate: { from: 7 },
      opacity: { from: 0, duration: 450, ease: 'linear' },
      duration: 950,
      delay: stagger(Math.min(26, 620 / letters.length)),
      ease: 'out(4)',
      onComplete: done
    });
  };

  const titles = $$('main section:not(#heroMuseum) h2');
  const titleObserver = new IntersectionObserver((entries) => {
    entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      titleObserver.unobserve(target);
      fontsReady.then(() => riseTitle(target));
    });
  }, { threshold: 0.3, rootMargin: '0px 0px -40px 0px' });
  titles.forEach((title) => {
    title.classList.remove('scroll-reveal', 'reveal-init', 'reveal-delay-1'); // this replaces the plain fade
    title.style.opacity = 0;
    titleObserver.observe(title);
  });

  // ==========================================================
  // OPENING SCREEN: THE RING DRAWS ITSELF, THE NAMES RISE IN
  // ==========================================================
  const hero = $('#heroMuseum');
  const ring = $('#haloRing');

  const drawRing = () => {
    const look = getComputedStyle(ring);
    const line = parseFloat(look.borderTopWidth);
    const size = ring.offsetWidth;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'ring-draw');
    svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
    svg.setAttribute('aria-hidden', 'true');
    Object.assign(svg.style, { left: -line + 'px', top: -line + 'px', width: size + 'px', height: size + 'px' });
    svg.innerHTML = `<circle cx="${size / 2}" cy="${size / 2}" r="${(size - line) / 2}" stroke="${look.borderTopColor}" stroke-width="${line}"/>`;
    ring.classList.add('is-drawing');
    ring.append(svg);
    return svg;
  };

  const openHero = () => {
    const svg = drawRing();
    const names = $$('.museum-headline', hero).map(intoLetters);
    const eyebrow = $('.hero-eyebrow', hero);
    eyebrow.style.minHeight = eyebrow.offsetHeight + 'px';
    const rise = (letters) => [letters, {
      y: { from: '0.85em' },
      rotate: { from: 8 },
      opacity: { from: 0, duration: 450, ease: 'linear' },
      duration: 1100,
      delay: stagger(38),
      ease: 'out(4)'
    }];
    const opening = createTimeline({
      onComplete: () => { names.forEach((name) => name.done()); eyebrow.style.minHeight = ''; }
    });
    opening
      .add($$('.grid-col-line', hero), { scaleY: { from: 0 }, duration: 1100, delay: stagger(70, { from: 'center' }), ease: 'out(4)' }, 0)
      // Both halves start at the top and meet at the bottom
      .add(createDrawable($('circle', svg), 0.5, 0.5), { draw: ['0.5 0.5', '0 1'], duration: 1250, ease: 'inOut(3)' }, 0)
      .call(() => {
        ring.classList.remove('is-drawing'); // the real ring lights up underneath
        animate(svg, { opacity: 0, duration: 700, delay: 200, ease: 'linear', onComplete: () => svg.remove() });
      }, 1150)
      .add(...rise(names[0].letters), 300)
      .add(...rise(names[1].letters), 420)
      .add(eyebrow, { innerHTML: scrambleText({ chars: 'uppercase', from: 'left' }), opacity: { from: 0, duration: 200 }, duration: 900, ease: 'linear' }, 250)
      .add($('.hero-cta', hero), { opacity: [0, 1], duration: 600, ease: 'linear' }, 900); // still hidden by "intro" now, so the end is spelled out
    root.classList.remove('intro');
  };
  if (root.classList.contains('intro')) fontsReady.then(openHero).finally(() => root.classList.remove('intro'));

  // Scrolling away, the two names drift apart around the statue
  if (window.matchMedia('(min-width: 1024px)').matches) {
    [['.hero-title-left', -90], ['.hero-title-right', 90]].forEach(([name, x]) => {
      animate(name + ' > *', { x: [0, x], opacity: [1, 0], ease: 'in(1.5)', autoplay: onScroll({ target: hero, enter: 'top top', leave: 'top 85%', sync: 0.7 }) });
    });
  }

  // ==========================================================
  // SKETCH TO STATUE: A PEN DRAWS THE PIECE AS THE PAGE SCROLLS
  // ==========================================================
  const making = $('#making');
  const sketch = $('.making-sketch', making);

  const drawStatue = (markup) => {
    sketch.innerHTML = markup;
    sketch.classList.add('has-pen');
    const outlines = $$('.pen-edge path', sketch);
    const tip = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    tip.setAttribute('class', 'pen-tip');
    tip.setAttribute('r', '6');
    $('svg', sketch).append(tip);
    const outline = { duration: 620, ease: 'inOut(1.4)' };
    const { translateX, translateY } = createMotionPath(outlines[0]);

    createTimeline({
      defaults: { ease: 'linear' },
      // From the moment it comes into view until just after it has settled in place
      autoplay: onScroll({ target: making, enter: '65% top', leave: 'top 14%', sync: 0.6 })
    })
      .add(tip, { opacity: [0, 1], duration: 20 }, 0)
      .add(createDrawable(outlines[0]), { draw: '0 1', ...outline }, 0)
      .add(tip, { translateX, translateY, ...outline }, 0)
      .add(tip, { opacity: 0, duration: 40 }, 590)
      .add(createDrawable(outlines.slice(1)), { draw: '0 1', duration: 200 }, 350)
      .add(createDrawable($$('.pen-detail path', sketch)), { draw: '0 1', duration: 130, delay: stagger([0, 720]) }, 150);
  };

  new IntersectionObserver((entries, observer) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    fetch('assets/images/making-lines.svg')
      .then((response) => (response.ok ? response.text() : Promise.reject()))
      .then(drawStatue)
      .catch(() => making.classList.add('has-sketch')); // the plain drawing in showcase.css instead
  }, { rootMargin: '1200px 0px' }).observe(making);

  // The measurements count up, and rings of light spread out when the piece is finished
  const rings = [0, 1, 2].map(() => {
    const el = document.createElement('div');
    el.className = 'finish-ring';
    el.setAttribute('aria-hidden', 'true');
    $('.making-halo', making).after(el);
    return el;
  });
  const sizes = $$('.making-size span', making).map((label) => ({ label, feet: parseInt(label.textContent, 10) }));
  let step = making.dataset.step;
  let done = making.classList.contains('is-done');
  new MutationObserver(() => {
    if (!making.classList.contains('is-live')) return;
    if (making.dataset.step !== step) {
      step = making.dataset.step;
      if (step === '2') {
        sizes.forEach(({ label, feet }) => {
          const count = { feet: 0 };
          animate(count, { feet, duration: 900, ease: 'out(3)', onUpdate: () => { label.textContent = Math.round(count.feet) + ' ft'; } });
        });
      }
    }
    if (making.classList.contains('is-done') !== done) {
      done = !done;
      if (done) {
        animate(rings, {
          translateX: ['-50%', '-50%'], translateY: ['-50%', '-50%'],
          scale: [0.95, 1.75], opacity: [0.75, 0],
          duration: 1900, delay: stagger(260), ease: 'out(3)'
        });
      }
    }
  }).observe(making, { attributes: true, attributeFilter: ['class', 'data-step'] });

  // ==========================================================
  // WHAT A PIECE IS MADE OF: THE LAYERS OPEN UP ON SCROLL
  // ==========================================================
  const layers = $('#layers');
  const art = $('.layers-art', layers);
  const sheets = $$('.layer', art).sort((a, b) => a.dataset.layer - b.dataset.layer); // top one first
  const heightOf = (sheet) => sheet.transform.baseVal.consolidate().matrix.f;
  const middle = sheets.reduce((sum, sheet) => sum + heightOf(sheet), 0) / sheets.length;
  const fibre = $$('.fibre-sheet > g', art); // bottom one first

  createTimeline({
    defaults: { ease: 'inOut(2)', duration: 1000 },
    autoplay: onScroll({ target: art, enter: '88% top', leave: '58% center', sync: 0.55 })
  })
    .add(sheets.map((sheet) => $('.layer-move', sheet)), {
      translateY: (el, i) => [middle + (i - 1.5) * 21 - heightOf(sheets[i]), 0]
    }, 0)
    .add(fibre, { translateY: (el, i) => [(i - 1) * -14, 0] }, 0)
    .add(sheets.map((sheet) => $('.layer-mark', sheet)), { opacity: [0, 1], duration: 260, delay: stagger(60) }, 620)
    .add($('.layers-guides', art), { opacity: [0, 1], duration: 300, ease: 'linear' }, 700);

  // The three icons below are drawn line by line. <use> can't be animated, so its shape is copied in.
  const iconObserver = new IntersectionObserver((entries) => {
    entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      iconObserver.unobserve(target);
      const source = $($('use', target).getAttribute('href'));
      if (!source.getAttribute('viewBox')) return;
      target.setAttribute('viewBox', source.getAttribute('viewBox'));
      target.innerHTML = source.innerHTML;
      animate(createDrawable([...target.children]), { draw: '0 1', duration: 1100, delay: stagger(220, { start: 250 }), ease: 'inOut(2.5)' });
    });
  }, { threshold: 1 });
  $$('#material .glass-panel svg.icon').forEach((icon) => iconObserver.observe(icon));

  // ==========================================================
  // COLLECTION: CARDS GLIDE TO THEIR NEW PLACES (called from luxury.js)
  // ==========================================================
  const grid = $('.portfolio-card').parentElement;
  let cards = null; // measured at the first filter or search, not while the page loads
  let gliding = null;
  window.glideCards = (change) => {
    cards = cards || createLayout(grid, {
      children: '.portfolio-card',
      duration: 650,
      ease: 'out(4)',
      enterFrom: { opacity: 0, transform: 'translateY(30px) scale(.94)' },
      leaveTo: { opacity: 0, transform: 'scale(.94)', duration: 260 }
    });
    if (gliding) gliding.complete(); // a quick second click starts from settled cards
    const all = $$('.portfolio-card', grid);
    all.forEach((card) => card.classList.add('revealed')); // no waiting for the first fade
    grid.classList.add('is-gliding');
    gliding = cards.update(change, {
      delay: stagger(28),
      onComplete: () => {
        gliding = null;
        grid.classList.remove('is-gliding');
        all.forEach((card) => { card.style.transform = ''; });
      }
    });
  };
});
