const feelings = ['тревога', 'усталость', 'раздражение', 'грусть', 'спокойствие', 'интерес', 'злость', 'растерянность'];

function setupMetricButtons() {
  document.querySelectorAll('[data-metric-group]').forEach((group) => {
    const input = document.getElementById(group.dataset.metricTarget);
    group.querySelectorAll('button').forEach((button) => {
      button.addEventListener('click', () => {
        group.querySelectorAll('button').forEach((item) => item.classList.remove('selected'));
        button.classList.add('selected');
        input.value = button.dataset.value;
      });
    });
  });
}

function setupFeelingButtons() {
  const feelingsWrap = document.getElementById('feelings-wrap');
  const hidden = document.getElementById('entry-feelings');
  if (!feelingsWrap || !hidden) return;
  let selected = [];
  feelings.forEach((feeling) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'feeling-chip';
    button.textContent = feeling;
    button.addEventListener('click', () => {
      if (selected.includes(feeling)) {
        selected = selected.filter((item) => item !== feeling);
        button.classList.remove('selected');
      } else {
        selected.push(feeling);
        button.classList.add('selected');
      }
      hidden.value = JSON.stringify(selected);
    });
    feelingsWrap.appendChild(button);
  });
}

function getEntries() {
  return window.VnutriApp.getDiaryEntries();
}
function saveEntries(entries) {
  localStorage.setItem(window.VnutriApp.getDiaryKey(), JSON.stringify(entries));
}

function renderEntries() {
  const list = document.getElementById('entries-list');
  if (!list) return;
  const entries = getEntries();
  if (!entries.length) {
    list.className = 'entries-list empty-state';
    list.textContent = 'Здесь пока пусто. Можно не писать длинные тексты, достаточно даже короткого трекера состояния.';
    return;
  }
  list.className = 'entries-list';
  list.innerHTML = '';
  entries.forEach((entry) => {
    const article = document.createElement('article');
    article.className = 'entry-card';
    const badges = [];
    if (entry.mood) badges.push(`настроение ${entry.mood}/5`);
    if (entry.energy) badges.push(`энергия ${entry.energy}/5`);
    if (entry.stress) badges.push(`стресс ${entry.stress}/5`);
    (entry.feelings || []).forEach((item) => badges.push(item));
    article.innerHTML = `
      <div class="entry-meta">
        <strong>${window.VnutriApp.formatDate(entry.createdAt)}</strong>
      </div>
      ${badges.length ? `<div class="entry-badges">${badges.map((badge) => `<span class="entry-badge">${badge}</span>`).join('')}</div>` : ''}
      ${entry.note ? `<p style="margin-top:12px;">${entry.note}</p>` : '<p class="mini-note" style="margin-top:12px;">Сохранён только трекер состояния без текста. И это тоже нормальный формат.</p>'}
    `;
    list.appendChild(article);
  });
}

function setupDiaryPage() {
  const form = document.getElementById('diary-form');
  if (!form) return;
  setupMetricButtons();
  setupFeelingButtons();
  renderEntries();

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const mood = document.getElementById('entry-mood').value;
    const energy = document.getElementById('entry-energy').value;
    const stress = document.getElementById('entry-stress').value;
    const note = document.getElementById('entry-note').value.trim();
    const feelingsRaw = document.getElementById('entry-feelings').value;
    const selectedFeelings = feelingsRaw ? JSON.parse(feelingsRaw) : [];
    if (!mood && !energy && !stress && !note && !selectedFeelings.length) {
      alert('Сохрани хотя бы что-то одно: настроение, стресс, чувство или пару слов. Иначе дневник опять будет философствовать в пустоту.');
      return;
    }
    const entries = getEntries();
    entries.unshift({
      mood: mood ? Number(mood) : null,
      energy: energy ? Number(energy) : null,
      stress: stress ? Number(stress) : null,
      note,
      feelings: selectedFeelings,
      createdAt: new Date().toISOString()
    });
    saveEntries(entries.slice(0, 120));
    form.reset();
    document.querySelectorAll('.selected').forEach((el) => {
      if (el.closest('#diary-form')) el.classList.remove('selected');
    });
    document.getElementById('entry-feelings').value = '[]';
    renderEntries();
    window.dispatchEvent(new Event('diarychange'));
  });

  document.getElementById('clear-diary').addEventListener('click', () => {
    if (!getEntries().length) return;
    if (!window.confirm('Удалить все записи текущего профиля? Это уже серьёзная уборка.')) return;
    localStorage.removeItem(window.VnutriApp.getDiaryKey());
    renderEntries();
    window.dispatchEvent(new Event('diarychange'));
  });
}

document.addEventListener('DOMContentLoaded', setupDiaryPage);
