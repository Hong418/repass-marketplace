/**
 * [共同骨架] 前端 SPA 進入點
 * 隨著各組員 PR 合併，請陸續取消下方 import 註解並替換 renderSkeletonStatus()。
 */
import { appState, registerNavigator } from './state.js';
import { escapeHtml } from './utils.js';

// ========== 待各組員透過 PR 解除註解 ==========
import { apiRequest, TOKEN_KEY } from './api.js';
import { renderHeader, openAuthModal } from './auth.js';
import { renderProfile } from './profile.js';
// [組員 B] import { renderHome } from './home.js';
// [組員 B] import { renderItemForm } from './itemForm.js';
// =============================================

async function restoreSession() {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) {
    appState.currentUser = null;
    return;
  }
  try {
    const data = await apiRequest('/api/users/me');
    appState.currentUser = data.user;
  } catch {
    localStorage.removeItem(TOKEN_KEY);
    appState.currentUser = null;
  }
}

async function renderSkeletonStatus() {
  const app = document.getElementById('app');
  let healthText = '連線檢查中...';
  let isOk = false;

  try {
    const res = await fetch('/api/health');
    const data = await res.json();
    isOk = res.ok && data.dbConnected;
    healthText = isOk
      ? `✓ ${data.message}（資料庫：${data.dbName}）`
      : `✕ ${data.message || '伺服器回應異常'}`;
  } catch {
    healthText = '✕ 無法連線後端，請確認已於 backend/ 執行 npm run dev';
  }

  app.innerHTML = `
    <section class="skeleton-card">
      <h1>RE:PASS 專案共同骨架已就緒</h1>
      <p>這是推上 <code>main</code> 的初始地基。三位組員確認本機都能看到此畫面後，即可各自切出 <code>feature/...</code> 分支並透過 PR 補上功能模組。</p>
      <div class="status-pill ${isOk ? 'status-ok' : 'status-err'}">${escapeHtml(healthText)}</div>
    </section>

    <div class="module-grid">
      <div class="module-box">
        <h3>組員 A：會員與個人中心</h3>
        <p>負責註冊/登入、JWT 驗證、收藏功能與個人主頁。</p>
        <code>User.js / authMiddleware.js / authRoutes.js / userRoutes.js / api.js / auth.js / profile.js</code>
      </div>
      <div class="module-box">
        <h3>組員 B：市集首頁與商品 CRUD</h3>
        <p>負責首頁列表、三類專屬卡片、篩選搜尋與門票防黃牛表單。</p>
        <code>Item.js / itemRoutes.js / style.css / home.js / itemForm.js</code>
      </div>
      <div class="module-box">
        <h3>組員 C：詳情、留言與部署</h3>
        <p>負責商品詳情頁、狀態切換、留言問答、種子資料與 Render 上線。</p>
        <code>Comment.js / commentRoutes.js / itemDetail.js / comments.js / seed.js / README.md</code>
      </div>
    </div>
  `;
}

async function navigate(view, param = null) {
  appState.view = view;
  appState.editItemId = view === 'edit' ? param : null;
  renderHeader();

  if (view === 'profile') {
    await renderProfile();
    return;
  }

  await renderSkeletonStatus();
}

registerNavigator(navigate);
document.getElementById('brand-home').addEventListener('click', () => navigate('home'));

// 把原本單獨一行的 renderSkeletonStatus(); 改成下面這段
(async () => {
  await restoreSession();
  renderHeader();
  await renderSkeletonStatus();
})();
