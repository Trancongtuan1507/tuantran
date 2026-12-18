// Runs in the page's MAIN world: mirrors Douyin API responses to the content script
// and, on request, asks Douyin's own API for one video's details.
(() => {
  if (window.__DYDL_HOOKED__) return;
  window.__DYDL_HOOKED__ = true;

  const TAG = '__DYDL__';
  const API_RE = /\/aweme\/|\/web\/(mix|general|search|tab|hot|module|channel)\//;

  const relay = (text) => {
    if (typeof text !== 'string') return;
    text = text.trim();
    if (text.length > 2 && text[0] === '{') window.postMessage({ source: TAG, type: 'json', text }, '*');
  };

  const origFetch = window.fetch;
  window.fetch = async function (...args) {
    const res = await origFetch.apply(this, args);
    try {
      const url = typeof args[0] === 'string' ? args[0] : args[0] && args[0].url;
      if (url && API_RE.test(url)) res.clone().text().then(relay).catch(() => {});
    } catch (_) {}
    return res;
  };

  const origOpen = XMLHttpRequest.prototype.open;
  const origSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    this.__dydlUrl = String(url);
    return origOpen.call(this, method, url, ...rest);
  };
  XMLHttpRequest.prototype.send = function (...args) {
    if (this.__dydlUrl && API_RE.test(this.__dydlUrl)) {
      this.addEventListener('load', () => {
        try {
          if (this.responseType === '' || this.responseType === 'text') relay(this.responseText);
          else if (this.responseType === 'json' && this.response) relay(JSON.stringify(this.response));
        } catch (_) {}
      });
    }
    return origSend.apply(this, args);
  };

  // Detail lookup. Uses the page's XMLHttpRequest (already wrapped by Douyin's
  // security SDK, which adds the request signature); the response comes back
  // through the hook above like any other API call.
  window.addEventListener('message', (e) => {
    if (e.source !== window || !e.data || e.data.source !== TAG || e.data.type !== 'detail') return;
    const id = String(e.data.id || '');
    if (!/^\d+$/.test(id)) return;
    const qs = new URLSearchParams({
      device_platform: 'webapp',
      aid: '6383',
      channel: 'channel_pc_web',
      aweme_id: id,
      pc_client_type: '1',
      version_code: '190500',
      version_name: '19.5.0',
      cookie_enabled: 'true',
      platform: 'PC',
    });
    try {
      const xhr = new XMLHttpRequest();
      xhr.open('GET', '/aweme/v1/web/aweme/detail/?' + qs.toString());
      xhr.withCredentials = true;
      xhr.send();
    } catch (_) {}
  });
})();
