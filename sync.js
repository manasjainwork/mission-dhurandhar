// Google Sheet sync. Neeche apna Apps Script web app URL paste karo.
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwl9zP1Hn2Ba3g5iDN2qFEZRpb7T-_GAgdcE9_sUdYR8cKJ31qqVIRqXVprlr-t11uk/exec';

(() => {
  if (!SCRIPT_URL.startsWith('https://')) return;

  const badge = document.createElement('button');
  badge.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:9';
  badge.onclick = () => queueSync();
  document.body.append(badge);
  const show = text => badge.textContent = text;

  const get = k => localStorage.getItem(k);
  const set = (k, v) => localStorage.setItem(k, v);
  let changes = 0;
  let queue = Promise.resolve();
  let locked = true;

  const localSave = save;
  save = () => {
    localSave();
    changes++;
    set('mdDirty', '1');
    queueSync();
  };

  async function call(body) {
    const res = await fetch(SCRIPT_URL, { method: 'POST', body: JSON.stringify({ token: get('mdToken') || undefined, ...body }) });
    const out = await res.json();
    if (out.error === 'logout') {
      loggedOut();
      throw new Error('Logout ho gaya');
    }
    if (out.error === 'pattern') throw new Error('Galat pattern');
    if (out.error === 'locked') throw new Error('Bahut galat try. 15 minute baad aao');
    return out;
  }

  // ---- Logout ----
  function loggedOut() {
    localStorage.removeItem('mdToken');
    // jo data Sheet mein pahunch chuka hai use is device se hata do
    if (!get('mdDirty')) {
      localStorage.removeItem(KEY);
      localStorage.removeItem('mdRev');
    }
    location.reload();
  }

  const logoutBtn = document.createElement('button');
  logoutBtn.textContent = '🚪 Logout (sab devices)';
  logoutBtn.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:9';
  logoutBtn.onclick = async () => {
    if (!confirm('Har device se logout karna hai?')) return;
    queueSync();
    await queue; // pehle bacha hua data Sheet mein bhejo
    if (get('mdDirty') && !confirm('Kuch changes Sheet mein save nahi hue. Phir bhi logout karein?')) return;
    try {
      await call({ action: 'logout' });
      loggedOut();
    } catch (e) {
      alert('Logout nahi hua: ' + e.message);
    }
  };
  document.body.append(logoutBtn);

  // dusre device se logout hua ya nahi, ye check karta rehta hai
  const check = () => {
    if (!locked && !document.hidden) call({ action: 'check' }).catch(e => console.warn(e));
  };
  setInterval(check, 30000);
  document.addEventListener('visibilitychange', check);

  // ---- Pattern lock ----
  function lockScreen() {
    const page = document.querySelectorAll('header, nav, main, footer');
    page.forEach(el => el.inert = true);
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;z-index:100;background:#171512;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;text-align:center;padding:16px';
    const dots = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => ({ x: 50 + (i % 3) * 100, y: 50 + Math.floor(i / 3) * 100 }));
    box.innerHTML = '<h2>🔒 Mission Dhurandhar</h2><p></p><svg viewBox="0 0 300 300" style="width:min(300px,85vw);touch-action:none;cursor:pointer">' +
      '<polyline fill="none" stroke="#ff5a36" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>' +
      dots.map(d => `<circle cx="${d.x}" cy="${d.y}" r="16" fill="#fff"/>`).join('') + '</svg>';
    document.body.append(box);

    const msg = box.querySelector('p');
    const svg = box.querySelector('svg');
    const line = box.querySelector('polyline');
    const circles = box.querySelectorAll('circle');
    let path = [], drawing = false, busy = true, setup = false, first = '';

    const clear = () => {
      path = [];
      line.setAttribute('points', '');
      circles.forEach(c => c.setAttribute('fill', '#fff'));
    };

    function move(e) {
      const r = svg.getBoundingClientRect();
      const x = (e.clientX - r.left) * 300 / r.width, y = (e.clientY - r.top) * 300 / r.height;
      const i = dots.findIndex(d => Math.hypot(d.x - x, d.y - y) < 35);
      if (i >= 0 && !path.includes(i)) {
        path.push(i);
        circles[i].setAttribute('fill', '#ffc43d');
      }
      line.setAttribute('points', path.map(i => `${dots[i].x},${dots[i].y}`).join(' '));
    }

    svg.onpointerdown = e => {
      if (busy) return;
      clear();
      drawing = true;
      svg.setPointerCapture(e.pointerId);
      move(e);
    };
    svg.onpointermove = e => { if (drawing) move(e); };
    svg.onpointercancel = () => { drawing = false; clear(); };
    svg.onpointerup = async () => {
      if (!drawing) return;
      drawing = false;
      const drawn = path.join('');
      clear();
      if (drawn.length < 4) return msg.textContent = 'Kam se kam 4 dots jodo';
      if (setup && !first) {
        first = drawn;
        return msg.textContent = 'Confirm karne ke liye wahi pattern dobara draw karo';
      }
      if (setup && drawn !== first) {
        first = '';
        return msg.textContent = 'Match nahi hua. Naya pattern phir se draw karo';
      }
      busy = true;
      msg.textContent = '⏳ Check ho raha hai...';
      try {
        const out = await call({ action: setup ? 'setup' : 'login', pattern: drawn });
        if (!out.token) throw new Error('Script ka naya version deploy karo');
        set('mdToken', out.token);
        unlock();
      } catch (e) {
        msg.textContent = '❌ ' + e.message;
        busy = false;
      }
    };

    function unlock() {
      locked = false;
      box.remove();
      page.forEach(el => el.inert = false);
      queueSync();
    }

    async function start() {
      msg.textContent = '⏳ Connecting...';
      try {
        if (get('mdToken')) {
          await call({ action: 'check' });
          return unlock();
        }
        const out = await call({ action: 'status' });
        if (typeof out.hasPattern !== 'boolean') throw new Error('Purana script');
        setup = !out.hasPattern;
        busy = false;
        msg.textContent = setup ? 'Naya pattern draw karo (kam se kam 4 dots)' : 'Apna pattern draw karo';
      } catch (e) {
        console.warn(e);
        msg.textContent = '⚠️ Script se connect nahi hua. Internet aur deployment check karo. ';
        const retry = document.createElement('button');
        retry.textContent = '🔄 Dobara try karo';
        retry.onclick = start;
        msg.append(document.createElement('br'), retry);
      }
    }
    start();
  }

  function apply(out) {
    data = out.data;
    localSave();
    set('mdRev', out.rev);
    localStorage.removeItem('mdDirty');
    closeForm();
    renderTable();
    if (!$('dashboard').classList.contains('hidden')) renderDashboard();
  }

  async function sync() {
    const before = changes;
    show('⏳ Syncing...');
    if (!get('mdDirty')) {
      const out = await call({ action: 'load' });
      if (changes !== before) return; // beech mein kuch badla, agla sync sambhalega
      const hasLocal = data.regular.length + data.long.length > 0;
      if (out.rev !== 0 || !hasLocal) {
        apply(out);
        return show('✅ Sheet synced');
      }
      set('mdDirty', '1'); // pehli baar: browser ka purana data Sheet mein bhejo
    }
    const sentAt = changes;
    const out = await call({ action: 'save', rev: Number(get('mdRev') || 0), data });
    if (out.error === 'conflict') {
      if (!confirm('Sheet mein dusre device ka naya data hai. OK dabaya to wo aa jayega aur is device ke unsaved changes hat jayenge.')) {
        return show('⚠️ Sync ruka hai');
      }
      apply(out);
    } else if (out.error) {
      throw new Error(out.error);
    } else {
      set('mdRev', out.rev);
      if (changes === sentAt) localStorage.removeItem('mdDirty');
    }
    show('✅ Sheet synced');
  }

  function queueSync() {
    queue = queue.then(sync).catch(e => {
      console.warn(e);
      show('⚠️ Sync fail, dobara dabao');
    });
  }

  localStorage.removeItem('mdPin');
  lockScreen();
})();