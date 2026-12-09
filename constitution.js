// Constitution: articles sirf add ho sakte hain. Edit/delete ka koi button ya action hai hi nahi.
(() => {
  const $ = id => document.getElementById(id);
  const KEY = 'mdConstitution';
  let articles = [];
  try { articles = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { /* cache nahi mila */ }

  // ---- Diary layout ----
  const font = document.createElement('link');
  font.rel = 'stylesheet';
  font.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&family=Playfair+Display:wght@700;900&display=swap';
  document.head.append(font);

  const section = $('constitution');
  const form = section.querySelector('.card');
  const diary = document.createElement('div');
  diary.className = 'diary';
  diary.innerHTML = '<div class="cover"><small>THE</small><h2>CONSTITUTION</h2><p>of Manas Jain Lodha</p><em>Mission Dhurandhar</em></div>';
  section.querySelector('.bar').remove();
  section.prepend(diary);
  form.classList.add('next-page');
  diary.append($('articles'), $('cEmpty'), form);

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

  function render() {
    const list = $('articles');
    list.textContent = '';
    articles.forEach(a => {
      const page = document.createElement('article');
      page.className = 'entry';
      const no = document.createElement('div');
      no.className = 'art-no';
      no.textContent = `ARTICLE ${roman(Number(a.no))}`;
      const body = document.createElement('p');
      body.className = 'art-text';
      body.textContent = a.text;
      const foot = document.createElement('div');
      foot.className = 'art-foot';
      const when = document.createElement('span');
      when.textContent = `${longDate(a.date)} · ${a.time}`;
      const seal = document.createElement('span');
      seal.className = 'seal';
      seal.textContent = '🔒 LOCKED';
      foot.append(when, seal);
      page.append(no, body, foot);
      list.append(page);
    });
    $('cEmpty').classList.toggle('hidden', articles.length > 0);
  }

  const status = text => $('cStatus').textContent = text;

  async function load() {
    if (!window.mdCall) return;
    try {
      const out = await mdCall({ action: 'constitution' });
      if (!out.articles) throw new Error('Apps Script ka naya version deploy karo');
      articles = out.articles;
      try { localStorage.setItem(KEY, JSON.stringify(articles)); } catch (e) { /* theek hai */ }
      render();
      status('');
    } catch (e) {
      status('⚠️ Load nahi hua: ' + e.message);
    }
  }

  async function lockArticle() {
    const text = $('cText').value.trim();
    if (!text) return;
    if (!confirm('Ye article hamesha ke liye lock ho jayega. Date ke saath save hoga aur website se kabhi edit ya delete nahi hoga.\n\nLock karein?')) return;
    $('cLock').disabled = true;
    status('⏳ Lock ho raha hai...');
    try {
      const out = await mdCall({ action: 'addArticle', text });
      if (!out.articles) throw new Error(out.error === 'badtext' ? 'Text khaali ya 5000 se zyada hai' : 'Apps Script ka naya version deploy karo');
      articles = out.articles;
      try { localStorage.setItem(KEY, JSON.stringify(articles)); } catch (e) { /* theek hai */ }
      $('cText').value = '';
      render();
      status('✅ Article lock ho gaya');
    } catch (e) {
      status('❌ Lock nahi hua: ' + e.message);
    }
    $('cLock').disabled = false;
  }

  $('cLock').onclick = lockArticle;
  // Enter = lock, Shift+Enter = nayi line
  $('cText').onkeydown = e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      lockArticle();
    }
  };

  document.addEventListener('md-constitution', load);
  document.addEventListener('md-unlocked', load);
  render();
})();