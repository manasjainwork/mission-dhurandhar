// Google Sheet sync. Neeche apna Apps Script web app URL paste karo.
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzioify_2FdDch4zX1YzSO1txlWd_DaDiWujo2iyQJRFoi_5JuGj70Ln-sK_qUEVicK/exec';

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
      window.mdCall = call;
    const res = await fetch(SCRIPT_URL, { method: 'POST', body: JSON.stringify({ token: get('mdToken') || undefined, ...body }) });
    const out = await res.json();
    if (out.error === 'logout') {
      loggedOut();
      throw new Error('Logout ho gaya');
    }
    if (out.error === 'wrong') throw new Error('Galat username ya password');
    if (out.error === 'locked') throw new Error('Bahut galat try. 15 minute baad aao');
    if (out.error === 'notset') throw new Error('Apps Script mein USERNAME aur PASSWORD set nahi hai');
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

  // ---- Login screen ----
  function lockScreen() {
    const page = document.querySelectorAll('header, nav, main, footer');
    page.forEach(el => el.inert = true);
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;z-index:100;background:#171512;display:grid;place-items:center;padding:16px;overflow:auto';
    box.innerHTML = '<form class="card" style="display:flex;flex-direction:column;width:min(360px,100%);margin:0">' +
      '<h2>🔒 Mission Dhurandhar</h2>' +
      '<label>Username<input name="username" autocomplete="username" required></label>' +
      '<label>Password<input name="password" type="password" autocomplete="current-password" required></label>' +
      '<button class="add">Login</button><p role="status"></p></form>';
    document.body.append(box);

    const form = box.querySelector('form');
    const msg = box.querySelector('p');
    const btn = box.querySelector('button');

       function unlock() {
      locked = false;
      box.remove();
      page.forEach(el => el.inert = false);
      document.dispatchEvent(new Event('md-unlocked'));
      queueSync();
    }

    const explain = e => e instanceof TypeError || e instanceof SyntaxError
      ? '⚠️ Script se connect nahi hua. Deployment mein "Who has access: Anyone" check karo.'
      : '❌ ' + e.message;

    form.onsubmit = async e => {
      e.preventDefault();
      btn.disabled = true;
      msg.textContent = '⏳ Check ho raha hai...';
      try {
        const out = await call({
          action: 'login',
          username: form.elements.username.value.trim(),
          password: form.elements.password.value
        });
        if (!out.token) throw new Error('Apps Script ka naya version deploy karo');
        set('mdToken', out.token);
        unlock();
      } catch (err) {
        msg.textContent = explain(err);
        btn.disabled = false;
      }
    };

    // pehle se logged in device
    if (get('mdToken')) {
      msg.textContent = '⏳ Connecting...';
      call({ action: 'check' }).then(unlock).catch(err => msg.textContent = explain(err));
    }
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