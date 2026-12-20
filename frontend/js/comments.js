/** 商品留言問答功能（新增、顯示賣家標記、本人刪除）*/

import { apiRequest } from './api.js';
import { appState } from './state.js';
import { escapeHtml, formatTime, showToast } from './utils.js';
import { openAuthModal } from './auth.js';

export function renderCommentsSection(container, item, comments, onRefresh) {
  const currentUser = appState.currentUser;
  const currentUserId = currentUser ? String(currentUser.id || currentUser._id) : null;
  const sellerIdStr = String(item.sellerId?._id || item.sellerId);

  container.innerHTML = `
    <div class="comments-box">
      <h3 style="font-size:1rem;margin-bottom:12px;">留言問答 (${comments.length})</h3>

      <div id="comments-list">
        ${
          comments.length === 0
            ? '<p style="font-size:0.86rem;color:var(--muted);margin-bottom:14px;">目前還沒有人發問，歡迎留下第一個問題。</p>'
            : comments
                .map((c) => {
                  const authorIdStr = String(c.authorId?._id || c.authorId);
                  const isSellerAuthor = authorIdStr === sellerIdStr;
                  const isMine = Boolean(currentUserId && currentUserId === authorIdStr);
                  return `
                    <div class="comment-item">
                      <div class="comment-head">
                        <div>
                          <strong>${escapeHtml(c.authorId?.nickname || '匿名會員')}</strong>
                          ${isSellerAuthor ? '<span class="badge badge-seller" style="margin-left:6px;">賣家</span>' : ''}
                          <span class="comment-time" style="margin-left:8px;">${formatTime(c.createdAt)}</span>
                        </div>
                        ${isMine ? `<button class="btn btn-sm btn-danger" data-del-comment="${c._id}">刪除</button>` : ''}
                      </div>
                      <div style="font-size:0.9rem;white-space:pre-wrap;">${escapeHtml(c.content)}</div>
                    </div>
                  `;
                })
                .join('')
        }
      </div>

      ${
        currentUser
          ? `<form id="comment-form" style="margin-top:12px;display:flex;gap:8px;">
              <input class="input" id="comment-input" type="text" required maxlength="500" placeholder="詢問商品狀況、座位排數或面交時間..." />
              <button class="btn btn-primary" type="submit" style="white-space:nowrap;">送出留言</button>
            </form>`
          : `<div style="margin-top:12px;padding:12px;border:1px dashed var(--border);display:flex;justify-content:space-between;align-items:center;gap:10px;">
              <span style="font-size:0.86rem;color:var(--muted);">登入後即可向賣家留言發問。</span>
              <button class="btn btn-sm btn-primary" id="btn-login-to-comment">立即登入</button>
            </div>`
      }
    </div>
  `;

  container.querySelector('#btn-login-to-comment')?.addEventListener('click', () => {
    openAuthModal('login');
  });

  container.querySelector('#comment-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = container.querySelector('#comment-input');
    const content = input.value.trim();
    if (!content) return;

    try {
      await apiRequest(`/api/items/${item._id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content }),
      });
      showToast('留言已發布');
      onRefresh();
    } catch (err) {
      showToast(err.message || '留言失敗');
      if (err.status === 401) openAuthModal('login');
    }
  });

  container.querySelectorAll('[data-del-comment]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('確定要刪除這則留言嗎？')) return;
      try {
        await apiRequest(`/api/comments/${btn.dataset.delComment}`, {
          method: 'DELETE',
        });
        showToast('留言已刪除');
        onRefresh();
      } catch (err) {
        showToast(err.message || '刪除留言失敗');
      }
    });
  });
}