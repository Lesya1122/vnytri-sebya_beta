function average(values) {
  const filled = values.filter((v) => typeof v === 'number');
  if (!filled.length) return null;
  return Math.round((filled.reduce((sum, value) => sum + value, 0) / filled.length) * 10) / 10;
}

function esc(text) {
  return String(text ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
}

function buildSeries(entries, key) {
  return entries
    .slice(0, 10)
    .reverse()
    .map((entry, index) => ({ index, value: typeof entry[key] === 'number' ? entry[key] : null, date: window.VnutriApp.formatDate(entry.createdAt) }));
}

function buildLinePath(series, width, height, padding) {
  const valid = series.filter((item) => item.value !== null);
  if (!valid.length) return { path: '', area: '', points: [] };
  const maxIndex = Math.max(series.length - 1, 1);
  const xFor = (index) => padding + (index / maxIndex) * (width - padding * 2);
  const yFor = (value) => height - padding - ((value - 1) / 4) * (height - padding * 2);
  const path = valid.map((item, idx) => `${idx === 0 ? 'M' : 'L'} ${xFor(item.index).toFixed(2)} ${yFor(item.value).toFixed(2)}`).join(' ');
  const area = valid.length ? `${path} L ${xFor(valid[valid.length - 1].index).toFixed(2)} ${(height - padding).toFixed(2)} L ${xFor(valid[0].index).toFixed(2)} ${(height - padding).toFixed(2)} Z` : '';
  const points = valid.map((item) => ({ x: xFor(item.index), y: yFor(item.value), value: item.value, date: item.date }));
  return { path, area, points };
}

function renderTrendChart(entries) {
  const width = 760;
  const height = 290;
  const padding = 28;
  const moodSeries = buildSeries(entries, 'mood');
  const energySeries = buildSeries(entries, 'energy');
  const stressSeries = buildSeries(entries, 'stress');
  const config = [
    { key: 'mood', label: 'Настроение', color: '#8d76dd', series: moodSeries },
    { key: 'energy', label: 'Энергия', color: '#64b7c8', series: energySeries },
    { key: 'stress', label: 'Стресс', color: '#f08aae', series: stressSeries }
  ];
  const lines = config.map((item) => ({ ...item, ...buildLinePath(item.series, width, height, padding) }));
  const dates = moodSeries.map((item) => item.date);
  const gridLines = [1, 2, 3, 4, 5].map((value) => {
    const y = height - padding - ((value - 1) / 4) * (height - padding * 2);
    return `<line class="chart-grid-line" x1="${padding}" y1="${y}" x2="${width - padding}" y2="${y}"></line><text class="chart-axis-label" x="4" y="${y + 4}">${value}</text>`;
  }).join('');
  const labels = dates.map((date, index) => {
    const x = padding + (index / Math.max(dates.length - 1, 1)) * (width - padding * 2);
    const short = date.split(',')[0].replace(/\s\d{4}\s?г?\.?/, '').trim();
    return `<text class="chart-axis-label" x="${x}" y="${height - 4}" text-anchor="middle">${esc(short)}</text>`;
  }).join('');

  return `
    <div class="chart-shell animate-fade">
      <div class="chart-header">
        <div>
          <strong>Последние записи</strong>
          <p class="mini-note">Линии показывают, как менялись настроение, энергия и стресс по последним 10 отметкам.</p>
        </div>
        <div class="chart-legend">
          ${config.map((item) => `<span class="legend-pill"><span class="legend-dot" style="background:${item.color}"></span>${item.label}</span>`).join('')}
        </div>
      </div>
      <div class="chart-wrap">
        <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="График динамики самочувствия">
          ${gridLines}
          ${lines.map((line) => line.area ? `<path class="chart-area" d="${line.area}" fill="${line.color}"></path>` : '').join('')}
          ${lines.map((line) => line.path ? `<path class="chart-line animate-line" d="${line.path}" stroke="${line.color}"></path>` : '').join('')}
          ${lines.map((line) => line.points.map((point) => `<circle class="chart-point animate-fade delay-2" cx="${point.x}" cy="${point.y}" r="5" fill="${line.color}"><title>${line.label}: ${point.value}/5 · ${esc(point.date)}</title></circle>`).join('')).join('')}
          ${labels}
        </svg>
      </div>
      <p class="chart-note">Если ты отмечаешь только одну шкалу без текста, график всё равно будет полезен. Сайт не обижается на краткость.</p>
    </div>`;
}

function inferInsights(entries, results) {
  const latest = entries[0] || null;
  const avgMood = average(entries.map((entry) => entry.mood));
  const avgEnergy = average(entries.map((entry) => entry.energy));
  const avgStress = average(entries.map((entry) => entry.stress));
  const feelingCounter = {};
  entries.forEach((entry) => (entry.feelings || []).forEach((feeling) => {
    feelingCounter[feeling] = (feelingCounter[feeling] || 0) + 1;
  }));
  const topFeelings = Object.entries(feelingCounter).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const latestResult = results[0];
  const cards = [];
  const recommendations = [];

  if (avgStress !== null && avgStress >= 3.7) {
    cards.push({ title: 'Похоже, стресс держится высоко', text: 'По трекеру напряжение у тебя сейчас выше среднего. Здесь полезнее не героизм, а уменьшение нагрузки и очень простые действия.' });
    recommendations.push('На этой неделе полезнее снижать перегруз, чем пытаться всё компенсировать рывком.');
  }
  if (avgEnergy !== null && avgEnergy <= 2.4) {
    cards.push({ title: 'Энергии маловато', text: 'Похоже, ты чаще держишься на остатках. Это не лучший момент требовать от себя идеальной продуктивности.' });
    recommendations.push('Выбери один день без попытки наверстать всё сразу. Нервной системе обычно нравится не подвиг, а передышка.');
  }
  if (avgMood !== null && avgMood <= 2.4) {
    cards.push({ title: 'Настроение просело', text: 'По динамике видно, что опора сейчас слабее. Стоит смотреть не только на задачи, но и на среду, после которой становится тяжелее.' });
    recommendations.push('Оставь одну короткую запись о том, после чего стало тяжелее. Иногда этого уже хватает, чтобы увидеть повторяющийся источник нагрузки.');
  }
  if (topFeelings.length) {
    cards.push({ title: 'Чаще всего рядом', text: `В последних записях чаще повторяются: ${topFeelings.map(([name]) => name).join(', ')}.` });
  }
  if (latestResult?.type || latestResult?.category) {
    cards.push({ title: 'Тесты тоже дают сигнал', text: `Последний заметный акцент в тестах: ${latestResult.type || latestResult.category}. Это не приговор, а скорее текущая привычная реакция.` });
  }
  if (latest?.note) {
    cards.push({ title: 'В последних заметках есть материал', text: `Последняя запись звучит так: “${latest.note.slice(0, 110)}${latest.note.length > 110 ? '…' : ''}”. Иногда этого уже достаточно, чтобы увидеть повторяющуюся тему.` });
  }
  if (latestResult?.testId === 'big5' && latestResult.scores?.neuroticism >= 65) {
    cards.push({ title: 'Тревожность сейчас заметнее', text: 'По последнему профилю личности чувствительность к стрессу выглядит высокой. Это не ярлык, а сигнал строить день вокруг опоры, а не вокруг самодавления.' });
    recommendations.push('Если тревога резко поднимается, сначала выдохни дольше, чем вдохнула, и вернись к одному проверяемому факту.');
    recommendations.push('Если тревога мешает спать, есть, работать или общаться долгое время, подключай живую профессиональную помощь. Сайт всё-таки не волшебник.');
  }
  if (latestResult?.testId === 'stress' && latestResult.type === 'Чувствительный') {
    recommendations.push('Снизь входящий шум хотя бы на полчаса: уведомления, новости, переписки. Тревога редко становится тише от дополнительного шума.');
  }

  if (!cards.length) {
    cards.push({ title: 'Пока слишком мало данных', text: 'Сохрани пару трекеров или один результат теста, и здесь появится более внятный разбор.' });
  }
  if (!recommendations.length) {
    recommendations.push('Сохрани хотя бы один трекер или пройди тест. Тогда советы станут не общими, а твоими.');
  }

  const main = cards[0];
  const actions = [];
  if (avgStress !== null && avgStress >= 3.7) actions.push('снизить интенсивность на один шаг хотя бы на ближайшие два дня');
  if (avgEnergy !== null && avgEnergy <= 2.4) actions.push('не планировать на вечер задачи, которые требуют включённости');
  if (avgMood !== null && avgMood <= 2.4) actions.push('отметить одну ситуацию, после которой стало особенно тяжелее');
  if (topFeelings.some(([name]) => ['тревога', 'растерянность'].includes(name))) actions.push('сделать короткую запись без анализа, просто что именно сейчас тревожит');
  if (!actions.length) actions.push('продолжать отмечать состояние, даже если это только один показатель без текста');

  return { main, cards: cards.slice(1, 4), actions, topFeelings, recommendations: recommendations.slice(0, 4) };
}

function renderInsights(entries, results) {
  const wrap = document.getElementById('profile-insights');
  const recommendationsNode = document.getElementById('profile-recommendations');
  if (!wrap) return;
  if (!entries.length && !results.length) {
    wrap.innerHTML = '<div class="insight-empty">Пока анализировать почти нечего. Добавь хотя бы один трекер или один тест, и здесь появится разбор.</div>';
    if (recommendationsNode) recommendationsNode.innerHTML = '';
    return;
  }
  const data = inferInsights(entries, results);
  wrap.innerHTML = `
    <div class="insights-grid">
      <section class="insight-main animate-fade">
        <span class="tag">Главный фокус</span>
        <h3 style="margin-top:14px;">${esc(data.main.title)}</h3>
        <p style="margin-top:10px;">${esc(data.main.text)}</p>
        <div class="tag-row">
          ${data.topFeelings.map(([name, count]) => `<span class="tag">${esc(name)} · ${count}</span>`).join('')}
        </div>
      </section>
      <div class="insight-list">
        ${data.cards.map((card, index) => `<article class="insight-item animate-fade delay-${Math.min(index + 1, 4)}"><strong>${esc(card.title)}</strong><p>${esc(card.text)}</p></article>`).join('')}
        <article class="insight-item animate-fade delay-3"><strong>Что можно попробовать сейчас</strong><ul class="plain-list">${data.actions.map((item) => `<li>${esc(item)}</li>`).join('')}</ul></article>
      </div>
    </div>`;

  if (recommendationsNode) {
    recommendationsNode.innerHTML = data.recommendations.map((item, index) => `
      <div class="recommend-card glass animate-fade delay-${Math.min(index + 1, 3)}">
        <span class="tag">Совет ${index + 1}</span>
        <p>${esc(item)}</p>
      </div>`).join('');
  }
}

function renderProfilePage() {
  const root = document.getElementById('profile-page-root');
  if (!root) return;
  const profile = window.VnutriApp.getProfile();
  const status = document.getElementById('profile-status-text');
  const access = document.getElementById('profile-access-text');
  const detailsWrap = document.getElementById('profile-details');
  const historyWrap = document.getElementById('test-history');
  const detailWrap = document.getElementById('selected-result');
  const dynamicsWrap = document.getElementById('profile-dynamics');

  if (!profile) {
    status.textContent = 'Сейчас ты как гость.';
    access.textContent = 'Без профиля можно пользоваться сайтом, но подробная расшифровка тестов и накопленная динамика не сохраняются как личная история.';
  } else if (profile.mode === 'anonymous') {
    status.textContent = `Активен анонимный режим: ${profile.name || 'Аноним'}.`;
    access.textContent = 'Анонимный режим сохраняет базовые записи и результаты только локально, но детальную расшифровку профиля не показывает.';
  } else {
    status.textContent = `Активен локальный профиль: ${profile.name}.`;
    access.textContent = 'Подробная расшифровка тестов, история результатов и динамика дневника доступны только здесь.';
  }

  detailsWrap.innerHTML = profile
    ? `<div class="detail-row"><span class="tag">${profile.mode === 'account' ? 'Авторизован' : 'Анонимно'}</span>${profile.email ? `<span class="mini-note">${esc(profile.email)}</span>` : ''}</div>`
    : '<span class="tag">Гость</span>';

  const results = window.VnutriApp.getTestResults();
  historyWrap.innerHTML = '';
  if (!results.length) {
    historyWrap.innerHTML = '<div class="empty-state">Пока нет сохранённых результатов. Пройди хотя бы один тест, и профиль перестанет быть таким молчаливым.</div>';
  } else {
    results.forEach((result, index) => {
      const item = document.createElement('div');
      item.className = 'result-item' + (index === 0 ? ' active' : '');
      item.innerHTML = `<button type="button" data-result-id="${result.id}"><strong>${esc(result.testTitle)}</strong><div class="mini-note">${window.VnutriApp.formatDate(result.createdAt)} • ${esc(result.type || result.category)}</div><p>${esc(result.shortSummary || result.summary)}</p></button>`;
      historyWrap.appendChild(item);
    });
  }

  function renderSelected(resultId) {
    const result = results.find((item) => item.id === resultId) || results[0];
    if (!result) {
      detailWrap.innerHTML = '<div class="empty-state">Здесь появится подробная карточка результата.</div>';
      return;
    }
    historyWrap.querySelectorAll('.result-item').forEach((item) => {
      item.classList.toggle('active', item.querySelector('button')?.dataset.resultId === result.id);
    });

    const detailedAccess = !!profile && profile.mode === 'account';
    let extra = '';
    if (detailedAccess) {
      if (result.scores) {
        extra += `<div class="bars">${Object.entries(result.scores).map(([key, value]) => {
          const labels = {
            openness: 'Открытость новому',
            conscientiousness: 'Организованность',
            extraversion: 'Социальная энергия',
            agreeableness: 'Доброжелательность',
            neuroticism: 'Чувствительность к стрессу'
          };
          return `<div class="bar-row"><strong>${labels[key] || key}</strong><div class="bar-track"><div class="bar-fill" style="width:${value}%"></div></div><span>${value}%</span></div>`;
        }).join('')}</div>`;
      }
      if (result.detailBlocks?.length) {
        extra += `<ul class="plain-list">${result.detailBlocks.map((block) => `<li><strong>${esc(block.label)}:</strong> ${esc(block.description)}</li>`).join('')}</ul>`;
      }
    } else {
      extra += '<div class="result-lock">Подробная расшифровка скрыта. Она доступна только в обычном локальном профиле, не в анонимном режиме.</div>';
    }

    detailWrap.innerHTML = `
      <h3>${esc(result.testTitle)}</h3>
      <p class="result-type-line"><span class="tag">${esc(result.type || result.category)}</span><span class="mini-note">${window.VnutriApp.formatDate(result.createdAt)}</span></p>
      <p>${esc(result.summary)}</p>
      <ul class="plain-list" style="margin-top:16px;">${(result.tips || []).map((tip) => `<li>${esc(tip)}</li>`).join('')}</ul>
      <div style="margin-top:18px;">${detailedAccess ? `<p>${esc(result.detailedSummary || '')}</p>` : ''}${extra}</div>
    `;
  }

  historyWrap.querySelectorAll('button[data-result-id]').forEach((button) => {
    button.addEventListener('click', () => renderSelected(button.dataset.resultId));
  });
  renderSelected(results[0]?.id);

  const entries = window.VnutriApp.getDiaryEntries();
  if (!entries.length) {
    dynamicsWrap.innerHTML = '<div class="empty-state">Пока нет данных дневника. Можно не писать длинные заметки каждый день: короткий трекер тоже считается.</div>';
  } else {
    const avgMood = average(entries.map((entry) => entry.mood));
    const avgEnergy = average(entries.map((entry) => entry.energy));
    const avgStress = average(entries.map((entry) => entry.stress));
    const feelingCounter = {};
    entries.forEach((entry) => (entry.feelings || []).forEach((feeling) => {
      feelingCounter[feeling] = (feelingCounter[feeling] || 0) + 1;
    }));
    const topFeelings = Object.entries(feelingCounter).sort((a, b) => b[1] - a[1]).slice(0, 5);

    dynamicsWrap.innerHTML = `
      <div class="dynamics-shell">
        <div class="stats-grid">
          <div class="stat-box animate-fade"><strong>${entries.length}</strong><span class="mini-note">записей и трекеров</span></div>
          <div class="stat-box animate-fade delay-1"><strong>${avgMood ?? '—'}</strong><span class="mini-note">среднее настроение / 5</span></div>
          <div class="stat-box animate-fade delay-2"><strong>${avgEnergy ?? '—'}</strong><span class="mini-note">средняя энергия / 5</span></div>
          <div class="stat-box animate-fade delay-3"><strong>${avgStress ?? '—'}</strong><span class="mini-note">средний стресс / 5</span></div>
        </div>
        ${renderTrendChart(entries)}
        ${topFeelings.length ? `<div class="bars animate-fade delay-4">${topFeelings.map(([feeling, count]) => `<div class="bar-row"><strong>${esc(feeling)}</strong><div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, count * 18)}%"></div></div><span>${count}</span></div>`).join('')}</div>` : '<p class="mini-note" style="margin-top:18px;">Пока у записей нет тегов чувств, только числовой трекер.</p>'}
      </div>`;
  }

  renderInsights(entries, results);
}

document.addEventListener('DOMContentLoaded', renderProfilePage);
window.addEventListener('profilechange', renderProfilePage);
window.addEventListener('diarychange', renderProfilePage);
