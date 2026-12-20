/** 個人中心頁面（基本資料、我的刊登、我的收藏）*/
import { apiRequest } from './api.js';
import { appState, navigate } from './state.js';
import { escapeHtml, showToast, formatTime } from './utils.js';
import { openAuthModal, handleLogout } from './auth.js';

export async function renderProfile() {
  const app = document.getElementById('app');
  if (!app) return;

  // 若尚未登入，提示並打開登入視窗
  if (!appState.currentUser) {
    app.innerHTML = `
      <section class="skeleton-card">
        <h2>請先登入</h2>
        <p>登入後即可查看你的個人資料、管理刊登商品與追蹤收藏清單。</p>
        <button type="button" class="btn btn-primary" id="profile-login-btn">立即登入</button>
      </section>
    `;
    document.getElementById('profile-login-btn')?.addEventListener('click', () => {
      openAuthModal('login');
    });
    return;
  }

  app.innerHTML = `<section class="skeleton-card"><p>正在載入個人中心...</p></section>`;

  try {
    const data = await apiRequest('/api/users/me');
    appState.currentUser = data.user;

    const { user, myItems = [], favorites = [] } = data;
    const activeTab = appState.profileTab || 'myItems';

    const renderItemCard = (item, isFavoriteTab = false) => {
      let ticketBadge = '';
      if (item.category === '演唱會門票') {
        if (Number(item.price) < Number(item.originalPrice)) {
          ticketBadge = '<span class="tag-verified">低於原價</span>';
        } else if (Number(item.price) === Number(item.originalPrice)) {
          ticketBadge = '<span class="tag-verified">原價讓票</span>';
        } else {
          ticketBadge =
            '<span class="tag" style="border-color:var(--accent);color:var(--accent);background:#FFF1EE;">高於原價</span>';
        }
      }

      return `
        <article class="profile-item-card" data-item-id="${escapeHtml(item._id)}" style="cursor:pointer;">
          <div class="profile-item-head">
            <span class="tag">${escapeHtml(item.category)}</span>
            <span class="status-badge">${escapeHtml(item.status || '販售中')}</span>
            ${ticketBadge}
          </div>
          <h3>${escapeHtml(item.title)}</h3>
          <p class="price">NT$ ${Number(item.price).toLocaleString()}</p>
          <p class="meta">
            原價 NT$ ${Number(item.originalPrice).toLocaleString()} ・
            ${escapeHtml(item.condition || '')} ・
            ${formatTime(item.createdAt)}
          </p>
          <div class="profile-item-actions">
            ${
              isFavoriteTab
                ? `
              <button
                type="button"
                class="btn btn-outline btn-unfav"
                data-item-id="${escapeHtml(item._id)}"
              >
                取消收藏
              </button>
            `
                : `
              <button
                type="button"
                class="btn btn-outline btn-edit"
                data-item-id="${escapeHtml(item._id)}"
              >
                編輯
              </button>
            `
            }
          </div>
        </article>
      `;
    };

    const listHtml =
      activeTab === 'favorites'
        ? favorites.length
          ? favorites.map((item) => renderItemCard(item, true)).join('')
          : '<p class="empty-hint">目前還沒有收藏任何商品。</p>'
        : myItems.length
        ? myItems.map((item) => renderItemCard(item, false)).join('')
        : '<p class="empty-hint">目前還沒有刊登任何商品。</p>';

    app.innerHTML = `
      <section class="profile-header skeleton-card">
        <div>
          <h1>${escapeHtml(user.nickname)}</h1>
          <p class="meta">${escapeHtml(user.email)} ・ 加入時間：${formatTime(user.createdAt)}</p>
        </div>
        <div class="profile-stats">
          <span>我的刊登：<strong>${myItems.length}</strong></span>
          <span>我的收藏：<strong>${favorites.length}</strong></span>
          <button type="button" class="btn btn-outline" id="profile-back-btn">回市集首頁</button>
        </div>
      </section>

      <div class="profile-tabs">
        <button
          type="button"
          class="tab-btn ${activeTab === 'myItems' ? 'active' : ''}"
          data-tab="myItems"
        >
          我的刊登 (${myItems.length})
        </button>
        <button
          type="button"
          class="tab-btn ${activeTab === 'favorites' ? 'active' : ''}"
          data-tab="favorites"
        >
          我的收藏 (${favorites.length})
        </button>
      </div>

      <section class="profile-list">
        ${listHtml}
      </section>
    `;

    // 綁定返回首頁
    document.getElementById('profile-back-btn')?.addEventListener('click', () => {
      navigate('home');
    });

    // 綁定分頁切換
    app.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        appState.profileTab = btn.dataset.tab;
        renderProfile();
      });
    });

    // 綁定點擊卡片開啟商品詳情 Modal
    app.querySelectorAll('.profile-item-card').forEach((card) => {
      card.addEventListener('click', () => {
        navigate('detail', card.dataset.itemId);
      });
    });

    // 綁定編輯按鈕（我的刊登）
    app.querySelectorAll('.btn-edit').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        navigate('edit', btn.dataset.itemId);
      });
    });

    // 綁定取消收藏按鈕
    app.querySelectorAll('.btn-unfav').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const itemId = btn.dataset.itemId;
        btn.disabled = true;
        try {
          const res = await apiRequest(`/api/users/favorites/${itemId}`, {
            method: 'POST',
          });
          showToast(res.message || '已更新收藏');
          await renderProfile();
        } catch (err) {
          showToast(err.message);
          btn.disabled = false;
        }
      });
    });
  } catch (err) {
    if (err.status === 401) {
      showToast('登入已過期，請重新登入');
      handleLogout();
      openAuthModal('login');
      return;
    }
    app.innerHTML = `
      <section class="skeleton-card">
        <p class="form-error">無法載入個人中心：${escapeHtml(err.message)}</p>
      </section>
    `;
  }
}