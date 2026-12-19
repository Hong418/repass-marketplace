/** 商品詳情Modal & 賣家交易狀態流轉控制 */

import { apiRequest } from './api.js';
import { appState, navigate } from './state.js';
import {
    escapeHtml,
    showToast,
    formatTime,
    statusBadgeHtml,
    ticketPriceBadgeHtml,
} from './utils.js';
import { handleToggleFavorite } from './auth.js';
import { renderCommentsSection } from './comments.js';

export async function openItemDetail(itemId) {
    const backdrop = document.getElementById('detail-modal-backdrop');
    const modal = document.getElementById('detail-modal-content');

    modal.innerHTML = '<div class="empty-state">讀取商品詳情中...</div>';
    backdrop.classList.add('open');

    const [itemRes, commentsRes] = await Promise.all([
        apiRequest('GET', `/api/items/${itemId}`),
        apiRequest('GET', `/api/items/${itemId}/comments`),
    ]);

    if (!itemRes.ok) {
        modal.innerHTML = `<div class="empty-state">${escapeHtml(itemRes.data.error || '找不到商品')}</div>`;
        return;
    }

    const item = itemRes.data.item;
    const comments = commentsRes.ok ? commentsRes.data.comments : [];
    const currentUser = appState.currentUser;
    const sellerIdStr = String(item.sellerId?._id || item.sellerId);
    const isSeller = currentUser && String(currentUser._id) === sellerIdStr;
    const isFav = currentUser?.favorites?.some((f) => String(f) === String(item._id));

    modal.innerHTML = `
        <div class="modal-head">
        <div>
            <div class="card-badges" style="margin-bottom:8px;">
            <span class="badge">${escapeHtml(item.category)}</span>
            ${statusBadgeHtml(item.status)}
            ${ticketPriceBadgeHtml(item)}
            </div>
            <h2 style="font-size:1.3rem;line-height:1.3;">${escapeHtml(item.title)}</h2>
        </div>
        <button class="btn btn-sm" id="close-detail-modal">✕</button>
        </div>

        <div class="detail-info-grid">
        <div>
            <div class="detail-label">售價 / 原價</div>
            <div class="detail-val">NT$${item.price} <span class="price-orig">NT$${item.originalPrice}</span></div>
        </div>
        <div>
            <div class="detail-label">賣家</div>
            <div class="detail-val">${escapeHtml(item.sellerId?.nickname || '未知')}</div>
        </div>
        <div>
            <div class="detail-label">商品狀況</div>
            <div class="detail-val">${escapeHtml(item.condition)}</div>
        </div>
        <div>
            <div class="detail-label">交易地點／方式</div>
            <div class="detail-val">${escapeHtml(item.location)}</div>
        </div>
        </div>

        <div style="background:var(--surface);border:1px solid var(--border-light);padding:14px;white-space:pre-wrap;font-size:0.93rem;">${escapeHtml(item.description)}</div>
        <div style="font-family:var(--mono);font-size:0.74rem;color:var(--muted);margin-top:8px;">
        刊登時間：${formatTime(item.createdAt)}
        </div>

        <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap;">
        <button class="btn ${isFav ? 'btn-danger' : ''}" id="btn-detail-fav">
            ${isFav ? '♥ 已收藏（點擊取消）' : '♡ 收藏此商品'}
        </button>
        </div>

        ${
        isSeller
            ? `<div class="seller-controls">
                <strong style="font-size:0.84rem;">賣家專屬管理：</strong>
                <select class="select" id="status-select" style="width:auto;padding:5px 10px;">
                <option value="販售中" ${item.status === '販售中' ? 'selected' : ''}>販售中</option>
                <option value="洽談中" ${item.status === '洽談中' ? 'selected' : ''}>洽談中</option>
                <option value="已售出" ${item.status === '已售出' ? 'selected' : ''}>已售出</option>
                </select>
                <button class="btn btn-sm" id="btn-edit-item">編輯商品</button>
                <button class="btn btn-sm btn-danger" id="btn-del-item">刪除商品</button>
            </div>`
            : ''
        }

        <div id="comments-mount"></div>
    `;

    modal.querySelector('#close-detail-modal').addEventListener('click', () => {
        backdrop.classList.remove('open');
    });

    modal.querySelector('#btn-detail-fav').addEventListener('click', async () => {
        if (await handleToggleFavorite(item._id)) {
        openItemDetail(item._id);
        navigate(appState.view);
        }
    });

    modal.querySelector('#status-select')?.addEventListener('change', async (e) => {
        const newStatus = e.target.value;
        const res = await apiRequest('PATCH', `/api/items/${item._id}/status`, { status: newStatus });
        if (!res.ok) return showToast(res.data.error || '切換狀態失敗');
        showToast(`交易狀態已更新為「${newStatus}」`);
        openItemDetail(item._id);
        navigate(appState.view);
    });

    modal.querySelector('#btn-edit-item')?.addEventListener('click', () => {
        backdrop.classList.remove('open');
        navigate('edit', item._id);
    });

    modal.querySelector('#btn-del-item')?.addEventListener('click', async () => {
        if (!confirm('確定要刪除此商品嗎？刪除後無法復原。')) return;
        const res = await apiRequest('DELETE', `/api/items/${item._id}`);
        if (!res.ok) return showToast(res.data.error || '刪除失敗');
        backdrop.classList.remove('open');
        showToast('商品已刪除');
        navigate(appState.view);
    });

    renderCommentsSection(modal.querySelector('#comments-mount'), item, comments, () =>
        openItemDetail(item._id)
    );
}