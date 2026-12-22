// biome-ignore-all lint/suspicious/useIterableCallbackReturn: These concise callbacks intentionally perform DOM and render-builder side effects.
import { resolveScripture } from '../data/biblekit.js';
import data from '../data/content.json';
import { mountMountainWorld } from '../scenes/mountain-world.js';
import { mountWorld } from '../scenes/world.js';

export function mountDaniel(main, onError = () => {}) {
  let world = null;
  function clearWorld() {
    world?.dispose();
    world = null;
  }
  const { studies, prophecy, closing } = data;
  const scriptureDialog = document.querySelector('#scripture-dialog');
  const e = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        })[c],
    );
  const bookNames = [
    'Genesis',
    'Exodus',
    'Leviticus',
    'Numbers',
    'Deuteronomy',
    'Joshua',
    'Judges',
    'Ruth',
    '1 Samuel',
    '2 Samuel',
    '1 Kings',
    '2 Kings',
    '1 Chronicles',
    '2 Chronicles',
    'Ezra',
    'Nehemiah',
    'Esther',
    'Job',
    'Psalms',
    'Psalm',
    'Proverbs',
    'Ecclesiastes',
    'Song of Solomon',
    'Isaiah',
    'Jeremiah',
    'Lamentations',
    'Ezekiel',
    'Daniel',
    'Hosea',
    'Joel',
    'Amos',
    'Obadiah',
    'Jonah',
    'Micah',
    'Nahum',
    'Habakkuk',
    'Zephaniah',
    'Haggai',
    'Zechariah',
    'Malachi',
    'Matthew',
    'Mark',
    'Luke',
    'John',
    'Acts',
    'Romans',
    '1 Corinthians',
    '2 Corinthians',
    'Galatians',
    'Ephesians',
    'Philippians',
    'Colossians',
    '1 Thessalonians',
    '2 Thessalonians',
    '1 Timothy',
    '2 Timothy',
    'Titus',
    'Philemon',
    'Hebrews',
    'James',
    '1 Peter',
    '2 Peter',
    '1 John',
    '2 John',
    '3 John',
    'Jude',
    'Revelation',
  ];
  const aliases = {
    '1 Thess.': '1 Thessalonians',
    '2 Thess.': '2 Thessalonians',
    'Zech.': 'Zechariah',
    'Rev.': 'Revelation',
  };
  const bookP = [...bookNames, ...Object.keys(aliases)]
    .sort((a, b) => b.length - a.length)
    .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');
  const refP = '\\d{1,3}(?::\\d{1,3})?(?:[–—-]\\d{1,3}(?::\\d{1,3})?)?';
  const tailP = '(?:,\\s*' + refP + '(?![\\w]|\\s+[A-Z])|\\s+and\\s+' + refP + '(?![\\w]|\\s+[A-Z]))*';
  const explicitRefP = '\\d{1,3}:\\d{1,3}(?:[–—-]\\d{1,3}(?::\\d{1,3})?)?';
  const rx = new RegExp(
    '(?<![\\w])(?:(?<book>' +
      bookP +
      ')\\s+(?<full>' +
      refP +
      tailP +
      ')|(?<short>' +
      explicitRefP +
      tailP +
      ')|(?<verse>vv?\\.\\s*\\d{1,3}(?:[–—-]\\d{1,3})?))(?![\\w])',
    'g',
  );
  function resolveGroup(book, group, defaultChapter = 1) {
    let chap = defaultChapter;
    return group
      .split(/,\s*|\s+and\s+/)
      .map((p, i) => {
        const m = p.match(/^(\d+):(\d+)/);
        if (m) {
          chap = Number(m[1]);
          return book + ' ' + p;
        }
        if (i === 0 && /^\d+(?:[–—-]\d+)?$/.test(p)) {
          chap = Number(p.match(/^\d+/)[0]);
          return book + ' ' + p;
        }
        return book + ' ' + chap + ':' + p;
      })
      .join('; ');
  }
  function linkify(str, defaultChapter = 1, defaultBook = 'Daniel') {
    let out = '',
      cursor = 0,
      book = defaultBook,
      chapter = defaultChapter;
    for (const m of str.matchAll(rx)) {
      const g = m.groups,
        raw = m[0];
      if (g.book) {
        book = aliases[g.book] || g.book;
        chapter = Number(g.full.match(/^\d+/)[0]);
      } else if (g.short) {
        // Explicit chapter-and-verse after a named reference in the same clause inherits that book.
        const intervening = str.slice(cursor, m.index);
        if (intervening && !/^\s*[,;]?\s*(?:and\s+|with\s+)?$/i.test(intervening)) book = defaultBook;
        chapter = Number(g.short.match(/^\d+/)[0]);
      }
      const ref = g.verse
        ? defaultBook + ' ' + defaultChapter + ':' + g.verse.replace(/^vv?\.\s*/, '')
        : resolveGroup(book, g.full || g.short, chapter);
      out +=
        e(str.slice(cursor, m.index)) +
        '<button type="button" class="ref" data-ref="' +
        e(ref) +
        '" title="Read ' +
        e(ref) +
        ' (KJV)">' +
        e(raw) +
        '</button>';
      cursor = m.index + raw.length;
    }
    return out + e(str.slice(cursor));
  }
  const storage = {
    get(key, fallback) {
      try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {}
    },
  };
  // Retire completion data previously stored by older releases.
  try {
    localStorage.removeItem('daniel-completed');
  } catch {}
  let lastStudy = Number(storage.get('daniel-last', 0));
  if (!Number.isInteger(lastStudy) || lastStudy < 1 || lastStudy > studies.length) lastStudy = null;
  let fontSize = Number(storage.get('daniel-size', 0));
  if (!Number.isFinite(fontSize) || fontSize < 16 || fontSize > 28) fontSize = null;
  let routeId = null;
  const dateLabel = (s) =>
    new Date(s.date + 'T12:00:00').toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  const videoUrl = (s) =>
    s.platform === 'youtube'
      ? 'https://www.youtube.com/watch?v=' + s.videoId
      : 'https://www.sermonaudio.com/sermons/' + s.videoId;
  function sceneImage(n) {
    return (
      '/daniel/assets/scene-' + n + (n === 6 ? '-audience' : n === 7 ? '-dream' : n === 8 ? '-kingdom' : '') + '.jpg'
    );
  }
  function label(n) {
    return String(n).padStart(2, '0');
  }
  function setTitle(t) {
    document.title = t + ' | Daniel – Living Today in Light of Tomorrow';
  }
  // Eight scenes, one journey. Navigation leaves the study wording untouched.
  let sceneIndex = lastStudy ? Math.max(0, lastStudy - 1) : 0;
  const sceneCaptions = [
    'Babylon carried away the vessels. Babylon never carried away the authority of God.',
    'The king decided what went on the table. Daniel decided what went into his mouth.',
    'Courtesy can take thought and preparation as well as a gentle tone.',
    'The king supplied the teachers. God supplied the capacity to learn.',
    'Wisdom belongs to Him, and He has the might to carry out what He knows to be right.',
    'Arioch found a man. Daniel pointed him to God.',
    'Gold at the head. Clay mixed with iron at the feet.',
    'The image stood for a time. The kingdom of our Lord will stand for ever.',
  ];
  function sceneMarkup(index) {
    const s = studies[index];
    return (
      '<div class="journey-art" style="--scene-image:url(' +
      sceneImage(s.id) +
      ')"></div><div class="journey-vignette"></div><div class="journey-inner container"><div class="journey-copy"><button class="ref scene-ref" data-ref="' +
      e(resolveGroup('Daniel', s.reference.replace('Daniel ', ''))) +
      '" type="button">' +
      e(s.reference) +
      '</button><h1 id="scene-title">' +
      e(s.title) +
      '</h1><p class="scene-quote">' +
      e(sceneCaptions[index]) +
      '</p><p class="journey-date">' +
      e(dateLabel(s)) +
      ' · Pastor Philip Boles</p><div class="actions"><a class="button scene-button" href="#study-' +
      s.id +
      '">Open study <span aria-hidden="true">→</span></a></div></div></div>'
    );
  }
  function updateJourney(index, record = true) {
    index = Math.max(0, Math.min(studies.length - 1, index));
    const stage = document.querySelector('.journey-stage');
    if (!stage) return;
    if (record) history.replaceState(null, '', '#studies/' + (index + 1));
    const old = stage.querySelector('.journey-scene.active');
    if (old && Number(old.dataset.study) === index + 1) return;
    sceneIndex = index;
    stage.querySelectorAll('.journey-scene.leaving').forEach((node) => node.remove());
    if (old) {
      old.classList.remove('active');
      old.classList.add('leaving');
      old.inert = true;
      old.setAttribute('aria-hidden', 'true');
      old.querySelector('#scene-title')?.removeAttribute('id');
      setTimeout(() => old.remove(), 600);
    }
    const scene = document.createElement('div');
    scene.className = 'journey-scene active';
    scene.dataset.study = String(sceneIndex + 1);
    scene.innerHTML = sceneMarkup(sceneIndex);
    stage.append(scene);
    if (sceneIndex === 7) {
      clearWorld();
      // Study 8 is a quiet landscape, with its own renderer.
      stage.classList.remove('world-illustrated');
      world = mountMountainWorld(stage);
    } else {
      if (world?.kind === 'mountain-world') clearWorld();
      if (world) world.change(sceneIndex);
      else world = mountWorld(stage, sceneIndex, 'journey');
    }
    document.querySelectorAll('[data-scene]').forEach((b) => {
      const yes = Number(b.dataset.scene) === sceneIndex;
      b.classList.toggle('selected', yes);
      b.setAttribute('aria-pressed', String(yes));
    });
    document.querySelector('#scene-prev').disabled = sceneIndex === 0;
    document.querySelector('#scene-next').disabled = sceneIndex === 7;
    document.querySelector('#scene-counter').textContent = label(sceneIndex + 1) + ' / 08';
  }
  function journey(scroll = true) {
    routeId = null;
    setTitle('Studies 1–8');
    main.innerHTML =
      '<section class="journey" id="studies" aria-label="Explore studies"><div class="journey-stage" tabindex="0" aria-label="Study journey. Use left and right keys to browse."></div><div class="journey-console"><div class="container console-inner"><div class="journey-top"><div class="journey-top-title"><span>STUDIES 1–8</span><span id="scene-counter" aria-live="polite"></span></div><div class="journey-controls"><button type="button" id="scene-prev" aria-label="Previous study">‹</button><button type="button" id="scene-next" aria-label="Next study">›</button></div></div><div class="journey-rail"><div class="rail-chapters"><span>Daniel 1</span><span>Daniel 2</span></div><div class="rail-track"><div class="rail-line"></div>' +
      studies
        .map(
          (x, i) =>
            '<button class="rail-step" type="button" data-scene="' +
            i +
            '" aria-label="Study ' +
            label(x.id) +
            ': ' +
            e(x.title) +
            '" aria-pressed="false"><span class="rail-dot" style="--thumb:url(' +
            sceneImage(x.id) +
            ')"><span>' +
            label(x.id) +
            '</span></span><span class="rail-title">' +
            e(x.title) +
            '</span></button>',
        )
        .join('') +
      '</div></div></div></div></section><section class="quote-band"><div class="container"><blockquote>' +
      e(closing) +
      '</blockquote><button class="ref" data-ref="Daniel 2:44">Daniel 2:44</button></div></section>';
    updateJourney(sceneIndex, false);
    main.querySelectorAll('[data-scene]').forEach((b) =>
      b.addEventListener('click', () => {
        updateJourney(Number(b.dataset.scene));
        if (window.scrollY > 70) window.scrollTo({ top: 0, behavior: 'instant' });
      }),
    );
    document.querySelector('#scene-prev').onclick = () => {
      updateJourney(sceneIndex - 1);
      if (window.scrollY > 70) window.scrollTo({ top: 0, behavior: 'instant' });
    };
    document.querySelector('#scene-next').onclick = () => {
      updateJourney(sceneIndex + 1);
      if (window.scrollY > 70) window.scrollTo({ top: 0, behavior: 'instant' });
    };
    const stage = document.querySelector('.journey-stage');
    stage.addEventListener('keydown', (ev) => {
      if (ev.target === stage && (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight')) {
        ev.preventDefault();
        updateJourney(sceneIndex + (ev.key === 'ArrowRight' ? 1 : -1));
      }
    });
    if (matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)').matches) {
      stage.addEventListener('pointermove', (ev) => {
        const b = stage.getBoundingClientRect();
        stage.style.setProperty('--pan-x', ((ev.clientX - b.left) / b.width - 0.5) * -16 + 'px');
        stage.style.setProperty('--pan-y', ((ev.clientY - b.top) / b.height - 0.5) * -10 + 'px');
      });
      stage.addEventListener('pointerleave', () => {
        stage.style.setProperty('--pan-x', '0px');
        stage.style.setProperty('--pan-y', '0px');
      });
    }
    let touchX = null;
    stage.addEventListener(
      'touchstart',
      (ev) => {
        touchX = ev.changedTouches[0].clientX;
      },
      { passive: true },
    );
    stage.addEventListener(
      'touchend',
      (ev) => {
        if (stage.classList.contains('world-ready')) {
          touchX = null;
          return;
        }
        const diff = ev.changedTouches[0].clientX - touchX;
        if (Math.abs(diff) > 70) updateJourney(sceneIndex + (diff < 0 ? 1 : -1));
        touchX = null;
      },
      { passive: true },
    );
    if (scroll) window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function overview() {
    routeId = null;
    setTitle('Living Today in Light of Tomorrow');
    main.innerHTML =
      '<section class="portal"><div class="portal-image"></div><div class="portal-overlay"></div><div class="portal-content container"><div class="portal-inner"><p class="eyebrow">MIDWEEK BIBLE STUDIES</p><h1>DANIEL</h1><span class="portal-rule"></span><p class="subtitle">Living Today in Light of Tomorrow</p><p class="author">Pastor Philip Boles</p><div class="portal-actions"><button class="button enter-button" type="button" id="enter-journey"><span class="enter-ring"><span></span></span><span>Enter the studies</span></button><a class="portal-continue" href="#study-' +
      (lastStudy || 1) +
      '">' +
      (lastStudy ? 'Continue study ' + label(lastStudy) : 'Begin study 01') +
      '</a></div></div></div><div class="portal-foot"><span>Saintfield Baptist Church</span><span>Daniel chapters 1 &amp; 2</span></div></section><section class="cover-strip" aria-label="Explore all eight studies"><div class="container"><div class="cover-strip-heading"><span>Daniel chapters 1 &amp; 2</span><span>Studies 1–8</span></div><div class="cover-filmstrip">' +
      studies
        .map(
          (x) =>
            '<button type="button" class="cover-frame" data-enter-scene="' +
            (x.id - 1) +
            '" style="--thumb:url(' +
            sceneImage(x.id) +
            ')" aria-label="Explore Study ' +
            label(x.id) +
            ': ' +
            e(x.title) +
            '"><span class="cover-num">' +
            label(x.id) +
            '</span><span class="cover-title">' +
            e(x.title) +
            '</span></button>',
        )
        .join('') +
      '</div></div></section><section class="quote-band"><div class="container"><blockquote>' +
      e(closing) +
      '</blockquote><div class="small-label"><button class="ref" data-ref="Daniel 2:44" type="button">Daniel 2:44</button></div></div></section>';
    world = mountWorld(document.querySelector('.portal'), 0, 'portal');
    document.querySelectorAll('[data-enter-scene]').forEach((b) =>
      b.addEventListener('click', () => {
        sceneIndex = Number(b.dataset.enterScene);
        location.hash = 'studies/' + (sceneIndex + 1);
      }),
    );
    document.querySelector('#enter-journey').onclick = () => {
      const portal = document.querySelector('.portal');
      if (!portal || portal.classList.contains('entering')) return;
      portal.classList.add('entering');
      sceneIndex = 0;
      world?.enter();
      const button = document.querySelector('#enter-journey');
      button.disabled = true;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        location.hash = 'studies/1';
        return;
      }
      setTimeout(
        () => {
          if (portal.isConnected) location.hash = 'studies/1';
        },
        world ? 1420 : 680,
      );
    };
  }
  function makeBlocks(blocks, chap = 1, prefix = 'note', offset = 0) {
    return blocks
      .map((b, i) => {
        const tag = b.kind === 'h2' ? 'h2' : b.kind === 'h3' ? 'h3' : b.kind === 'quote' ? 'blockquote' : 'p';
        // Keep all notes verbatim. Only their semantic element and interactive reference markup differ.
        return (
          '<' +
          tag +
          ' id="' +
          prefix +
          '-' +
          (i + offset) +
          '" class="' +
          (b.kind === 'callout' ? 'callout' : '') +
          '" data-source-page="' +
          b.page +
          '">' +
          linkify(b.text, chap) +
          '</' +
          tag +
          '>'
        );
      })
      .join('');
  }
  function study(id, anchor) {
    const s = studies[id - 1];
    if (!s) {
      overview();
      return;
    }
    routeId = id;
    sceneIndex = id - 1;
    lastStudy = id;
    storage.set('daniel-last', id);
    setTitle(s.title);
    const chap = id <= 4 ? 1 : 2;
    const blocks =
      id === 8 ? [...s.blocks, { kind: 'h2', text: prophecy.title, page: 37 }, ...prophecy.blocks] : s.blocks;
    const featured = id === 7;
    const prev = id > 1 ? studies[id - 2] : null,
      next = id < 8 ? studies[id] : null;
    const select =
      '<div class="mobile-select"><label for="study-select">Choose a study</label><select id="study-select">' +
      studies
        .map(
          (x) =>
            '<option value="' +
            x.id +
            '" ' +
            (x.id === id ? 'selected' : '') +
            '>' +
            label(x.id) +
            ' · ' +
            e(x.title) +
            '</option>',
        )
        .join('') +
      '</select></div>';
    const side =
      '<aside class="side"><nav class="toc" aria-labelledby="lesson-toc-title"><h2 id="lesson-toc-title">In this study</h2>' +
      (featured ? '<a href="#study-' + id + '/showcase" data-jump="lesson-showcase">Explore the image</a>' : '') +
      '<a href="#study-' +
      id +
      '/recording" data-jump="lesson-recording">Meeting recording</a>' +
      blocks
        .map((b, i) =>
          b.kind === 'h2'
            ? '<a href="#study-' + id + '/note-' + i + '" data-jump="note-' + i + '">' + e(b.text) + '</a>'
            : '',
        )
        .join('') +
      '</nav></aside>';
    const intro =
      '<a class="breadcrumb" href="#studies">All studies</a><div class="small-label">Study ' +
      label(id) +
      '</div><h1>' +
      e(s.title) +
      '</h1><div class="study-meta">' +
      linkify(s.reference, chap) +
      '<span>·</span><span>' +
      e(dateLabel(s)) +
      '</span><span>·</span><span>Pastor Philip Boles</span></div>';
    const jumps =
      '<nav class="lesson-jumps" aria-label="Jump to lesson content"><a href="#study-' +
      id +
      '/recording">Meeting recording <span aria-hidden="true">↓</span></a><a href="#study-' +
      id +
      '/notes">Study notes <span aria-hidden="true">↓</span></a></nav>';
    const hero =
      id === 7
        ? '<section class="featured-study featured-statue" id="lesson-showcase"><div class="container showcase-grid"><div class="showcase-intro">' +
          intro +
          jumps +
          '</div>' +
          imageExplorerMarkup(blocks) +
          '</div></section>'
        : '<section class="study-banner" style="--study-scene:url(' +
          sceneImage(s.id) +
          ')"><div class="container">' +
          intro +
          '</div></section>';
    main.innerHTML =
      hero +
      '<div class="container study-layout">' +
      side +
      '<article class="content-col">' +
      select +
      '<div class="video-bar" id="lesson-recording"><h2>Meeting recording</h2><a href="' +
      e(videoUrl(s)) +
      '" target="_blank" rel="noopener">Open on ' +
      (s.platform === 'youtube' ? 'YouTube' : 'SermonAudio') +
      '</a></div><div class="video-frame" style="--video-scene:url(' +
      sceneImage(s.id) +
      ')"><button class="video-cover" type="button" aria-label="Play recording: ' +
      e(s.title) +
      '"><span class="vid-play"><span class="play-icon"></span></span><span class="video-text">Watch meeting</span></button></div>' +
      (s.platform === 'youtube' ? '<p class="video-note">Full midweek meeting · 16 December 2026</p>' : '') +
      '<div class="study-controls" id="lesson-notes"><h2>Study notes</h2><div class="reading-tools">' +
      (featured ? '<a class="showcase-return" href="#study-' + id + '/showcase">Explore the image ↑</a>' : '') +
      '<div class="textsize" aria-label="Reading text size"><button type="button" data-font="-1" aria-label="Decrease reading text size">A−</button><button type="button" data-font="1" aria-label="Increase reading text size">A+</button></div></div></div>' +
      '<div class="section-select"><label for="section-jump">Jump to heading</label><select id="section-jump"><option value="">Choose a heading</option>' +
      blocks
        .map((b, i) => (b.kind === 'h2' ? '<option value="note-' + i + '">' + e(b.text) + '</option>' : ''))
        .join('') +
      '</select></div><div class="notes" id="notes"' +
      (fontSize ? ' style="--note-size:' + fontSize + 'px"' : '') +
      '>' +
      makeBlocks(blocks, chap) +
      '</div>' +
      '<div class="study-end"><div class="next-prev">' +
      (prev
        ? '<a href="#study-' + prev.id + '"><span>Previous study</span><strong>' + e(prev.title) + '</strong></a>'
        : '<a href="#studies"><span>Studies 1–8</span><strong>All studies</strong></a>') +
      (next
        ? '<a href="#study-' + next.id + '"><span>Next study</span><strong>' + e(next.title) + '</strong></a>'
        : '<a href="#studies"><span>Studies 1–8</span><strong>All studies</strong></a>') +
      '</div></div></article></div>';
    const notes = document.querySelector('#notes');
    let imageReader = null;
    if (id === 7) {
      const material = anchor?.startsWith('note-') ? materialForNote(Number(anchor.slice(5))) : -1;
      const saved = Number(storage.get('daniel-material-7', 0));
      imageReader = mountImageExplorer(
        main.querySelector('.featured-statue'),
        blocks,
        material >= 0 ? material : Number.isInteger(saved) && saved >= 0 && saved < 5 ? saved : 0,
      );
    }
    if (id === 8) {
      const prophecyHeading = notes.querySelector('#note-' + s.blocks.length);
      prophecyHeading.insertAdjacentHTML('afterend', timelineMarkup());
      mountTimeline(notes.querySelector('.prophecy-journey'));
    }
    const sidebar = main.querySelector('.side');
    const headingSelect = main.querySelector('#section-jump');
    const tocItems = Array.from(sidebar.querySelectorAll('[data-jump]'), (link) => ({
      link,
      target: document.getElementById(link.dataset.jump),
    })).filter((item) => item.target);
    // Starting the notes is already inside the first section, even before its heading passes the reading line.
    const firstNoteItem = tocItems.find((item) => item.link.dataset.jump.startsWith('note-'));
    if (firstNoteItem) firstNoteItem.target = document.getElementById('lesson-notes');
    let activeItem = null;
    function syncLocation() {
      // The reading line sits near the top of the viewport, matching anchor jumps.
      const readingLine = 48;
      let current = tocItems[0];
      for (const item of tocItems) {
        if (item.target.getBoundingClientRect().top > readingLine) break;
        current = item;
      }
      if (!current || current === activeItem) return;
      activeItem = current;
      for (const item of tocItems) {
        const active = item === current;
        item.link.classList.toggle('section-active', active);
        if (active) item.link.setAttribute('aria-current', 'location');
        else item.link.removeAttribute('aria-current');
      }
      const selected = current.link.dataset.jump;
      headingSelect.value = selected.startsWith('note-') ? selected : '';
      // If the contents list itself scrolls, reveal the active link without moving the page.
      if (sidebar.clientHeight && sidebar.scrollHeight > sidebar.clientHeight) {
        const bounds = sidebar.getBoundingClientRect(),
          link = current.link.getBoundingClientRect();
        if (link.top < bounds.top) sidebar.scrollTop -= bounds.top - link.top;
        else if (link.bottom > bounds.bottom) sidebar.scrollTop += link.bottom - bounds.bottom;
      }
    }
    main._syncStudyLocation = syncLocation;
    function navigate(anchor) {
      if (!anchor) {
        window.scrollTo({ top: 0, behavior: 'instant' });
        updateReadingProgress();
        return;
      }
      const note = anchor.startsWith('note-') ? Number(anchor.slice(5)) : null;
      const el =
        note !== null
          ? document.getElementById('note-' + note)
          : document.getElementById(
              anchor === 'showcase' ? 'lesson-showcase' : anchor === 'notes' ? 'lesson-notes' : 'lesson-recording',
            );
      if (!el) return;
      if (note !== null && id === 7) {
        const material = materialForNote(note);
        if (material >= 0) imageReader?.select(material, false);
      }
      el.tabIndex = -1;
      el.focus({ preventScroll: true });
      el.scrollIntoView({ block: 'start', behavior: 'instant' });
      if (anchor === 'watch') document.querySelector('.video-cover')?.click();
      updateReadingProgress();
    }
    main._navigateStudy = navigate;
    document.querySelector('#section-jump').addEventListener('change', (ev) => {
      if (!ev.target.value) return;
      const hash = '#study-' + id + '/' + ev.target.value;
      if (location.hash === hash) navigate(ev.target.value);
      else location.hash = hash;
    });
    document
      .querySelector('#study-select')
      .addEventListener('change', (ev) => (location.hash = 'study-' + ev.target.value));
    document.querySelector('.video-cover').addEventListener('click', () => {
      const frame = document.querySelector('.video-frame');
      const src =
        s.platform === 'youtube'
          ? 'https://www.youtube-nocookie.com/embed/' + s.videoId + '?autoplay=1'
          : 'https://embed.sermonaudio.com/player/v/' + s.videoId + '/';
      const iframe = document.createElement('iframe');
      iframe.src = src;
      iframe.title = 'Recording: ' + s.title;
      iframe.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      const loading = document.createElement('span');
      loading.className = 'video-loading';
      loading.setAttribute('role', 'status');
      loading.textContent = 'Loading recording…';
      frame.replaceChildren(iframe, loading);
      const timeout = setTimeout(() => {
        if (loading.isConnected)
          loading.textContent =
            'Still loading. You can open the recording on ' +
            (s.platform === 'youtube' ? 'YouTube' : 'SermonAudio') +
            ' above.';
      }, 12000);
      iframe.addEventListener(
        'load',
        () => {
          clearTimeout(timeout);
          loading.remove();
        },
        { once: true },
      );
      iframe.addEventListener(
        'error',
        () => {
          clearTimeout(timeout);
          loading.textContent = 'The recording could not be loaded. Use the link above.';
        },
        { once: true },
      );
    });
    function syncFont() {
      const base = parseFloat(getComputedStyle(notes).fontSize);
      document.querySelector('[data-font="-1"]').disabled = base <= 16;
      document.querySelector('[data-font="1"]').disabled = base >= 28;
    }
    syncFont();
    document.querySelectorAll('[data-font]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const notes = document.querySelector('.notes');
        const base = fontSize || parseFloat(getComputedStyle(notes).fontSize);
        fontSize = Math.max(16, Math.min(28, base + Number(btn.dataset.font) * 2));
        notes.style.setProperty('--note-size', fontSize + 'px');
        storage.set('daniel-size', fontSize);
        syncFont();
        updateReadingProgress();
      }),
    );
    if (anchor)
      requestAnimationFrame(() => {
        if (routeId === id) navigate(anchor);
      });
  }
  const imageParts = [
    [7, 10],
    [10, 12],
    [12, 14],
    [14, 16],
    [16, 26],
  ];
  const imagePositions = [9, 29, 49, 72, 90];
  const imageMaterials = ['Gold', 'Silver', 'Brass', 'Iron', 'Iron and clay'];
  const imageLabels = ['A', 'B', 'C', 'D', 'E'];
  function materialForNote(i) {
    return imageParts.findIndex(([begin, end]) => i >= begin && i < end);
  }
  function imageExplorerMarkup(blocks) {
    return (
      '<div class="statue-stage" tabindex="0" role="group" aria-label="The image in Nebuchadnezzar’s dream">' +
      imageParts
        .map(
          ([begin], i) =>
            '<button type="button" class="statue-point" style="--y:' +
            imagePositions[i] +
            '%" data-material="' +
            i +
            '" aria-pressed="false" aria-label="' +
            e(blocks[begin].text) +
            '">' +
            imageLabels[i] +
            '</button>',
        )
        .join('') +
      '</div><div class="showcase-materials"><h2>' +
      e(blocks[6].text) +
      '</h2><div class="showcase-tabs" role="group" aria-label="Explore the materials">' +
      imageParts
        .map(
          ([begin], i) =>
            '<button class="material-tab" data-material="' +
            i +
            '" type="button" aria-pressed="false" aria-label="' +
            e(blocks[begin].text) +
            '"><span class="material-swatch" aria-hidden="true"></span><span>' +
            e(imageMaterials[i]) +
            '</span><span class="material-letter" aria-hidden="true">' +
            imageLabels[i] +
            '</span></button>',
        )
        .join('') +
      '</div></div><div class="image-selection" aria-live="polite"></div>'
    );
  }
  function mountImageExplorer(host, blocks, selected = 0) {
    const stage = host.querySelector('.statue-stage');
    world = mountWorld(stage, 6, 'statue');
    function material(i, focus = false) {
      world?.selectMaterial(i, focus);
      host.querySelectorAll('[data-material]').forEach((b) => {
        const active = Number(b.dataset.material) === i;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      host.querySelector('.image-selection').innerHTML =
        '<h3>' +
        e(blocks[imageParts[i][0]].text) +
        '</h3><a class="image-read" href="#study-7/note-' +
        imageParts[i][0] +
        '">Read this part <span aria-hidden="true">↓</span></a>';
      return i;
    }
    material(selected);
    host.querySelectorAll('[data-material]').forEach((b) =>
      b.addEventListener('click', () => {
        const i = Number(b.dataset.material);
        material(i, true);
        storage.set('daniel-material-7', i);
        // The material tabs follow the canvas on phones. Keep the selected
        // close-up in sight instead of leaving its upper half above the viewport.
        const r = stage.getBoundingClientRect();
        if (innerWidth <= 700 && b.classList.contains('material-tab') && r.top < 76)
          stage.scrollIntoView({
            block: 'start',
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
          });
      }),
    );
    return {
      select(i, focus = false) {
        material(i, focus);
      },
    };
  }
  const prophecyStages = [
    {
      kind: 'period',
      timing: 'We are here',
      value: '',
      unit: '',
      tone: 'church',
    },
    {
      kind: 'event',
      annotation: 'Christ comes FOR His saints',
      tone: 'rapture',
    },
    {
      kind: 'period',
      timing: 'Seven years',
      value: '7',
      unit: 'years',
      years: 7,
      tone: 'tribulation',
    },
    { kind: 'event', annotation: 'He returns WITH His saints', tone: 'return' },
    {
      kind: 'period',
      timing: '1,000 years',
      value: '1,000',
      unit: 'years',
      years: 1000,
      tone: 'millennium',
    },
    { kind: 'event', annotation: 'The great white throne', tone: 'judgement' },
    {
      kind: 'period',
      timing: 'Eternity',
      value: '∞',
      unit: 'Eternity',
      tone: 'eternal',
    },
  ];
  const prophecyName = (x) => x.title.replace(/^\d+\s+/, '');
  const prophecyIcon = (path) =>
    '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    path +
    '</svg>';
  const prophecyExpandIcon = prophecyIcon('<path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6"/>');
  const prophecyCloseIcon = prophecyIcon('<path d="M18 6 6 18M6 6l12 12"/>');
  const prophecyCompareIcon = prophecyIcon('<path d="M4 6h3M4 12h10M4 18h16"/>');
  const prophecyStageIcon = (kind) =>
    kind === 'rapture'
      ? prophecyIcon('<path d="M12 20V4m-6 6 6-6 6 6"/>')
      : kind === 'return'
        ? prophecyIcon('<path d="M12 4v16m-6-6 6 6 6-6"/>')
        : prophecyIcon('<path d="M12 3l9 9-9 9-9-9z"/>');
  function timelineMarkup() {
    const first = prophecy.timeline[0];
    const stages = prophecy.timeline
      .map((x, i) => {
        const m = prophecyStages[i],
          period = m.kind === 'period',
          selected = i === 0;
        const label = e(prophecyName(x));
        const mark = period
          ? m.value
            ? '<span class="prophecy-era-value"><strong>' +
              e(m.value) +
              '</strong><span>' +
              e(m.unit) +
              '</span></span>'
            : '<span class="prophecy-present"><i></i>We are here</span>'
          : '<span class="prophecy-event-node" aria-hidden="true">' + prophecyStageIcon(m.tone) + '</span>';
        const content = period
          ? '<span class="prophecy-era-rail" aria-hidden="true"></span><span class="prophecy-era-title">' +
            label +
            '</span>' +
            mark
          : '<span class="prophecy-event-title">' +
            label +
            '</span><span class="prophecy-event-caption">' +
            e(m.annotation) +
            '</span>' +
            mark;
        return (
          '<button type="button" class="prophecy-stage prophecy-' +
          m.kind +
          ' prophecy-' +
          m.tone +
          '" data-prophecy-stage="' +
          i +
          '" style="--stage-column:' +
          (i + 1) +
          '" aria-label="' +
          e(prophecyName(x) + ', ' + m.kind + (m.timing ? ', ' + m.timing : '')) +
          '" aria-pressed="' +
          selected +
          '"' +
          (selected ? ' aria-current="step"' : '') +
          '>' +
          content +
          '</button>'
        );
      })
      .join('');
    return (
      '<section class="prophecy-journey" aria-label="Interactive prophetic timeline"><div class="prophecy-panel">' +
      '<div class="prophecy-chart">' +
      '<div class="prophecy-chart-toolbar"><div class="prophecy-legend"><span><i class="prophecy-legend-period" aria-hidden="true"></i>Period</span><span><i class="prophecy-legend-event" aria-hidden="true"></i>Event</span></div><div class="prophecy-chart-tools"><button type="button" class="prophecy-compare" aria-expanded="false" aria-controls="prophecy-comparison">' +
      prophecyCompareIcon +
      '<span>Compare durations</span></button><button type="button" class="prophecy-expand" aria-label="Expand prophetic timeline">' +
      prophecyExpandIcon +
      '<span>Expand</span></button></div></div>' +
      '<div class="prophecy-axis" role="group" aria-label="Chronological sequence. Select a period or event to read its Scripture.">' +
      stages +
      '</div>' +
      '<div class="prophecy-axis-caption"><span>Chronological sequence · Not to scale</span><span class="prophecy-instruction">Select any period or event</span></div>' +
      '<div class="prophecy-comparison" id="prophecy-comparison" hidden><div class="prophecy-comparison-heading"><strong>Known durations</strong><span>Proportional scale, in years</span></div><div class="prophecy-comparison-plot">' +
      prophecyStages
        .map((m, i) =>
          m.years
            ? '<button type="button" class="prophecy-comparison-row" data-compare-stage="' +
              i +
              '" aria-pressed="false" aria-label="' +
              e(prophecyName(prophecy.timeline[i]) + ', ' + m.timing) +
              '"><span>' +
              e(prophecyName(prophecy.timeline[i])) +
              '</span><span class="prophecy-comparison-track"><i style="--duration:' +
              m.years / 10 +
              '%"></i></span><strong>' +
              e(m.value) +
              '</strong></button>'
            : '',
        )
        .join('') +
      '<div class="prophecy-comparison-scale" aria-hidden="true"><span></span><div><span>0</span><span>250</span><span>500</span><span>750</span><span>1,000</span></div><span></span></div></div></div>' +
      '</div>' +
      '<div class="prophecy-detail"><div class="prophecy-detail-summary"><span class="prophecy-detail-kind">Period</span><button type="button" class="prophecy-back-to-chart" aria-label="Return to prophetic timeline">Timeline &#8593;</button><h3 id="prophecy-stage-title">' +
      e(prophecyName(first)) +
      '</h3><p class="prophecy-description">' +
      linkify(first.description, 2) +
      '</p></div>' +
      '<div class="prophecy-scripture" aria-label="Scripture for the selected stage"><div class="prophecy-scripture-head"><span class="prophecy-reference"></span><span class="prophecy-version">KING JAMES VERSION</span></div><div class="prophecy-verses" id="prophecy-selection" aria-busy="true" aria-live="polite"><p>Loading Scripture…</p></div></div></div>' +
      '</div><dialog class="prophecy-modal" aria-label="From the Church Age to Eternity"></dialog></section>'
    );
  }
  function mountTimeline(host) {
    if (!host) return;
    const panel = host.querySelector('.prophecy-panel'),
      modal = host.querySelector('.prophecy-modal');
    const stops = [...panel.querySelectorAll('[data-prophecy-stage]')];
    const expand = panel.querySelector('.prophecy-expand'),
      verses = panel.querySelector('.prophecy-verses');
    const compare = panel.querySelector('.prophecy-compare'),
      comparison = panel.querySelector('.prophecy-comparison'),
      comparisonRows = [...comparison.querySelectorAll('[data-compare-stage]')];
    const description = panel.querySelector('.prophecy-description'),
      title = panel.querySelector('#prophecy-stage-title');
    const detail = panel.querySelector('.prophecy-detail'),
      chart = panel.querySelector('.prophecy-chart');
    let current = -1,
      selection = 0,
      returnScroll = 0;
    async function selectStage(index, { focus = false } = {}) {
      const i = Math.max(0, Math.min(stops.length - 1, index));
      if (i === current) {
        if (focus) stops[i].focus();
        return;
      }
      current = i;
      const request = ++selection,
        x = prophecy.timeline[i],
        kind = prophecyStages[i].kind;
      title.textContent = prophecyName(x);
      description.innerHTML = linkify(x.description, 2);
      panel.querySelector('.prophecy-detail-kind').textContent = kind === 'period' ? 'Period' : 'Event';
      stops.forEach((b, j) => {
        b.setAttribute('aria-pressed', String(i === j));
        if (i === j) b.setAttribute('aria-current', 'step');
        else b.removeAttribute('aria-current');
      });
      comparisonRows.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.compareStage) === i)));
      panel.dataset.activeKind = kind;
      if (focus) stops[i].focus();
      const reference = description.querySelector('[data-ref]')?.dataset.ref;
      panel.querySelector('.prophecy-reference').textContent = reference || '';
      verses.setAttribute('aria-busy', 'true');
      verses.innerHTML = '<p>Loading Scripture…</p>';
      try {
        if (!reference) throw Error('Missing reference');
        const bible = await getBible();
        if (request !== selection || !host.isConnected) return;
        const result = resolveScripture(bible, reference);
        verses.innerHTML = result.passages
          .flatMap((p) => p.verses.map((v) => '<p><sup>' + v.number + '</sup> ' + italicise(v.text) + '</p>'))
          .join('');
        if (!verses.innerHTML) verses.textContent = 'Scripture reference unavailable.';
      } catch {
        if (request === selection) {
          verses.replaceChildren();
          const retry = document.createElement('button');
          retry.type = 'button';
          retry.className = 'prophecy-retry';
          retry.textContent = 'Scripture could not be loaded. Try again';
          retry.onclick = () => {
            current = -1;
            selectStage(i);
          };
          verses.append(retry);
        }
      } finally {
        if (request === selection) verses.setAttribute('aria-busy', 'false');
      }
    }
    function revealReading() {
      if (panel.clientWidth > 680) return;
      detail.scrollIntoView({
        block: 'start',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
    }
    stops.forEach(
      (b, i) =>
        (b.onclick = () => {
          selectStage(i);
          revealReading();
        }),
    );
    panel.querySelector('.prophecy-back-to-chart').onclick = () => {
      chart.scrollIntoView({
        block: 'start',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
      stops[current]?.focus({ preventScroll: true });
    };
    compare.onclick = () => {
      const shown = comparison.hidden;
      comparison.hidden = !shown;
      compare.setAttribute('aria-expanded', String(shown));
      if (shown && panel.clientWidth <= 680)
        comparison.scrollIntoView({
          block: 'start',
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        });
    };
    comparisonRows.forEach(
      (b) =>
        (b.onclick = () => {
          selectStage(Number(b.dataset.compareStage));
          revealReading();
        }),
    );
    panel.addEventListener('keydown', (ev) => {
      const stage = ev.target.closest('[data-prophecy-stage]');
      if (!stage || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(ev.key)) return;
      ev.preventDefault();
      const index =
        ev.key === 'Home'
          ? 0
          : ev.key === 'End'
            ? stops.length - 1
            : Number(stage.dataset.prophecyStage) + (['ArrowRight', 'ArrowDown'].includes(ev.key) ? 1 : -1);
      selectStage(index, { focus: true });
    });
    function updateExpand() {
      const open = modal.open;
      expand.innerHTML =
        (open ? prophecyCloseIcon : prophecyExpandIcon) + '<span>' + (open ? 'Close' : 'Expand') + '</span>';
      expand.setAttribute('aria-label', open ? 'Close expanded prophetic timeline' : 'Expand prophetic timeline');
    }
    expand.onclick = () => {
      if (modal.open) {
        modal.close();
        return;
      }
      returnScroll = window.scrollY;
      host.style.minHeight = panel.getBoundingClientRect().height + 'px';
      modal.append(panel);
      modal.showModal();
      updateExpand();
      requestAnimationFrame(() => expand.focus({ preventScroll: true }));
    };
    modal.addEventListener('close', () => {
      host.insertBefore(panel, modal);
      host.style.minHeight = '';
      updateExpand();
      requestAnimationFrame(() => {
        if (host.isConnected) {
          window.scrollTo({ top: returnScroll, behavior: 'instant' });
          expand.focus({ preventScroll: true });
          updateReadingProgress();
        }
      });
    });
    modal.addEventListener('click', (ev) => {
      if (ev.target === modal) {
        const b = modal.getBoundingClientRect();
        if (ev.clientX < b.left || ev.clientX > b.right || ev.clientY < b.top || ev.clientY > b.bottom) modal.close();
      }
    });
    selectStage(0);
  }
  function updateReadingProgress() {
    const max = document.documentElement.scrollHeight - innerHeight;
    document.querySelector('#reading-progress').style.width =
      routeId && max > 0 ? Math.min(100, Math.max(0, (scrollY / max) * 100)) + '%' : '0';
    if (routeId) main._syncStudyLocation?.();
  }
  let hasRendered = false;
  function render() {
    let hash;
    try {
      hash = decodeURIComponent(location.hash.slice(1)) || 'home';
    } catch {
      hash = 'home';
      history.replaceState(null, '', '#home');
    }
    if (hash === 'prophecy') {
      hash = 'study-7/showcase';
      history.replaceState(null, '', '#' + hash);
    }
    let m = hash.match(/^study-(\d+)(?:\/(note-\d+|notes|watch|recording|showcase))?$/);
    if (m && (!studies[Number(m[1]) - 1] || !Number.isInteger(Number(m[1])))) {
      m = null;
      hash = 'home';
      history.replaceState(null, '', '#home');
    }
    if (m && m[2]?.startsWith('note-')) {
      const id = Number(m[1]),
        max = studies[id - 1].blocks.length + (id === 8 ? prophecy.blocks.length + 1 : 0);
      if (Number(m[2].slice(5)) >= max) {
        hash = 'study-' + id;
        history.replaceState(null, '', '#' + hash);
        m = hash.match(/^study-(\d+)$/);
      }
    }
    if (m && m[2] === 'showcase' && Number(m[1]) !== 7) {
      hash = 'study-' + m[1];
      history.replaceState(null, '', '#' + hash);
      m = hash.match(/^study-(\d+)$/);
    }
    const journeyMatch = hash.match(/^studies(?:\/([1-8]))?$/);
    if (!m && !journeyMatch && hash !== 'home') {
      hash = 'home';
      history.replaceState(null, '', '#home');
    }
    if (m && Number(m[1]) === routeId) {
      main._navigateStudy?.(m[2]);
      return;
    }
    clearWorld();
    main._syncStudyLocation = null;
    if (m) {
      study(Number(m[1]), m[2]);
      if (!m[2]) window.scrollTo({ top: 0, behavior: 'instant' });
    } else if (journeyMatch) {
      if (journeyMatch[1]) sceneIndex = Number(journeyMatch[1]) - 1;
      journey();
    } else {
      overview();
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    if (hasRendered) main.focus({ preventScroll: true });
    hasRendered = true;
    requestAnimationFrame(updateReadingProgress);
  }
  let biblePromise;
  function getBible() {
    if (!biblePromise) {
      biblePromise = fetch('/daniel/assets/kjv.json')
        .then((r) => {
          if (!r.ok) throw Error('Scripture data unavailable');
          return r.json();
        })
        .catch((err) => {
          biblePromise = null;
          throw err;
        });
    }
    return biblePromise;
  }
  let scriptureRequest = 0;
  const italicise = (text) => e(text.replaceAll('®', '')).replace(/_([^_]+)_/g, '<em>$1</em>');
  async function openScripture(reference) {
    const request = ++scriptureRequest;
    document.querySelector('#scripture-title').textContent = reference;
    const area = document.querySelector('#scripture-text');
    area.innerHTML = '<p>Loading Scripture…</p>';
    if (!scriptureDialog.open) scriptureDialog.showModal();
    scriptureDialog.scrollTop = 0;
    try {
      const bible = await getBible();
      if (request !== scriptureRequest || !scriptureDialog.open) return;
      const result = resolveScripture(bible, reference);
      area.innerHTML =
        result.passages
          .map(
            (p) =>
              (result.passages.length > 1 ? '<h3>' + e(p.reference) + '</h3>' : '') +
              p.verses
                .map(
                  (v, j) =>
                    '<p><sup>' +
                    (j && p.verses[j - 1].chapter !== v.chapter ? v.chapter + ':' : '') +
                    v.number +
                    '</sup> ' +
                    italicise(v.text) +
                    '</p>',
                )
                .join(''),
          )
          .join('') + result.unavailable.map((r) => '<p>Scripture reference unavailable: ' + e(r) + '</p>').join('');
      if (!area.innerHTML) area.innerHTML = '<p>This reference could not be resolved.</p>';
    } catch {
      if (request === scriptureRequest && scriptureDialog.open)
        area.textContent = 'Scripture could not be loaded. Please try again.';
    }
  }
  function handleDocumentClick(ev) {
    const same = ev.target.closest('a[href]');
    if (
      same &&
      same.getAttribute('href') === location.hash &&
      /^#study-\d+\/(?:note-\d+|notes|watch|recording|showcase)$/.test(location.hash)
    ) {
      ev.preventDefault();
      main._navigateStudy?.(location.hash.split('/')[1]);
      return;
    }
    const ref = ev.target.closest('[data-ref]');
    if (ref) openScripture(ref.dataset.ref);
  }
  document.addEventListener('click', handleDocumentClick);
  {
    const d = scriptureDialog;
    d.querySelector('.close').addEventListener('click', () => d.close());
    d.addEventListener('close', () => {
      if (!d.open) scriptureRequest++;
    });
    d.addEventListener('click', (ev) => {
      if (ev.target === d) {
        const b = d.getBoundingClientRect();
        if (ev.clientX < b.left || ev.clientX > b.right || ev.clientY < b.top || ev.clientY > b.bottom) d.close();
      }
    });
  }
  document.querySelector('.skip').addEventListener('click', (ev) => {
    ev.preventDefault();
    main.focus();
    main.scrollIntoView();
  });
  window.addEventListener('hashchange', render);
  let readingFrame = 0;
  function scheduleReadingProgress() {
    if (readingFrame) return;
    readingFrame = requestAnimationFrame(() => {
      readingFrame = 0;
      updateReadingProgress();
    });
  }
  window.addEventListener('scroll', scheduleReadingProgress, { passive: true });
  window.addEventListener('resize', scheduleReadingProgress, { passive: true });
  try {
    render();
  } catch (err) {
    onError(err);
    console.error('Study could not be opened:', err);
  }

  return () => {
    window.removeEventListener('hashchange', render);
    window.removeEventListener('scroll', scheduleReadingProgress);
    window.removeEventListener('resize', scheduleReadingProgress);
    document.removeEventListener('click', handleDocumentClick);
    if (readingFrame) cancelAnimationFrame(readingFrame);
    clearWorld();
  };
}
