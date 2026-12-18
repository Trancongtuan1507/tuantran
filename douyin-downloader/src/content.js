// Isolated-world content script: collects posts, answers the popup, drives auto-scroll,
// and adds a download button to every video on the page.
(() => {
  const TAG = '__DYDL__';
  const items = new Map(); // aweme_id -> item
  let scrolling = false;

  const toHttps = (u) => {
    if (!u || typeof u !== 'string') return null;
    if (u.startsWith('//')) return 'https:' + u;
    return u.replace(/^http:\/\//, 'https://');
  };

  // Accepts snake_case (API) and camelCase (RENDER_DATA) url lists.
  const urlList = (addr) => {
    if (!addr) return [];
    if (Array.isArray(addr)) return addr.map((x) => toHttps(typeof x === 'string' ? x : x && x.src)).filter(Boolean);
    return (addr.url_list || addr.urlList || []).map(toHttps).filter(Boolean);
  };

  const pickVideo = (v) => {
    let best = null;
    for (const b of v.bit_rate || v.bitRateList || []) {
      const urls = urlList(b.play_addr || b.playAddr);
      const br = b.bit_rate || b.bitRate || 0;
      if (urls.length && (!best || br > best.br)) best = { br, urls };
    }
    const urls = best ? best.urls : urlList(v.play_addr || v.playAddr);
    if (urls.length) return urls;
    // Last resort: the watermarked download address.
    return urlList(v.download_addr || v.downloadAddr);
  };

  const add = (a) => {
    const id = String(a.aweme_id || a.awemeId);
    if (!id || items.has(id)) return;
    const author = a.author || a.authorInfo || {};
    const images = a.images || a.imgList || null;
    let type, files;
    if (Array.isArray(images) && images.length) {
      type = 'images';
      files = images
        .map((img) => ({ candidates: urlList(img.url_list || img.urlList), ext: 'jpeg' }))
        .filter((f) => f.candidates.length);
    } else if (a.video) {
      type = 'video';
      const urls = pickVideo(a.video);
      files = urls.length ? [{ candidates: urls, ext: 'mp4' }] : [];
    }
    if (!files || !files.length) return;
    const v = a.video || {};
    items.set(id, {
      id,
      type,
      files,
      desc: a.desc || '',
      author: author.nickname || '',
      authorId: author.sec_uid || author.secUid || author.uid || '',
      createTime: a.create_time || a.createTime || 0,
      cover: (urlList(v.cover || v.origin_cover || v.originCover)[0]) || (type === 'images' && files[0].candidates[0]) || '',
    });
  };

  const walk = (o, depth = 0) => {
    if (!o || typeof o !== 'object' || depth > 14) return;
    if (Array.isArray(o)) {
      for (const x of o) walk(x, depth + 1);
      return;
    }
    if ((o.aweme_id || o.awemeId) && (o.video || o.images || o.imgList)) {
      add(o);
      return;
    }
    for (const k in o) walk(o[k], depth + 1);
  };

  let notifyTimer = null;
  const notify = () => {
    clearTimeout(notifyTimer);
    notifyTimer = setTimeout(() => {
      chrome.runtime.sendMessage({ evt: 'count', count: items.size, scrolling }).catch(() => {});
    }, 300);
  };

  const ingest = (data) => {
    const before = items.size;
    walk(data);
    if (items.size !== before) notify();
  };

  window.addEventListener('message', (e) => {
    if (e.source !== window || !e.data || e.data.source !== TAG || e.data.type !== 'json') return;
    try {
      ingest(JSON.parse(e.data.text));
    } catch (_) {}
  });

  // Server-rendered data on video / profile pages.
  const readRenderData = () => {
    const el = document.getElementById('RENDER_DATA');
    if (!el) return;
    try {
      ingest(JSON.parse(decodeURIComponent(el.textContent)));
    } catch (_) {}
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', readRenderData);
  else readRenderData();

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const scrollables = () =>
    [...document.querySelectorAll('div, ul')].filter((el) => {
      if (el.scrollHeight <= el.clientHeight + 200) return false;
      const oy = getComputedStyle(el).overflowY;
      return oy === 'auto' || oy === 'scroll';
    });

  const autoScroll = async () => {
    if (scrolling) return;
    scrolling = true;
    notify();
    let last = items.size;
    let idle = 0;
    while (scrolling && idle < 8) {
      window.scrollTo(0, document.documentElement.scrollHeight);
      for (const el of scrollables()) el.scrollTop = el.scrollHeight;
      await sleep(1500);
      if (items.size > last) {
        last = items.size;
        idle = 0;
      } else {
        idle++;
      }
    }
    scrolling = false;
    notify();
  };

  // ---- Per-video "Tải" buttons injected into the page ----
  const ID_RE = /\/(?:video|note|slides)\/(\d{8,})/;
  const STYLE = `
    .dydl-btn{position:absolute;top:6px;right:6px;z-index:9999;padding:4px 8px;border:0;border-radius:6px;
      background:rgba(254,44,85,.92);color:#fff;font:600 12px/1.2 system-ui,sans-serif;cursor:pointer;
      box-shadow:0 1px 4px rgba(0,0,0,.4)}
    .dydl-btn:hover{background:#fe2c55}
    .dydl-btn.dydl-fixed{position:fixed;top:auto;right:24px;bottom:96px;padding:8px 14px;font-size:14px}`;

  const inViewport = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight;
  };

  const httpSources = (v) => {
    const srcs = [...v.querySelectorAll('source')].map((s) => s.src);
    if (v.currentSrc) srcs.push(v.currentSrc);
    if (v.src) srcs.push(v.src);
    return [...new Set(srcs.filter((u) => /^https?:/.test(u)))];
  };

  // Last-resort fallback: read the <video> element near the button (or the one on screen).
  const videoSources = (root) => {
    const scopes = [];
    for (let el = root, i = 0; el && el !== document && i < 6; el = el.parentElement, i++) scopes.push(el);
    scopes.push(document);
    for (const scope of scopes) {
      const videos = [...scope.querySelectorAll('video')];
      const v = videos.find(inViewport) || (scope !== document && videos[0]);
      if (v) {
        const srcs = httpSources(v);
        if (srcs.length) return srcs;
      }
    }
    return [];
  };

  // Asks the page (inject.js) to load this video's details from Douyin's API.
  const lookup = async (id, timeout = 6000) => {
    if (items.has(id)) return items.get(id);
    window.postMessage({ source: TAG, type: 'detail', id }, '*');
    for (let t = 0; t < timeout && !items.has(id); t += 250) await sleep(250);
    return items.get(id);
  };

  const setLabel = (btn, text) => (btn.textContent = text);
  const flash = (btn, text, ms = 3000) => {
    setLabel(btn, text);
    setTimeout(() => setLabel(btn, btn.dataset.label), ms);
  };

  const downloadOne = async (btn, root) => {
    if (btn.dataset.busy) return;
    btn.dataset.busy = '1';
    const id = btn.dataset.id;
    try {
      let it = items.get(id);
      if (!it) {
        setLabel(btn, 'Đang lấy link…');
        it = await lookup(id);
      }
      if (!it) {
        const srcs = videoSources(root);
        if (srcs.length) it = { id, type: 'video', files: [{ candidates: srcs, ext: 'mp4' }], desc: '', author: '', createTime: 0 };
      }
      if (!it) return flash(btn, 'Không lấy được link – F5 rồi thử lại', 4000);
      const { folder } = await chrome.storage.local.get('folder');
      await chrome.runtime.sendMessage({ cmd: 'download', items: [it], folder: folder || 'Douyin' }).catch(() => {});
      flash(btn, '✓ Đang tải');
    } finally {
      delete btn.dataset.busy;
    }
  };

  const makeBtn = (id, root, label) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'dydl-btn';
    b.dataset.id = id;
    b.dataset.label = label;
    b.textContent = label;
    // Keep Douyin from opening the video / pausing the player when the button is pressed.
    for (const t of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'dblclick']) b.addEventListener(t, (e) => e.stopPropagation());
    b.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      downloadOne(b, root === document ? null : root);
    });
    return b;
  };

  const attach = (host, id) => {
    if (host.__dydlId === id) return;
    host.__dydlId = id;
    const b = [...host.children].find((c) => c.classList.contains('dydl-btn'));
    if (b) return (b.dataset.id = id);
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.appendChild(makeBtn(id, host, '⬇ Tải'));
  };

  const scan = () => {
    // Thumbnail cards on profile / search / collection pages.
    for (const a of document.querySelectorAll('a[href*="/video/"], a[href*="/note/"], a[href*="/slides/"]')) {
      const m = (a.getAttribute('href') || '').match(ID_RE);
      if (m && a.querySelector('img, video')) attach(a, m[1]);
    }
    // Players in the feed / detail view.
    for (const el of document.querySelectorAll('[data-e2e-vid]')) {
      const id = el.getAttribute('data-e2e-vid');
      if (/^\d+$/.test(id)) attach(el, id);
    }
    // Floating button for the video currently opened (/video/<id> or ?modal_id=<id>).
    const m = location.pathname.match(ID_RE) || location.search.match(/modal_id=(\d+)/);
    let fb = document.getElementById('dydl-fixed');
    if (m) {
      if (!fb) {
        fb = makeBtn(m[1], document, '⬇ Tải video này');
        fb.id = 'dydl-fixed';
        fb.classList.add('dydl-fixed');
        document.body.appendChild(fb);
      }
      fb.dataset.id = m[1];
    } else if (fb) {
      fb.remove();
    }
  };

  let scanTimer = null;
  const scheduleScan = () => {
    if (scanTimer) return;
    scanTimer = setTimeout(() => {
      scanTimer = null;
      scan();
    }, 400);
  };

  const startUi = () => {
    const style = document.createElement('style');
    style.textContent = STYLE;
    document.head.appendChild(style);
    scan();
    new MutationObserver(scheduleScan).observe(document.body, { childList: true, subtree: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startUi);
  else startUi();

  chrome.runtime.onMessage.addListener((msg, _sender, send) => {
    switch (msg.cmd) {
      case 'list':
        send({ items: [...items.values()], scrolling });
        break;
      case 'scroll-start':
        autoScroll();
        send({ ok: true });
        break;
      case 'scroll-stop':
        scrolling = false;
        send({ ok: true });
        break;
      case 'clear':
        items.clear();
        readRenderData();
        send({ ok: true });
        break;
    }
  });
})();
