// Constitution: articles sirf add ho sakte hain. Edit/delete ka koi button ya action hai hi nahi.
(() => {
  const $ = id => document.getElementById(id);
  const KEY = 'mdConstitution';
  let articles = [];
  try { articles = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { /* cache nahi mila */ }

  function render() {
    const list = $('articles');
    list.textContent = '';
    articles.forEach(a => {
      const card = document.createElement('article');
      card.className = 'card article';
      const head = document.createElement('div');
      head.className = 'article-head';
      head.textContent = `🔒 ARTICLE ${a.no}  ·  ${a.date}, ${a.time}`;
      const body = document.createElement('p');
      body.textContent = a.text;
      card.append(head, body);
      list.append(card);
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
