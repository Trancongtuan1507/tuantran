// Download queue with limited concurrency and fallback between candidate URLs.
const MAX_ACTIVE = 3;
const queue = [];
let active = 0;
const stats = { total: 0, done: 0, failed: 0 };

const clean = (s, max = 80) =>
  String(s || '')
    .replace(/[\u0000-\u001f\\/:*?"<>|#]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
    .replace(/[. ]+$/, '');

const dateStr = (ts) => {
  if (!ts) return '';
  const d = new Date(ts * 1000);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
};

const buildName = (it, index, ext, folder) => {
  const parts = [dateStr(it.createTime), it.id, clean(it.desc, 60)].filter(Boolean).join('_');
  const suffix = it.files.length > 1 ? `_${String(index + 1).padStart(2, '0')}` : '';
  const dir = [clean(folder || 'Douyin', 40) || 'Douyin', clean(it.author, 40) || 'unknown'].join('/');
  return `${dir}/${parts}${suffix}.${ext}`;
};

const tryDownload = (url, filename) =>
  new Promise((resolve) => {
    chrome.downloads.download({ url, filename, conflictAction: 'uniquify', saveAs: false }, (id) => {
      if (chrome.runtime.lastError || id === undefined) return resolve(false);
      const onChanged = (d) => {
        if (d.id !== id || !d.state) return;
        if (d.state.current === 'complete') {
          chrome.downloads.onChanged.removeListener(onChanged);
          resolve(true);
        } else if (d.state.current === 'interrupted') {
          chrome.downloads.onChanged.removeListener(onChanged);
          chrome.downloads.erase({ id });
          resolve(false);
        }
      };
      chrome.downloads.onChanged.addListener(onChanged);
    });
  });

const runJob = async (job) => {
  for (const url of job.candidates) {
    if (await tryDownload(url, job.filename)) return true;
  }
  return false;
};

const pump = () => {
  while (active < MAX_ACTIVE && queue.length) {
    const job = queue.shift();
    active++;
    runJob(job).then((ok) => {
      active--;
      ok ? stats.done++ : stats.failed++;
      pump();
    });
  }
};

chrome.runtime.onMessage.addListener((msg, _sender, send) => {
  if (msg.cmd === 'download') {
    if (!queue.length && !active) Object.assign(stats, { total: 0, done: 0, failed: 0 });
    for (const it of msg.items) {
      it.files.forEach((f, i) => {
        queue.push({ candidates: f.candidates, filename: buildName(it, i, f.ext, msg.folder) });
        stats.total++;
      });
    }
    pump();
    send({ ...stats, pending: queue.length + active });
  } else if (msg.cmd === 'status') {
    send({ ...stats, pending: queue.length + active });
  } else if (msg.cmd === 'cancel') {
    stats.failed += queue.length;
    queue.length = 0;
    send({ ...stats, pending: active });
  }
});
