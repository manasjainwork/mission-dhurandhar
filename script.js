const KEY = 'missionDhurandhar';
const GOAL = 950; // 9.5 x 100, integers se rounding error nahi aata

let data = { regular: [], long: [] };
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (saved) data = saved;
} catch (e) { console.warn('Saved data read nahi hua', e); }

let view = 'regular';
let filter = 'all';
let editIndex = null;

const $ = id => document.getElementById(id);
const rated = list => list.filter(t => t.rating !== null);
const total = list => list.reduce((s, t) => s + Math.round(t.rating * 100), 0);
const isGreen = (sum, n) => sum >= GOAL * n;
// 2 decimal tak kaato (round up nahi), taaki 9.496 kabhi 9.50 na dikhe
const avgText = (sum, n) => n ? (Math.floor(sum / n) / 100).toFixed(2) : '—';

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); }
  catch (e) { alert('Data save nahi ho paaya. Browser storage check karo.'); }
}

function validRating(value) {
  if (value === '') return null;
  const r = Number(value);
  return r >= 0 && r <= 10 ? Math.round(r * 100) / 100 : undefined;
}

// Command Center: sum aur n = ab tak ke rated targets
function remark(sum, n) {
  if (isGreen(sum, n)) {
    const min = Math.max(0, GOAL * (n + 1) - sum) / 100;
    return `✅ Green zone. Agle target mein kam se kam ${min.toFixed(2)} chahiye.`;
  }
  const options = [1, 2, 3].map(k => {
    const need = Math.ceil((GOAL * (n + k) - sum) / k);
    const label = k === 1 ? 'Agle 1 task mein' : `Agle ${k} tasks mein har ek mein`;
    return need <= 1000 ? `${label} ${(need / 100).toFixed(2)}` : `${label}: possible nahi`;
  });
  const tens = Math.ceil((GOAL * n - sum) / (1000 - GOAL));
  return `🚨 9.5 wapas laane ke liye → ${options.join(' | ')}. (Lagataar 10 laaye to ${tens} task lagenge.)`;
}

function cell(tr, content, cls) {
  const td = tr.insertCell();
  if (cls) td.className = cls;
  td.append(content);
  return td;
}

function button(text, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = text;
  b.onclick = onClick;
  return b;
}

const showDate = d => d.split('-').reverse().join('/');

function renderTable() {
  const list = data[view];
  const body = $('rows');
  body.textContent = '';
  let sum = 0, n = 0;

  list.forEach((t, i) => {
    const tr = document.createElement('tr');
    const done = t.rating !== null;
    if (done) {
      sum += Math.round(t.rating * 100);
      n++;
      tr.className = isGreen(sum, n) ? 'green' : 'red';
    }
    cell(tr, String(i + 1));
    cell(tr, t.target, 'text');
    cell(tr, showDate(t.start));
    cell(tr, showDate(t.end));

    const input = document.createElement('input');
    input.type = 'number';
    input.min = 0; input.max = 10; input.step = 0.01;
    input.value = done ? t.rating : '';
    input.onchange = () => {
      const r = validRating(input.value);
      if (r === undefined) alert('Rating 0 se 10 ke beech honi chahiye.');
      else { t.rating = r; save(); }
      renderTable();
    };
    cell(tr, input);

    cell(tr, done ? avgText(sum, n) : '—');
    cell(tr, done ? remark(sum, n) : '⏳ Rating pending', 'text');

    const actions = cell(tr, button('✏️', () => openForm(i)));
    actions.append(button('🗑️', () => {
      if (confirm(`"${t.target}" delete karna hai?`)) {
        list.splice(i, 1);
        closeForm(); save(); renderTable();
      }
    }));
    body.append(tr);
  });
  $('empty').classList.toggle('hidden', list.length > 0);
}

function openForm(index = null) {
  editIndex = index;
  $('form').reset();
  if (index !== null) {
    const t = data[view][index];
    $('fTarget').value = t.target;
    $('fStart').value = t.start;
    $('fEnd').value = t.end;
    $('fRating').value = t.rating ?? '';
  }
  $('form').classList.remove('hidden');
  $('fTarget').focus();
}

function closeForm() {
  editIndex = null;
  $('form').classList.add('hidden');
}

$('addBtn').onclick = () => openForm();
$('cancelBtn').onclick = closeForm;
$('form').onsubmit = e => {
  e.preventDefault();
  const target = $('fTarget').value.trim();
  const start = $('fStart').value, end = $('fEnd').value;
  const rating = validRating($('fRating').value);
  if (!target) return alert('Target likho.');
  if (end < start) return alert('End date, start date se pehle nahi ho sakti.');
  if (rating === undefined) return alert('Rating 0 se 10 ke beech honi chahiye.');
  const entry = { target, start, end, rating };
  if (editIndex === null) data[view].push(entry);
  else data[view][editIndex] = entry;
  save(); closeForm(); renderTable();
};

