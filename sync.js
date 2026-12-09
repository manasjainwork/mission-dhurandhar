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

  const localSave = save;
  save = () => {
    localSave();
    changes++;
    set('mdDirty', '1');
    queueSync();
  };

  async function call(body) {
    let pin = get('mdPin');
    if (!pin) {
      pin = prompt('Apna secret PIN daalo');
      if (!pin) throw new Error('PIN nahi diya');
      set('mdPin', pin);
    }
    const res = await fetch(SCRIPT_URL, { method: 'POST', body: JSON.stringify({ ...body, pin }) });
    const out = await res.json();
    if (out.error === 'pin') {
      localStorage.removeItem('mdPin');
      throw new Error('Galat PIN');
    }
    return out;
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

  queueSync();
})();
