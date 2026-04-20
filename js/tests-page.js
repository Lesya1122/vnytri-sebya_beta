function setupTestsCatalog() {
  const cards = document.querySelectorAll('[data-test-card]');
  if (!cards.length) return;
  const results = window.VnutriApp.getTestResults();
  cards.forEach((card) => {
    const testId = card.getAttribute('data-test-id');
    const latest = results.find((item) => item.testId === testId);
    if (!latest) return;
    const chip = card.querySelector('[data-retake-chip]');
    const link = card.querySelector('[data-test-link]');
    const note = card.querySelector('[data-test-card-note]');
    if (chip) {
      chip.classList.remove('hidden');
      chip.textContent = `Есть результат · ${window.VnutriApp.formatDate(latest.createdAt)}`;
    }
    if (link) link.textContent = 'Пройти заново';
    if (note) note.textContent = 'Если пройдёшь ещё раз, в профиле обновится текущая картина. История прохождений сохранится.';
  });
}

document.addEventListener('DOMContentLoaded', setupTestsCatalog);
