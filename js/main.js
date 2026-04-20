const AUTH_KEY = 'vnutriProfile';

function getProfile() {
  return JSON.parse(localStorage.getItem(AUTH_KEY) || 'null');
}
function saveProfile(profile) {
  localStorage.setItem(AUTH_KEY, JSON.stringify(profile));
}
function clearProfile() {
  localStorage.removeItem(AUTH_KEY);
}
function getProfileId() {
  const profile = getProfile();
  return profile?.id || 'guest';
}
function isDetailedAccess() {
  const profile = getProfile();
  return !!profile && profile.mode === 'account';
}
function getProfileLabel(profile = getProfile()) {
  if (!profile) return 'Гость';
  return profile.mode === 'anonymous' ? (profile.name || 'Аноним') : (profile.name || 'Профиль');
}
function getResultsKey(profileId = getProfileId()) {
  return `vnutriTestResults:${profileId}`;
}
function getDiaryKey(profileId = getProfileId()) {
  return `vnutriDiaryEntries:${profileId}`;
}
function getTestResults(profileId = getProfileId()) {
  return JSON.parse(localStorage.getItem(getResultsKey(profileId)) || '[]');
}
function saveTestResult(result, profileId = getProfileId()) {
  const list = getTestResults(profileId);
  list.unshift(result);
  localStorage.setItem(getResultsKey(profileId), JSON.stringify(list.slice(0, 20)));
}
function getDiaryEntries(profileId = getProfileId()) {
  return JSON.parse(localStorage.getItem(getDiaryKey(profileId)) || '[]');
}
function formatDate(value) {
  return new Date(value).toLocaleString('ru-RU', {
    day: '2-digit',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function buildHeaderEnhancements() {
  document.querySelectorAll('.nav-wrap').forEach((wrap) => {
    if (!wrap.querySelector('.nav-toggle')) {
      const toggle = document.createElement('button');
      toggle.className = 'nav-toggle';
      toggle.type = 'button';
      toggle.setAttribute('aria-label', 'Открыть меню');
      toggle.innerHTML = '<span></span>';
      const actions = wrap.querySelector('.nav-actions');
      wrap.insertBefore(toggle, actions || null);
      toggle.addEventListener('click', () => {
        document.body.classList.toggle('nav-open');
      });
    }
  });
  document.addEventListener('click', (event) => {
    const nav = document.querySelector('.main-nav');
    const toggle = document.querySelector('.nav-toggle');
    if (!nav || !toggle) return;
    if (window.innerWidth > 900) return;
    if (!document.body.classList.contains('nav-open')) return;
    if (nav.contains(event.target) || toggle.contains(event.target)) return;
    document.body.classList.remove('nav-open');
  });
}

function buildAuthModal() {
  if (document.getElementById('auth-modal')) return;
  const modal = document.createElement('div');
  modal.className = 'auth-modal';
  modal.id = 'auth-modal';
  modal.hidden = true;
  modal.innerHTML = `
    <div class="auth-backdrop" data-close-auth="true"></div>
    <div class="auth-dialog-wrap">
      <div class="auth-dialog glass" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button class="auth-close" type="button" aria-label="Закрыть" data-close-auth="true">×</button>
        <span class="kicker">Профиль</span>
        <h2 id="auth-title">Войти или остаться анонимно</h2>
        <p class="helper">Это локальная демо-авторизация. Для прототипа достаточно, а серверы и их капризы можно пока не приглашать.</p>
        <div class="auth-tabs">
          <button class="auth-tab active" type="button" data-auth-tab="account">Профиль</button>
          <button class="auth-tab" type="button" data-auth-tab="anonymous">Анонимно</button>
        </div>

        <form class="auth-panel active" data-auth-panel="account" id="account-auth-form">
          <label class="form-label" for="auth-name">Имя</label>
          <input class="input" id="auth-name" name="name" type="text" placeholder="Например, Олеся" required>
          <label class="form-label" for="auth-email">Email</label>
          <input class="input" id="auth-email" name="email" type="email" placeholder="name@example.com" required>
          <label class="form-label" for="auth-password">Пароль</label>
          <input class="input" id="auth-password" name="password" type="password" minlength="6" placeholder="Минимум 6 символов" required>
          <button class="btn btn-primary full-btn" type="submit">Сохранить профиль</button>
        </form>

        <form class="auth-panel" data-auth-panel="anonymous" id="anonymous-auth-form">
          <label class="form-label" for="anon-name">Как назвать анонимный профиль</label>
          <input class="input" id="anon-name" name="name" type="text" maxlength="30" placeholder="Можно оставить просто “Аноним”">
          <p class="mini-note">Анонимный режим подойдёт, если не хочешь сохранять подробную расшифровку тестов.</p>
          <button class="btn btn-secondary full-btn" type="submit">Продолжить анонимно</button>
        </form>
      </div>
    </div>`;
  document.body.appendChild(modal);
}

function switchAuthTab(tab) {
  document.querySelectorAll('.auth-tab').forEach((button) => {
    button.classList.toggle('active', button.dataset.authTab === tab);
  });
  document.querySelectorAll('.auth-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.dataset.authPanel === tab);
  });
}
function openAuthModal(tab = 'account') {
  const modal = document.getElementById('auth-modal');
  if (!modal) return;
  modal.hidden = false;
  document.body.classList.add('modal-open');
  switchAuthTab(tab);
}
function closeAuthModal() {
  const modal = document.getElementById('auth-modal');
  if (!modal) return;
  modal.hidden = true;
  document.body.classList.remove('modal-open');
}

function renderAuthControls() {
  const profile = getProfile();
  document.querySelectorAll('.nav-actions').forEach((slot) => {
    slot.innerHTML = '';
    if (profile) {
      const chip = document.createElement('span');
      chip.className = 'profile-chip';
      chip.textContent = profile.mode === 'account' ? 'Подробный профиль' : 'Анонимно';
      const link = document.createElement('a');
      link.href = 'profile.html';
      link.className = 'btn btn-secondary small-btn';
      link.textContent = getProfileLabel(profile);
      slot.append(chip, link);
    } else {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn btn-secondary small-btn';
      button.textContent = 'Войти';
      button.addEventListener('click', () => openAuthModal('account'));
      slot.append(button);
    }
  });
}

function setupAuthInteractions() {
  buildAuthModal();
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    if (target.matches('[data-close-auth="true"]')) closeAuthModal();
    if (target.matches('.auth-tab')) switchAuthTab(target.dataset.authTab || 'account');
    if (target.id === 'open-auth-modal') openAuthModal('account');
    if (target.id === 'switch-anonymous') openAuthModal('anonymous');
    if (target.id === 'logout-profile') {
      clearProfile();
      renderAuthControls();
      window.dispatchEvent(new Event('profilechange'));
    }
  });
  const accountForm = document.getElementById('account-auth-form');
  if (accountForm) {
    accountForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new FormData(accountForm);
      const name = String(data.get('name') || '').trim();
      const email = String(data.get('email') || '').trim();
      const password = String(data.get('password') || '').trim();
      if (!name || !email || password.length < 6) {
        alert('Нужно заполнить имя, email и пароль не короче 6 символов. Да, даже прототип любит минимальный порядок.');
        return;
      }
      saveProfile({ id: `account-${email.toLowerCase()}`, mode: 'account', name, email });
      accountForm.reset();
      renderAuthControls();
      closeAuthModal();
      window.dispatchEvent(new Event('profilechange'));
    });
  }
  const anonymousForm = document.getElementById('anonymous-auth-form');
  if (anonymousForm) {
    anonymousForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new FormData(anonymousForm);
      const rawName = String(data.get('name') || '').trim();
      const name = rawName || 'Аноним';
      saveProfile({ id: `anon-${Date.now()}`, mode: 'anonymous', name });
      anonymousForm.reset();
      renderAuthControls();
      closeAuthModal();
      window.dispatchEvent(new Event('profilechange'));
    });
  }
}

