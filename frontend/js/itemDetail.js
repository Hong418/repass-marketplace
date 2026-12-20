/** 商品詳情Modal & 賣家交易狀態流轉控制 */

import { apiRequest } from './api.js';
import { appState, navigate } from './state.js';
import { escapeHtml, showToast, formatTime } from './utils.js';
import { openAuthModal } from './auth.js';
import { renderCommentsSection } from './comments.js';

function renderStatusBadge(status) {
  const safeStatus = escapeHtml(status || '販售中');
  return `<span class="badge status-badge">${safeStatus}</span>`;
}

function renderTicketPriceBadge(item) {
  if (item.category !== '演唱會門票') return '';
  if (Number(item.price) < Number(item.originalPrice)) {
    return '<span class="badge tag-verified">✓ 低於原價</span>';
  }
  if (Number(item.price) === Number(item.originalPrice)) {
    return '<span class="badge tag-verified">✓ 原價讓票</span>';
  }
  return '<span class="badge" style="color:var(--accent);border-color:var(--accent);">⚠ 高於原價</span>';
}

export async function openItemDetail(itemId) {
  const backdrop = document.getElementById('detail-modal-backdrop');
  const modal = document.getElementById('detail-modal-content');
  if (!backdrop || !modal) return;

  const closeModal = () => {
    backdrop.classList.remove('open');
    backdrop.setAttribute('aria-hidden', 'true');
  };

  modal.innerHTML = '<div class="empty-state">讀取商品詳情中...</div>';
  backdrop.classList.add('open');
  backdrop.setAttribute('aria-hidden', 'false');
  backdrop.onclick = (e) => {
    if (e.target === backdrop) closeModal();
  };

  let itemData;
  let commentsData;
  try {
    [itemData, commentsData] = await Promise.all([
      apiRequest(`/api/items/${itemId}`),
      apiRequest(`/api/items/${itemId}/comments`).catch(() => ({ comments: [] })),
    ]);
  } catch (err) {
    modal.innerHTML = `
      <div class="modal-header">
        <h2>無法讀取商品</h2>
        <button type="button" class="btn btn-sm" id="close-detail-modal">✕</button>
      </div>
      <div class="empty-state">${escapeHtml(err.message || '找不到商品')}</div>
    `;
    modal.querySelector('#close-detail-modal')?.addEventListener('click', closeModal);
    return;
  }

  const item = itemData.item || itemData;
  const comments = Array.isArray(commentsData) ? commentsData : commentsData.comments || [];
  const currentUser = appState.currentUser;
  const currentUserId = currentUser ? String(currentUser.id || currentUser._id) : null;
  const sellerIdStr = String(item.sellerId?._id || item.sellerId);
  const isSeller = Boolean(currentUserId && currentUserId === sellerIdStr);
  const isFav = Boolean(
    currentUser?.favorites?.some((f) => String(f?._id || f) === String(item._id))
  );

  modal.innerHTML = `
    <div class="modal-head modal-header">
      <div>
        <div class="card-badges" style="margin-bottom:8px;">
          <span class="badge tag">${escapeHtml(item.category)}</span>
          ${renderStatusBadge(item.status)}
          ${renderTicketPriceBadge(item)}
        </div>
        <h2 style="font-size:1.3rem;line-height:1.3;">${escapeHtml(item.title)}</h2>
      </div>
      <button type="button" class="btn btn-sm" id="close-detail-modal">✕</button>
    </div>

    <div class="detail-info-grid">
      <div>
        <div class="detail-label">售價 / 原價</div>
        <div class="detail-val">NT$${Number(item.price).toLocaleString()} <span class="price-orig">NT$${Number(item.originalPrice).toLocaleString()}</span></div>
      </div>
      <div>
        <div class="detail-label">賣家</div>
        <div class="detail-val">${escapeHtml(item.sellerId?.nickname || '未知')}</div>
      </div>
      <div>
        <div class="detail-label">商品狀況</div>
        <div class="detail-val">${escapeHtml(item.condition || '未填寫')}</div>
      </div>
      <div>
        <div class="detail-label">交易地點／方式</div>
        <div class="detail-val">${escapeHtml(item.location || '未填寫')}</div>
      </div>
    </div>

    <div style="background:var(--surface);border:1px solid var(--border);padding:14px;white-space:pre-wrap;font-size:0.93rem;">${escapeHtml(item.description)}</div>
    <div style="font-family:var(--mono);font-size:0.74rem;color:var(--muted);margin-top:8px;">
      刊登時間：${formatTime(item.createdAt)}
    </div>

    <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap;">
      <button type="button" class="btn ${isFav ? 'btn-danger' : ''}" id="btn-detail-fav">
        ${isFav ? '♥ 已收藏（點擊取消）' : '♡ 收藏此商品'}
      </button>
    </div>

    ${
      isSeller
        ? `<div class="seller-controls" style="margin-top:14px;">
            <strong style="font-size:0.84rem;">賣家專屬管理：</strong>
            <select class="select" id="status-select" style="width:auto;padding:5px 10px;">
              <option value="販售中" ${item.status === '販售中' ? 'selected' : ''}>販售中</option>
              <option value="洽談中" ${item.status === '洽談中' ? 'selected' : ''}>洽談中</option>
              <option value="已售出" ${item.status === '已售出' ? 'selected' : ''}>已售出</option>
            </select>
            <button type="button" class="btn btn-sm" id="btn-edit-item">編輯商品</button>
            <button type="button" class="btn btn-sm btn-danger" id="btn-del-item">刪除商品</button>
          </div>`
        : ''
    }

    <div id="comments-mount" style="margin-top:18px;"></div>
  `;

  modal.querySelector('#close-detail-modal')?.addEventListener('click', closeModal);

  modal.querySelector('#btn-detail-fav')?.addEventListener('click', async () => {
    if (!appState.currentUser) {
      showToast('請先登入才能收藏商品');
      openAuthModal('login');
      return;
    }
    try {
      const data = await apiRequest(`/api/users/favorites/${item._id}`, {
        method: 'POST',
      });
      appState.currentUser.favorites = data.favorites || [];
      showToast(data.message || (data.favorited ? '已加入收藏' : '已取消收藏'));
      openItemDetail(item._id);
      navigate(appState.view);
    } catch (err) {
      showToast(err.message || '收藏操作失敗');
      if (err.status === 401) openAuthModal('login');
    }
  });

  modal.querySelector('#status-select')?.addEventListener('change', async (e) => {
    const newStatus = e.target.value;
    try {
      await apiRequest(`/api/items/${item._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      showToast(`交易狀態已更新為「${newStatus}」`);
      openItemDetail(item._id);
      navigate(appState.view);
    } catch (err) {
      showToast(err.message || '切換狀態失敗');
      e.target.value = item.status;
    }
  });

  modal.querySelector('#btn-edit-item')?.addEventListener('click', () => {
    closeModal();
    navigate('edit', item._id);
  });

  modal.querySelector('#btn-del-item')?.addEventListener('click', async () => {
    if (!confirm('確定要刪除此商品嗎？刪除後無法復原。')) return;
    try {
      await apiRequest(`/api/items/${item._id}`, {
        method: 'DELETE',
      });
      closeModal();
      showToast('商品已刪除');
      navigate(appState.view);
    } catch (err) {
      showToast(err.message || '刪除失敗');
    }
  });

  renderCommentsSection(modal.querySelector('#comments-mount'), item, comments, () =>
    openItemDetail(item._id)
  );
}