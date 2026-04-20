function getPreviousResultForTest(testId) {
  return window.VnutriApp.getTestResults().find((item) => item.testId === testId) || null;
}

function getCurrentTest() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id') || 'stress';
  return window.TESTS_DATA[id] || window.TESTS_DATA.stress;
}

function getPendingKey() {
  const profileId = window.VnutriApp.getProfileId();
  return `vnutriPendingResult:${profileId}`;
}

function buildAnswerButton(text, selected, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'answer-option' + (selected ? ' selected' : '');
  button.textContent = text;
  button.addEventListener('click', onClick);
  return button;
}

function buildScaleButton(text, help, selected, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'scale-option' + (selected ? ' selected' : '');
  button.innerHTML = `${text}<small>${help}</small>`;
  button.addEventListener('click', onClick);
  return button;
}

function setupTestPage() {
  const root = document.getElementById('test-root');
  if (!root) return;

  const test = getCurrentTest();
  document.querySelectorAll('[data-test-title]').forEach((node) => node.textContent = test.title);
  document.querySelectorAll('[data-test-description]').forEach((node) => node.textContent = test.description);
  document.querySelectorAll('[data-test-hint]').forEach((node) => node.textContent = test.summaryHint);
  document.getElementById('test-category').textContent = test.category;

  const questionIndex = document.getElementById('question-index');
  const questionTitle = document.getElementById('question-title');
  const questionHelp = document.getElementById('question-help');
  const answersNode = document.getElementById('answers');
  const progressBar = document.getElementById('progress-bar');
  const prevBtn = document.getElementById('prev-btn');
  const nextBtn = document.getElementById('next-btn');

  const state = { index: 0, answers: new Array(test.questions.length).fill(null) };
  const previousResult = getPreviousResultForTest(test.id);
  const repeatWarning = document.getElementById('repeat-warning');
  if (repeatWarning && previousResult) {
    repeatWarning.classList.remove('hidden');
    repeatWarning.innerHTML = `<strong>Ты уже проходила этот тест.</strong><span>Последний результат был сохранён ${window.VnutriApp.formatDate(previousResult.createdAt)}. Если пройти тест заново, текущая картина в профиле обновится, а прошлый результат останется в истории.</span>`;
  }

  function renderQuestion() {
    const question = test.questions[state.index];
    questionIndex.textContent = `${state.index + 1} / ${test.questions.length}`;
    questionTitle.textContent = question.text;
    questionHelp.textContent = test.id === 'big5' ? 'Выбери вариант, который чаще всего про тебя.' : 'Выбери вариант, который ближе тебе сейчас.';
    progressBar.style.width = `${((state.index + 1) / test.questions.length) * 100}%`;
    answersNode.innerHTML = '';

    if (test.id === 'big5') {
      test.scaleLabels.forEach((label, index) => {
        const value = index + 1;
        const button = buildScaleButton(String(value), label, state.answers[state.index] === value, () => {
          state.answers[state.index] = value;
          renderQuestion();
        });
        answersNode.appendChild(button);
      });
      answersNode.className = 'answer-scale';
    } else {
      question.options.forEach((option, optionIndex) => {
        const button = buildAnswerButton(option.text, state.answers[state.index] === optionIndex, () => {
          state.answers[state.index] = optionIndex;
          renderQuestion();
        });
        answersNode.appendChild(button);
      });
      answersNode.className = 'answer-list';
    }

    prevBtn.disabled = state.index === 0;
    nextBtn.textContent = state.index === test.questions.length - 1 ? 'Показать результат' : 'Дальше';
  }

  prevBtn.addEventListener('click', () => {
    if (state.index > 0) {
      state.index -= 1;
      renderQuestion();
    }
  });

  nextBtn.addEventListener('click', () => {
    if (state.answers[state.index] === null) {
      alert('Сначала выбери вариант ответа. Иначе тест начнёт угадывать, а это уже опасный стиль мышления.');
      return;
    }
    if (state.index < test.questions.length - 1) {
      state.index += 1;
      renderQuestion();
      return;
    }

    if (previousResult && !window.confirm('Ты уже проходила этот тест. Новый результат обновит текущую картину в профиле, хотя история сохранится. Продолжить?')) {
      return;
    }

    const result = test.computeResult(state.answers);
    const payload = {
      id: `${test.id}-${Date.now()}`,
      testId: test.id,
      testTitle: test.title,
      createdAt: new Date().toISOString(),
      category: test.category,
      ...result
    };
    localStorage.setItem(getPendingKey(), JSON.stringify(payload));
    window.VnutriApp.saveTestResult(payload);
    window.location.href = `result.html?id=${encodeURIComponent(test.id)}`;
  });

  renderQuestion();
}

