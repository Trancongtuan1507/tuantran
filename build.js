// Gộp mã nguồn thành 2 file để dán vào Google Apps Script (Code.gs + Index.html)
// và 1 bản demo chạy thẳng trên trình duyệt (demo.html). Chạy: node build.js
const fs = require('fs'), path = require('path');
const r = p => fs.readFileSync(path.join(__dirname, 'src', p), 'utf8');
const pages = ['dashboard', 'lichhen', 'hoadon', 'donthue', 'dothue', 'khachhang', 'danhmuc', 'tiencong', 'baocao', 'caidat'];
const js = ['shared/schema.js', 'shared/core.js', 'shared/alerts.js', 'client/local-backend.js', 'client/util.js', 'client/ui.js', 'client/domain.js', 'client/cash.js', 'client/main.js', 'client/photos.js', 'client/notify.js',
  ...pages.map(p => `client/pages/${p}.js`), 'client/seed.js'].map(f => `/* ---- ${f} ---- */\n` + r(f)).join('\n');
const b64 = (f, t) => JSON.stringify(`data:${t};base64,` + fs.readFileSync(path.join(__dirname, 'assets', f)).toString('base64'));
const jsx = js.replace("'__LOGO_SM__'", () => b64('icon-120.png', 'image/png')).replace("'__LOGO_LG__'", () => b64('icon-512.jpg', 'image/jpeg')).replace("'__BUILD__'", () => JSON.stringify(new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 16).replace('T', ' ')));
if (/<\/script/i.test(jsx)) throw new Error('Mã JS chứa </script> – sẽ làm hỏng trang');
const html = r('client/index.html').replace('/*STYLES*/', () => r('client/styles.css')).replace('/*SCRIPTS*/', () => jsx);
const gs = ['server/tools.js', 'shared/schema.js', 'shared/core.js', 'shared/alerts.js', 'server/server.js'].map(f => `/* ---- ${f} ---- */\n` + r(f)).join('\n');
const out = path.join(__dirname, 'dist');
fs.mkdirSync(path.join(out, 'apps-script'), { recursive: true });
fs.writeFileSync(path.join(out, 'apps-script', 'Code.gs'), gs);
fs.writeFileSync(path.join(out, 'apps-script', 'Index.html'), html);
fs.writeFileSync(path.join(out, 'apps-script', 'appsscript.json'), JSON.stringify({
  timeZone: 'Asia/Ho_Chi_Minh', dependencies: {}, exceptionLogging: 'STACKDRIVER', runtimeVersion: 'V8',
  webapp: { executeAs: 'USER_DEPLOYING', access: 'ANYONE_ANONYMOUS' }
}, null, 2));
fs.writeFileSync(path.join(out, 'demo.html'), html);
console.log('OK', (html.length / 1024).toFixed(0) + ' KB Index.html,', (gs.length / 1024).toFixed(0) + ' KB Code.gs');
