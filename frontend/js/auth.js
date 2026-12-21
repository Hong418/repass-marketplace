import { apiRequest, setToken } from './api.js';
import { appState, navigate } from './state.js';
import { escapeHtml, showToast } from './utils.js';

export function renderHeader() {
  const nav = document.getElementById('nav-links');
  if (!nav) return;

  if (appState.currentUser) {
    nav.innerHTML = `
      <span class="nav-user">你好，${escapeHtml(appState.currentUser.nickname)}</span>
      <button type="button" class="btn btn-outline" id="nav-home-btn">市集首頁</button>
      <button type="button" class="btn btn-outline" id="nav-profile-btn">個人中心</button>
      <button type="button" class="btn btn-primary" id="nav-logout-btn">登出</button>
    `;

    document.getElementById('nav-home-btn')?.addEventListener('click', () => {
      navigate('home');
    });
    document.getElementById('nav-profile-btn')?.addEventListener('click', () => {
      navigate('profile');
    });
    document.getElementById('nav-logout-btn')?.addEventListener('click', () => {
      handleLogout();
    });
  } else {
    nav.innerHTML = `
      <button type="button" class="btn btn-outline" id="nav-home-btn">市集首頁</button>
      <button type="button" class="btn btn-outline" id="nav-login-btn">登入</button>
      <button type="button" class="btn btn-primary" id="nav-register-btn">註冊</button>
    `;

    document.getElementById('nav-home-btn')?.addEventListener('click', () => {
      navigate('home');
    });
    document.getElementById('nav-login-btn')?.addEventListener('click', () => {
      openAuthModal('login');
    });
    document.getElementById('nav-register-btn')?.addEventListener('click', () => {
      openAuthModal('register');
    });
  }
}

export function handleLogout() {
  setToken(null);
  appState.currentUser = null;
  renderHeader();
  showToast('已登出帳號');
  navigate('home');
}

export function closeAuthModal() {
  const backdrop = document.getElementById('auth-modal-backdrop');
  const content = document.getElementById('auth-modal-content');
  if (backdrop) {
    backdrop.classList.remove('open');
    backdrop.setAttribute('aria-hidden', 'true');
  }
  if (content) content.innerHTML = '';
}

export function openAuthModal(defaultMode = 'login') {
  const backdrop = document.getElementById('auth-modal-backdrop');
  const content = document.getElementById('auth-modal-content');
  if (!backdrop || !content) return;

  let mode = defaultMode; // 'login' | 'register'

  const renderModal = () => {
    const isRegister = mode === 'register';
    content.innerHTML = `
      <div class="modal-header">
        <h2>${isRegister ? '註冊 RE:PASS 帳號' : '會員登入'}</h2>
        <button type="button" class="btn-close" id="auth-modal-close" aria-label="關閉">×</button>
      </div>
      <form id="auth-form" class="auth-form">
        ${
          isRegister
            ? `
          <label class="form-field">
            <span>暱稱</span>
            <input type="text" name="nickname" required maxlength="30" placeholder="例如：林安可" />
          </label>
          <label class="form-field">
            <span>Email</span>
            <input type="email" name="email" required placeholder="lin@repass.tw" />
          </label>
        `
            : ''
        }
        ${
          !isRegister
          ?`
          <label class="form-field">
            <span>Email 或暱稱</span>
            <input type="text" name="identifier" required placeholder="lin@repass.tw 或林安可" />
          </label>
        `
            : ''
        }

        <label class="form-field">
          <span>密碼</span>
          <input type="password" name="password" required minlength="6" placeholder="至少 6 個字元" />
        </label>
        <p class="form-error" id="auth-error" hidden></p>
        <button type="submit" class="btn btn-primary btn-block">
          ${isRegister ? '立即註冊' : '登入'}
        </button>
      </form>
      <div class="auth-switch">
        ${
          isRegister
            ? '已經有帳號了？ <button type="button" class="btn-link" id="auth-switch-btn">前往登入</button>'
            : '還沒有帳號嗎？ <button type="button" class="btn-link" id="auth-switch-btn">立即註冊</button>'
        }
      </div>
    `;

    document.getElementById('auth-modal-close')?.addEventListener('click', closeAuthModal);
    document.getElementById('auth-switch-btn')?.addEventListener('click', () => {
      mode = isRegister ? 'login' : 'register';
      renderModal();
    });

    document.getElementById('auth-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      const errEl = document.getElementById('auth-error');
      const submitBtn = form.querySelector('button[type="submit"]');

      errEl.hidden = true;
      submitBtn.disabled = true;

      const payload = {
        password: form.password.value,
      };
      if (isRegister) {
        payload.email = form.email.value.trim();
        payload.nickname = form.nickname.value.trim();
      }
      if(!isRegister){
        payload.identifier =  form.identifier.value.trim();
      }

      try {
        const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
        const data = await apiRequest(endpoint, {
          method: 'POST',
          body: JSON.stringify(payload),
        });

        setToken(data.token);
        appState.currentUser = data.user;
        closeAuthModal();
        renderHeader();
        showToast(isRegister ? `歡迎加入，${data.user.nickname}！` : `歡迎回來，${data.user.nickname}！`);
        navigate(appState.view === 'profile' ? 'profile' : 'home');
      } catch (err) {
        errEl.textContent = err.message;
        errEl.hidden = false;
      } finally {
        submitBtn.disabled = false;
      }
    });
  };

  renderModal();
  backdrop.classList.add('open');
  backdrop.setAttribute('aria-hidden', 'false');

  // 點擊背景遮罩關閉 Modal
  backdrop.onclick = (e) => {
    if (e.target === backdrop) closeAuthModal();
  };
}