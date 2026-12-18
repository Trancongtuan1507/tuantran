const $ = (id) => document.getElementById(id);
let tabId = null;
let items = [];
let scrolling = false;
const selected = new Set();

const send = (msg) => chrome.tabs.sendMessage(tabId, msg).catch(() => null);

const visible = () => {
  const q = $('filter').value.trim().toLowerCase();
  if (!q) return items;
  return items.filter((it) => (it.desc + ' ' + it.author).toLowerCase().includes(q));
};

const render = () => {
  const list = visible();
  $('count').textContent = `${items.length} mục`;
  $('scroll').textContent = scrolling ? '■ Dừng cuộn' : '⇣ Tự cuộn để lấy hết';
  $('download').textContent = `Tải đã chọn (${selected.size})`;
  $('download').disabled = !selected.size;
  $('all').checked = list.length > 0 && list.every((it) => selected.has(it.id));

  const ul = $('list');
  ul.textContent = '';
  if (!list.length) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = items.length ? 'Không có mục khớp bộ lọc.' : 'Chưa có video. Hãy cuộn trang Douyin hoặc bấm "Tự cuộn".';
    ul.append(li);
    return;
  }
  for (const it of list) {
    const li = document.createElement('li');
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = selected.has(it.id);
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    if (it.cover) img.src = it.cover;
    const meta = document.createElement('div');
    meta.className = 'meta';
    const desc = document.createElement('div');
    desc.className = 'desc';
    desc.textContent = it.desc || `(không mô tả) ${it.id}`;
    const sub = document.createElement('div');
    sub.className = 'sub';
    sub.textContent = `${it.author || '?'} · ${it.type === 'images' ? `${it.files.length} ảnh` : 'video'}`;
    meta.append(desc, sub);
    const dl = document.createElement('button');
    dl.className = 'dl';
    dl.textContent = '⬇';
    dl.title = 'Tải mục này';
    dl.addEventListener('click', async (e) => {
      e.stopPropagation();
      dl.textContent = '✓';
      showStatus(await chrome.runtime.sendMessage({ cmd: 'download', items: [it], folder: $('folder').value }));
    });
    li.append(cb, img, meta, dl);
    li.addEventListener('click', () => {
      selected.has(it.id) ? selected.delete(it.id) : selected.add(it.id);
      render();
    });
    ul.append(li);
  }
};

const refresh = async () => {
  const res = await send({ cmd: 'list' });
  if (!res) return;
  items = res.items;
  scrolling = res.scrolling;
  render();
};

const showStatus = (s) => {
  if (!s || !s.total) return ($('status').textContent = '');
  $('status').textContent = `Đã tải ${s.done}/${s.total}` + (s.failed ? ` · lỗi ${s.failed}` : '') + (s.pending ? ` · đang chờ ${s.pending}` : ' · xong');
};

const pollStatus = async () => {
  showStatus(await chrome.runtime.sendMessage({ cmd: 'status' }));
};

$('filter').addEventListener('input', render);
$('folder').addEventListener('change', () => chrome.storage.local.set({ folder: $('folder').value }));
$('all').addEventListener('change', (e) => {
  for (const it of visible()) e.target.checked ? selected.add(it.id) : selected.delete(it.id);
  render();
});
$('scroll').addEventListener('click', async () => {
  await send({ cmd: scrolling ? 'scroll-stop' : 'scroll-start' });
  scrolling = !scrolling;
  render();
});
$('clear').addEventListener('click', async () => {
  await send({ cmd: 'clear' });
  selected.clear();
  refresh();
});
$('download').addEventListener('click', async () => {
  const chosen = items.filter((it) => selected.has(it.id));
  showStatus(await chrome.runtime.sendMessage({ cmd: 'download', items: chosen, folder: $('folder').value }));
});
$('cancel').addEventListener('click', async () => {
  showStatus(await chrome.runtime.sendMessage({ cmd: 'cancel' }));
});

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg.evt === 'count' && sender.tab && sender.tab.id === tabId) refresh();
});

(async () => {
  $('folder').value = (await chrome.storage.local.get('folder')).folder || 'Douyin';
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !/^https?:\/\/([^/]+\.)?douyin\.com\//.test(tab.url || '')) {
    $('notice').hidden = false;
    $('notice').textContent = 'Hãy mở một trang douyin.com (trang cá nhân, video, tìm kiếm...) rồi bấm lại vào tiện ích.';
    $('scroll').disabled = $('clear').disabled = true;
    render();
    return;
  }
  tabId = tab.id;
  const res = await send({ cmd: 'list' });
  if (!res) {
    $('notice').hidden = false;
    $('notice').textContent = 'Hãy tải lại (F5) trang Douyin để tiện ích bắt đầu thu thập.';
  }
  await refresh();
  render();
  pollStatus();
  setInterval(pollStatus, 1000);
})();