function setupResultPage() {
  const titleNode = document.getElementById('result-title');
  if (!titleNode) return;
  const profile = window.VnutriApp.getProfile();
  const typeNode = document.getElementById('result-type');
  const bodyNode = document.getElementById('result-body');
  const tipsNode = document.getElementById('result-tips');
  const detailNode = document.getElementById('result-detail');
  const lockNode = document.getElementById('result-lock');
  const scoresNode = document.getElementById('result-scores');
  const specialAdviceNode = document.getElementById('result-special-advice');

  const raw = localStorage.getItem(getPendingKey());
  if (!raw) {
    titleNode.textContent = 'Сначала пройди тест';
    typeNode.textContent = '—';
    bodyNode.textContent = 'Когда пройдёшь тест, здесь появится результат. Само по себе тут ничего не магичится.';
    tipsNode.innerHTML = '<li><a class="text-link" href="tests.html">Перейти к тестам</a></li>';
    if (detailNode) detailNode.textContent = 'Подробная расшифровка появится после реального результата.';
    return;
  }

  const result = JSON.parse(raw);
  if (specialAdviceNode) specialAdviceNode.classList.add('hidden');
  titleNode.textContent = result.title;
  document.getElementById('result-subtitle').textContent = `${result.testTitle} • ${result.shortSummary || result.summary}`;
  typeNode.textContent = result.type || result.category || 'Результат';
  bodyNode.textContent = result.summary;
  tipsNode.innerHTML = '';
  result.tips.forEach((tip) => {
    const li = document.createElement('li');
    li.textContent = tip;
    tipsNode.appendChild(li);
  });

  const canSeeDetails = !!profile && profile.mode === 'account';
  if (!canSeeDetails) {
    detailNode.textContent = 'Подробная расшифровка, динамика и сохранённые результаты доступны только в локальном профиле.';
    lockNode.classList.remove('hidden');
  } else {
    detailNode.textContent = result.detailedSummary || 'Подробная расшифровка пока не заполнена.';
    lockNode.classList.add('hidden');
  }

  if (specialAdviceNode) {
    let extraAdvice = '';
    if (result.testId === 'big5' && result.scores && result.scores.neuroticism >= 65) {
      extraAdvice = `<h3>Если тревожность сейчас выражена сильнее</h3><ul class="plain-list"><li>Сначала снизь телесное напряжение: выдох длиннее вдоха, вода, короткая прогулка.</li><li>Не решай всё сразу. Выпиши один конкретный страх и одну проверяемую мысль вместо катастрофического сценария.</li><li>Если тревога держится долго и мешает спать, работать или есть, это уже повод обратиться за живой профессиональной поддержкой, а не спорить с собой в одиночку.</li></ul>`;
    }
    if (result.testId === 'stress' && result.type === 'Чувствительный') {
      extraAdvice = `<h3>Что может помочь при высокой внутренней тревоге</h3><ul class="plain-list"><li>Уменьшить входящий шум хотя бы на полчаса: уведомления, переписки, новости.</li><li>Вернуться к фактам: что уже произошло, а что ты только прогнозируешь.</li><li>После теста отметь в дневнике настроение, стресс и одно чувство. Так тревога перестаёт быть сплошным облаком.</li></ul>`;
    }
    if (extraAdvice) {
      specialAdviceNode.classList.remove('hidden');
      specialAdviceNode.innerHTML = extraAdvice;
    }
  }

  if (scoresNode) {
    scoresNode.innerHTML = '';
    if (result.scores && canSeeDetails) {
      Object.entries(result.scores).forEach(([key, value]) => {
        const labels = {
          openness: 'Открытость новому',
          conscientiousness: 'Организованность',
          extraversion: 'Социальная энергия',
          agreeableness: 'Доброжелательность',
          neuroticism: 'Чувствительность к стрессу'
        };
        const row = document.createElement('div');
        row.className = 'bar-row';
        row.innerHTML = `<strong>${labels[key] || key}</strong><div class="bar-track"><div class="bar-fill" style="width:${value}%"></div></div><span>${value}%</span>`;
        scoresNode.appendChild(row);
      });
    } else {
      scoresNode.innerHTML = '<p class="mini-note">Подробные шкалы показываются только в авторизованном профиле.</p>';
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  setupTestPage();
  setupResultPage();
});