function renderProfileSummaryHero() {
  const node = document.getElementById('profile-summary-line');
  if (!node) return;
  const profile = getProfile();
  if (!profile) {
    node.textContent = 'Сейчас ты как гость. Можно остаться так или сохранить локальный профиль, чтобы видеть подробную расшифровку и свою динамику.';
    return;
  }
  if (profile.mode === 'anonymous') {
    node.textContent = `${getProfileLabel(profile)} в анонимном режиме. Основные функции доступны, но детальная расшифровка тестов скрыта.`;
    return;
  }
  node.textContent = `${getProfileLabel(profile)} вошла в локальный профиль. Подробные результаты тестов и динамика дневника доступны ниже.`;
}


function setupRevealAnimations() {
  const items = Array.from(document.querySelectorAll('.feature-card, .profile-card, .result-card, .test-card, .sidebar-card, .steps-card, .side-note'));
  items.forEach((item) => item.classList.add('reveal-card'));
  if (!('IntersectionObserver' in window)) {
    items.forEach((item) => item.classList.add('in-view'));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.14 });
  items.forEach((item) => observer.observe(item));
}

function renderCurrentYear() {
  document.querySelectorAll('.current-year').forEach((node) => {
    node.textContent = new Date().getFullYear();
  });
}

window.VnutriApp = {
  getProfile,
  saveProfile,
  clearProfile,
  getProfileId,
  isDetailedAccess,
  getTestResults,
  saveTestResult,
  getDiaryEntries,
  getDiaryKey,
  formatDate,
  openAuthModal,
  renderProfileSummaryHero
};

document.addEventListener('DOMContentLoaded', () => {
  buildHeaderEnhancements();
  buildAuthModal();
  setupAuthInteractions();
  renderAuthControls();
  renderCurrentYear();
  renderProfileSummaryHero();
  setupRevealAnimations();
});