function renderDashboard() {
  const regular = rated(data.regular), long = rated(data.long);
  const all = [...regular, ...long];
  const groups = [['Regular', regular], ['Long Term', long], ['Overall', all]];

  $('sRegular').textContent = avgText(total(regular), regular.length);
  $('sLong').textContent = avgText(total(long), long.length);
  $('sOverall').textContent = avgText(total(all), all.length);

  const green = all.length > 0 && isGreen(total(all), all.length);
  $('sZone').textContent = all.length ? (green ? 'GREEN' : 'RED') : '—';
  $('zoneCard').className = 'stat' + (all.length ? (green ? ' green' : ' red') : '');

  // Green zone rate = table ki kitni rows green hain
  let greenRows = 0;
  [regular, long].forEach(list => {
    let sum = 0;
    list.forEach((t, i) => {
      sum += Math.round(t.rating * 100);
      if (isGreen(sum, i + 1)) greenRows++;
    });
  });
  const pct = all.length ? Math.round(greenRows * 100 / all.length) : 0;

  $('sTens').textContent = all.filter(t => t.rating === 10).length;
  $('sRate').textContent = all.length ? pct + '%' : '—';
  $('sDone').textContent = all.length;

  $('compare').innerHTML = groups.map(([name, list]) => {
    const sum = total(list), n = list.length;
    const width = n ? sum / n / 10 : 0;
    const color = n && isGreen(sum, n) ? 'var(--green)' : 'var(--red)';
    return `<div class="row">${name}: ${avgText(sum, n)}<div class="track"><div class="fill" style="width:${width}%;background:${color}"></div></div></div>`;
  }).join('');

  $('donut').style.background = all.length
    ? `conic-gradient(var(--green) 0 ${pct}%, var(--red) ${pct}% 100%)` : '#ddd';
  $('donutText').textContent = all.length ? `${greenRows} green\n${all.length - greenRows} red` : 'No data';

  drawGraph();
}

// Graph: points kitne bhi hon, width ke hisaab se adjust ho jaata hai
function drawGraph() {
  const canvas = $('progress');
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  const c = canvas.getContext('2d');
  c.scale(ratio, ratio);
  c.font = '12px Outfit, sans-serif';

  let list = filter === 'all' ? [...data.regular, ...data.long] : [...data[filter]];
  list = rated(list);
  if (filter === 'all') list.sort((a, b) => a.end.localeCompare(b.end));

  const left = 34, right = 14, top = 14, bottom = 28;
  const x = i => left + (list.length < 2 ? (w - left - right) / 2 : i * (w - left - right) / (list.length - 1));
  const y = v => top + (10 - v) * (h - top - bottom) / 10;

  const line = (points, color, width) => {
    c.strokeStyle = color; c.lineWidth = width; c.beginPath();
    points.forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py));
    c.stroke();
  };

  c.fillStyle = '#171512';
  for (let v = 0; v <= 10; v += 2) {
    line([[left, y(v)], [w - right, y(v)]], '#ddd5c2', 1);
    c.fillText(v, 10, y(v) + 4);
  }
  c.setLineDash([6, 5]);
  line([[left, y(9.5)], [w - right, y(9.5)]], '#2f9e44', 2);
  c.setLineDash([]);

  if (!list.length) {
    c.fillText('Rating daalo, graph yahan dikhega.', w / 2 - 100, h / 2);
    return;
  }

  let sum = 0;
  const avg = list.map((t, i) => {
    sum += Math.round(t.rating * 100);
    return [x(i), y(sum / (i + 1) / 100)];
  });
  line(list.map((t, i) => [x(i), y(t.rating)]), '#ff5a36', list.length > 300 ? 0.5 : 2);
  line(avg, '#171512', 3);

  if (list.length <= 60) {
    list.forEach((t, i) => {
      c.fillStyle = '#ff5a36';
      c.beginPath(); c.arc(x(i), y(t.rating), 4, 0, Math.PI * 2); c.fill();
    });
    c.fillStyle = '#171512';
    c.beginPath(); c.arc(...avg[avg.length - 1], 5, 0, Math.PI * 2); c.fill();
  }
  c.fillStyle = '#171512';
  c.fillText('Task 1', left, h - 8);
  if (list.length > 1) c.fillText(`Task ${list.length}`, w - right - 60, h - 8);
}

document.querySelectorAll('nav button').forEach(b => b.onclick = () => {
  document.querySelectorAll('nav button').forEach(x => x.classList.toggle('active', x === b));
  const v = b.dataset.view, dash = v === 'dashboard';
  $('goals').classList.toggle('hidden', dash || v === 'constitution');
  $('dashboard').classList.toggle('hidden', !dash);
  $('constitution').classList.toggle('hidden', v !== 'constitution');
  closeForm();
  if (dash) renderDashboard();
  else if (v === 'constitution') document.dispatchEvent(new Event('md-constitution'));
  else {
    view = b.dataset.view;
    $('goalsTitle').textContent = view === 'long' ? 'Long Term Goals' : 'Regular Goals';
    renderTable();
  }
});

document.querySelectorAll('.filters button').forEach(b => b.onclick = () => {
  document.querySelectorAll('.filters button').forEach(x => x.classList.toggle('active', x === b));
  filter = b.dataset.filter;
  drawGraph();
});

window.addEventListener('resize', () => {
  if (!$('dashboard').classList.contains('hidden')) drawGraph();
});

renderTable();