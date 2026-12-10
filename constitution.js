// Constitution: full-screen royal book. Ek page par ek article.
// Articles sirf add ho sakte hain. Edit/delete ka koi button ya action hai hi nahi.
(() => {
  const KEY = 'mdConstitution';
  const OWNER = 'Manas Jain Lodha';
  let entries = [];
  try { entries = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { /* cache nahi mila */ }
  let lastJson = '';
  let cur = 0;
  let pages = [];
  let isOpen = false;
  let prevView = 'regular';

  // ---------- Fonts aur styles ----------
  const font = document.createElement('link');
  font.rel = 'stylesheet';
  font.href = 'https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700;900&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&display=swap';
  document.head.append(font);

  const style = document.createElement('style');
  style.textContent = `
#reader{position:fixed;inset:0;z-index:60;display:none;overflow:hidden;color:#2b1b10;font-family:'Cormorant Garamond',Georgia,serif;
  background:radial-gradient(ellipse at 50% 0%,#5a1424 0%,#2a0a14 48%,#0a0407 100%)}
#reader.open{display:block;animation:rdIn .8s ease both}
@keyframes rdIn{from{opacity:0}to{opacity:1}}
#reader::before{content:'';position:absolute;inset:0;pointer-events:none;
  background:radial-gradient(circle at 18% 28%,rgba(212,175,55,.12),transparent 38%),radial-gradient(circle at 82% 72%,rgba(212,175,55,.09),transparent 42%)}
#reader button{font-family:'Cinzel',Georgia,serif}
.rd-back{position:absolute;top:max(14px,env(safe-area-inset-top));left:16px;z-index:5;font-weight:700;font-size:.8rem;letter-spacing:.2em;color:#e9c46a;
  background:rgba(0,0,0,.35);border:1px solid rgba(233,196,106,.65);border-radius:99px;padding:9px 18px;cursor:pointer;transition:background .3s,color .3s}
.rd-back:hover,.rd-back:focus-visible{background:#e9c46a;color:#2a0a14}
.rd-stage{position:absolute;left:0;right:0;top:62px;bottom:78px;display:flex;justify-content:center;padding:0 16px;perspective:1800px}
.rd-book{position:relative;width:min(100%,780px);height:100%}
.pg{position:absolute;inset:0;display:flex;flex-direction:column;border-radius:6px 20px 20px 6px;
  background:linear-gradient(135deg,#fbf2d9,#f0e0b4);box-shadow:0 30px 80px rgba(0,0,0,.65),inset 0 0 60px rgba(139,94,20,.2);
  transform-origin:left center;opacity:0;visibility:hidden;transform:translateX(80px) rotateY(-10deg) scale(.96);
  transition:transform .85s cubic-bezier(.22,.8,.24,1),opacity .6s ease,visibility 0s linear .85s}
.pg.before{transform:translateX(-80px) rotateY(10deg) scale(.96)}
.pg.active{opacity:1;visibility:visible;transform:none;transition:transform .85s cubic-bezier(.22,.8,.24,1),opacity .6s ease .12s,visibility 0s}
.pg::before{content:'';position:absolute;inset:12px;border:2px solid #b8862b;border-radius:4px 12px 12px 4px;pointer-events:none}
.pg::after{content:'';position:absolute;inset:18px;border:1px solid rgba(184,134,43,.55);border-radius:3px 9px 9px 3px;pointer-events:none}
.pg .c{position:absolute;z-index:2;color:#b8862b;font-style:normal;font-size:1rem;line-height:1}
.c.tl{top:7px;left:8px}.c.tr{top:7px;right:8px}.c.bl{bottom:7px;left:8px}.c.br{bottom:7px;right:8px}
.pg-in{position:relative;z-index:1;display:flex;flex-direction:column;height:100%;padding:clamp(22px,4vw,40px) clamp(24px,4.5vw,48px) 14px;min-height:0}
.pg-body{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;align-items:center;text-align:center;padding:4px;scrollbar-width:thin;scrollbar-color:#b8862b transparent}
.pg-body>:first-child{margin-top:auto}.pg-body>:last-child{margin-bottom:auto}
.pg-foot{margin-top:10px;padding-top:10px;border-top:1px solid rgba(184,134,43,.75);text-align:center;font-family:'Cinzel',Georgia,serif;font-weight:700;font-size:.74rem;letter-spacing:.38em;text-transform:uppercase;color:#7a4f0e}
.kicker{font-family:'Cinzel',Georgia,serif;font-weight:700;font-size:.8rem;letter-spacing:.45em;color:#8a5a12}
.numeral{font-family:'Cinzel',Georgia,serif;font-weight:900;font-size:clamp(2.4rem,9vw,4.4rem);line-height:1.1;color:#a87414;
  background:linear-gradient(180deg,#e9c46a,#8f5f0f);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}
.rule{width:min(240px,60%);height:2px;margin:14px auto;background:linear-gradient(90deg,transparent,#b8862b,transparent);position:relative}
.rule::after{content:'✦';position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);padding:0 8px;background:#f6e9c6;color:#b8862b;font-size:.8rem}
.art{margin:6px 0 0;font-size:clamp(1.5rem,4.2vw,2.2rem);line-height:1.45;font-weight:600;white-space:pre-wrap;overflow-wrap:anywhere}
.art.long{font-size:clamp(1.15rem,2.9vw,1.5rem)}
.art.pre{font-style:italic;font-weight:600}
.sealrow{display:flex;align-items:center;justify-content:center;gap:14px;margin-top:22px;flex-wrap:wrap}
.wax{width:58px;height:58px;border-radius:50%;display:grid;place-items:center;font-size:1.35rem;transform:rotate(-8deg);
  background:radial-gradient(circle at 35% 30%,#e0434f,#8f1020 60%,#5e0a15);box-shadow:inset 0 0 0 4px rgba(255,255,255,.12),inset 0 -4px 8px rgba(0,0,0,.4),0 4px 10px rgba(0,0,0,.35)}
.sealtxt{font-family:'Cinzel',Georgia,serif;font-weight:600;font-size:.82rem;letter-spacing:.06em;color:#6b4710;text-align:left;line-height:1.5}
.pg.cover{background:radial-gradient(circle at 50% 28%,#6b1a2b,#3a0c18 72%);color:#f2d98a}
.cover::before{border-color:#e9c46a}.cover::after{border-color:rgba(233,196,106,.5)}
.cover .c{color:#e9c46a}
.cover .pg-foot{color:#e9c46a;border-color:rgba(233,196,106,.6)}
.cv-crown{font-size:2.4rem;color:#e9c46a}
.cv-the{font-family:'Cinzel',Georgia,serif;letter-spacing:.7em;font-weight:700;font-size:.85rem;margin:8px 0 6px;padding-left:.7em}
.cv-title{font-family:'Cinzel',Georgia,serif;font-weight:900;font-size:clamp(2rem,8vw,4.2rem);line-height:1.1;letter-spacing:.06em;
  background:linear-gradient(100deg,#9a6a14 0%,#f7e19a 25%,#d4a63a 50%,#fff0b3 70%,#b8862b 100%);background-size:220% 100%;
  -webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;animation:foil 6s ease-in-out infinite alternate}
@keyframes foil{to{background-position:100% 0}}
.cv-of{font-style:italic;font-size:1.3rem;margin-top:10px;opacity:.9}
.cv-name{font-family:'Cinzel',Georgia,serif;font-weight:700;font-size:clamp(1.1rem,3.8vw,1.7rem);letter-spacing:.28em;margin-top:6px}
.cv-tag{display:inline-block;margin-top:20px;padding:6px 18px;border:1px solid #e9c46a;border-radius:99px;font-family:'Cinzel',Georgia,serif;font-weight:600;font-size:.78rem;letter-spacing:.3em;text-transform:uppercase;color:#e9c46a}
.cv-meta{margin-top:20px;font-size:1.1rem;opacity:.85}
.cv-hint{margin-top:18px;font-style:italic;font-size:1rem;opacity:.7}
.wr{width:100%}
.wr textarea{width:100%;min-height:140px;max-height:38vh;margin:14px 0 4px;padding:14px;resize:vertical;outline:none;
  font:600 1.3rem/1.5 'Cormorant Garamond',Georgia,serif;color:#2b1b10;background:rgba(255,255,255,.55);border:1.5px solid #b8862b;border-radius:10px;text-align:left}
.wr textarea:focus{box-shadow:0 0 0 3px rgba(184,134,43,.35)}
.hint{font-size:1.05rem;opacity:.8;margin-top:6px}
.gold-btn{margin-top:14px;font-weight:700;font-size:.85rem;letter-spacing:.22em;padding:12px 26px;border-radius:99px;border:1px solid #6b4710;cursor:pointer;
  background:linear-gradient(180deg,#f2d98a,#c9962f);color:#2a0a14;transition:transform .3s,box-shadow .3s}
.gold-btn:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 8px 18px rgba(107,71,16,.35)}
.gold-btn:disabled{opacity:.55;cursor:default}
.wr-status{min-height:1.5em;margin-top:10px;font-weight:700}
.rd-ctl{position:absolute;left:0;right:0;bottom:0;height:78px;display:flex;align-items:center;justify-content:center;gap:18px;padding-bottom:env(safe-area-inset-bottom);z-index:5}
.rd-nav{width:46px;height:46px;border-radius:50%;border:1px solid rgba(233,196,106,.7);background:rgba(0,0,0,.35);color:#e9c46a;font-size:1.5rem;line-height:1;cursor:pointer;transition:background .3s,color .3s}
.rd-nav:hover:not(:disabled),.rd-nav:focus-visible{background:#e9c46a;color:#2a0a14}
.rd-nav:disabled{opacity:.25;cursor:default}
.rd-count{min-width:92px;text-align:center;font-family:'Cinzel',Georgia,serif;font-weight:600;font-size:.85rem;letter-spacing:.2em;color:#e9c46a}
.rd-bar{position:absolute;left:0;bottom:0;height:3px;width:0;z-index:6;background:linear-gradient(90deg,#9a6a14,#f7e19a);transition:width .85s cubic-bezier(.22,.8,.24,1)}
.pg.active .rv{animation:rise .9s cubic-bezier(.22,.8,.24,1) both;animation-delay:calc(var(--d,0) * 1s + .3s)}
@keyframes rise{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
@media (max-width:520px){.rd-stage{padding:0 10px;top:58px}.rd-back{left:10px}.pg-foot{letter-spacing:.28em}}
@media (prefers-reduced-motion:reduce){#reader *{animation:none!important;transition-duration:.01s!important}}
`;
  document.head.append(style);

  // ---------- Helpers ----------
  const roman = n => {
    let out = '';
    [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]
      .forEach(([v, r]) => { while (n >= v) { out += r; n -= v; } });
    return out || String(n);
  };
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const longDate = d => {
    const p = String(d).split('/');
    return p.length === 3 && months[p[1] - 1] ? `${Number(p[0])} ${months[p[1] - 1]} ${p[2]}` : d;
  };
  const PRE = /^\s*preamble\s*[:\-–—]?\s*/i;
  const isPre = e => PRE.test(e.text);

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  const rv = (node, d) => { node.classList.add('rv'); node.style.setProperty('--d', d); return node; };

  function makePage(cls) {
    const p = el('section', 'pg ' + cls);
    ['tl', 'tr', 'bl', 'br'].forEach(c => p.append(el('i', 'c ' + c, '✦')));
    const inner = el('div', 'pg-in');
    const body = el('div', 'pg-body');
    inner.append(body, el('div', 'pg-foot', OWNER));
    p.append(inner);
    return { p, body };
  }

  function sealRow(e) {
    const row = el('div', 'sealrow');
    const txt = el('div', 'sealtxt');
    txt.append('Sealed & locked', document.createElement('br'), `${longDate(e.date)} · ${e.time}`);
    row.append(el('div', 'wax', '🔒'), txt);
    return row;
  }

  // ---------- Reader shell ----------
  const section = document.getElementById('constitution');
  if (section) section.textContent = ''; // purana simple view hata diya, ab sab reader mein hai

  const reader = el('div');
  reader.id = 'reader';
  reader.setAttribute('role', 'dialog');
  reader.setAttribute('aria-modal', 'true');
  reader.setAttribute('aria-label', 'Constitution');
  reader.innerHTML = '<button class="rd-back" type="button">← BACK</button>' +
    '<div class="rd-stage"><div class="rd-book"></div></div>' +
    '<div class="rd-ctl"><button class="rd-nav prev" type="button" aria-label="Pichla page">‹</button>' +
    '<span class="rd-count" aria-live="polite"></span>' +
    '<button class="rd-nav next" type="button" aria-label="Agla page">›</button></div><div class="rd-bar"></div>';
  document.body.append(reader);

  const book = reader.querySelector('.rd-book');
  const prevBtn = reader.querySelector('.prev');
  const nextBtn = reader.querySelector('.next');
  const count = reader.querySelector('.rd-count');
  const bar = reader.querySelector('.rd-bar');

  // ---------- Writer page (hamesha last page) ----------
  const writer = makePage('wr-pg');
  const wrKicker = el('div', 'kicker', 'THE NEXT PAGE');
  const wrNum = el('div', 'numeral');
  const wrBox = el('div', 'wr');
  const text = el('textarea');
  text.maxLength = 5000;
  text.placeholder = 'Naya article likho. Enter = lock, Shift+Enter = nayi line';
  text.setAttribute('aria-label', 'Naya article');
  const lockBtn = el('button', 'gold-btn', '🔒 LOCK ARTICLE');
  lockBtn.type = 'button';
  const status = el('div', 'wr-status');
  status.setAttribute('role', 'status');
  wrBox.append(
    el('div', 'rule'),
    el('p', 'hint', 'Jo likhoge wo date ke saath hamesha ke liye lock ho jayega. Website se kabhi edit ya delete nahi hoga.'),
    el('p', 'hint', 'Preamble likhna ho to text "PREAMBLE:" se shuru karo.'),
    text, lockBtn, status);
  writer.body.append(wrKicker, wrNum, wrBox);

  // ---------- Pages banana ----------
  function coverPage(total) {
    const { p, body } = makePage('cover');
    body.append(
      rv(el('div', 'cv-crown', '♛'), 0),
      rv(el('div', 'cv-the', 'THE'), 0.1),
      rv(el('h1', 'cv-title', 'CONSTITUTION'), 0.2),
      rv(el('div', 'cv-of', 'of'), 0.3),
      rv(el('div', 'cv-name', OWNER.toUpperCase()), 0.4),
      rv(el('div', 'cv-tag', 'Mission Dhurandhar'), 0.5),
      rv(el('div', 'cv-meta', '15 December 2026 — 15 February 2028'), 0.6),
      rv(el('div', 'cv-hint', total ? `${total} sealed ${total === 1 ? 'article' : 'articles'} · › dabao ya swipe karo` : 'Abhi koi article nahi · › dabao'), 0.7));
    return p;
  }

  function preamblePage(e) {
    const { p, body } = makePage('pre-pg');
    body.append(
      rv(el('div', 'kicker', 'WE, THE PEOPLE OF ONE'), 0),
      rv(el('div', 'numeral', 'Preamble'), 0.1),
      rv(el('div', 'rule'), 0.2),
      rv(el('p', 'art pre' + (e.text.length > 400 ? ' long' : ''), e.text.replace(PRE, '')), 0.3),
      rv(sealRow(e), 0.45));
    return p;
  }

  function articlePage(e, n) {
    const { p, body } = makePage('art-pg');
    body.append(
      rv(el('div', 'kicker', 'ARTICLE'), 0),
      rv(el('div', 'numeral', roman(n)), 0.1),
      rv(el('div', 'rule'), 0.2),
      rv(el('p', 'art' + (e.text.length > 400 ? ' long' : ''), e.text), 0.3),
      rv(sealRow(e), 0.45));
    return p;
  }

  function build() {
    const arts = entries.filter(e => !isPre(e));
    const pre = entries.find(isPre);
    pages = [coverPage(entries.length)];
    if (pre) pages.push(preamblePage(pre));
    arts.forEach((a, i) => pages.push(articlePage(a, i + 1)));
    wrNum.textContent = 'ARTICLE ' + roman(arts.length + 1);
    pages.push(writer.p);
    book.textContent = '';
    pages.forEach(p => book.append(p));
    cur = Math.min(cur, pages.length - 1);
    show(cur);
  }

  function show(i) {
    cur = Math.max(0, Math.min(i, pages.length - 1));
    pages.forEach((p, k) => {
      p.classList.toggle('active', k === cur);
      p.classList.toggle('before', k < cur);
      p.inert = k !== cur;
    });
    pages[cur].querySelector('.pg-body').scrollTop = 0;
    prevBtn.disabled = cur === 0;
    nextBtn.disabled = cur === pages.length - 1;
    count.textContent = `${cur + 1} / ${pages.length}`;
    bar.style.width = (pages.length > 1 ? cur / (pages.length - 1) * 100 : 100) + '%';
  }

  // ---------- Server se load / lock ----------
  function setEntries(list) {
    const json = JSON.stringify(list);
    if (json === lastJson) return false;
    lastJson = json;
    entries = list;
    try { localStorage.setItem(KEY, json); } catch (e) { /* theek hai */ }
    build();
    return true;
  }

  async function load() {
    if (!window.mdCall) return;
    try {
      const out = await mdCall({ action: 'constitution' });
      if (!out.articles) throw new Error('Apps Script ka naya version deploy karo');
      setEntries(out.articles);
    } catch (e) {
      status.textContent = '⚠️ Load nahi hua: ' + e.message;
    }
  }

  async function lockArticle() {
    const value = text.value.trim();
    if (!value) return;
    if (!confirm('Ye article hamesha ke liye lock ho jayega. Date ke saath save hoga aur website se kabhi edit ya delete nahi hoga.\n\nLock karein?')) return;
    lockBtn.disabled = true;
    status.textContent = '⏳ Lock ho raha hai...';
    try {
      const out = await mdCall({ action: 'addArticle', text: value });
      if (!out.articles) throw new Error(out.error === 'badtext' ? 'Text khaali ya 5000 se zyada hai' : 'Apps Script ka naya version deploy karo');
      text.value = '';
      status.textContent = '';
      lastJson = ''; // build zaroor ho
      const wasPre = PRE.test(value);
      setEntries(out.articles);
      // naye article ke page par le jao
      show(wasPre && out.articles.some(isPre) ? 1 : pages.length - 2);
    } catch (e) {
      status.textContent = '❌ Lock nahi hua: ' + e.message;
    }
    lockBtn.disabled = false;
  }

  lockBtn.onclick = lockArticle;
  // Enter = lock, Shift+Enter = nayi line
  text.onkeydown = e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      lockArticle();
    }
  };

  // ---------- Open / close / navigation ----------
  function open() {
    isOpen = true;
    cur = 0;
    show(0);
    reader.classList.add('open');
    document.body.style.overflow = 'hidden';
    reader.querySelector('.rd-back').focus({ preventScroll: true });
    load();
  }

  function close() {
    isOpen = false;
    reader.classList.remove('open');
    document.body.style.overflow = '';
    const target = document.querySelector(`nav [data-view="${prevView}"]`) || document.querySelector('nav [data-view="regular"]');
    if (target) target.click();
  }

  document.querySelectorAll('nav button').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.view !== 'constitution') prevView = b.dataset.view;
  }));
  reader.querySelector('.rd-back').onclick = close;
  prevBtn.onclick = () => show(cur - 1);
  nextBtn.onclick = () => show(cur + 1);

  document.addEventListener('keydown', e => {
    if (!isOpen) return;
    const typing = /^(TEXTAREA|INPUT)$/.test(e.target.tagName);
    if (e.key === 'Escape') close();
    else if (!typing && e.key === 'ArrowRight') show(cur + 1);
    else if (!typing && e.key === 'ArrowLeft') show(cur - 1);
  });

  // swipe
  let sx = 0, sy = 0;
  const stage = reader.querySelector('.rd-stage');
  stage.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
  stage.addEventListener('pointerup', e => {
    if (e.target.closest('textarea, button')) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) show(cur + (dx < 0 ? 1 : -1));
  });

  document.addEventListener('md-constitution', open);
  document.addEventListener('md-unlocked', load);
  lastJson = JSON.stringify(entries);
  build();
})();