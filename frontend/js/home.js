import { appState, navigate } from './state.js';
import { escapeHtml, showToast } from './utils.js';
import { apiRequest } from './api.js';
import { openAuthModal } from './auth.js';

const ITEMS_API = '/api/items';

const CATEGORIES = ['全部', '演唱會門票', '官方周邊', '二手書'];

const CATEGORY_CLASS = {
  '演唱會門票': 'cat-ticket',
  '官方周邊': 'cat-merch',
  '二手書': 'cat-book',
};

const STATUS_CLASS = {
  '販售中': 'status-selling',
  '洽談中': 'status-talking',
  '已售出': 'status-sold',
};

/** 門票防黃牛：轉售價 <= 票面原價，才算「原價讓票」 */
export function isFaceValueTicket(item) {
  return (
    item.category === '演唱會門票' &&
    Number(item.price) <= Number(item.originalPrice)
  );
}

function formatPrice(n) {
  return `NT$ ${Number(n || 0).toLocaleString('zh-TW')}`;
}

/** 單張商品卡片（三類商品各有不同的價格區塊） */
function renderCard(item) {
  const id = item._id ?? item.id;
  const isTicket = item.category === '演唱會門票';
  const sold = item.status === '已售出';
  const showStruck = !isTicket && Number(item.originalPrice) > Number(item.price);

  let ticketBadge = '';
  if (isTicket) {
    if (Number(item.price) < Number(item.originalPrice)) {
      ticketBadge = '<span class="badge-face-value">✓ 低於原價</span>';
    } else if (Number(item.price) === Number(item.originalPrice)) {
      ticketBadge = '<span class="badge-face-value">✓ 原價讓票</span>';
    } else {
      ticketBadge =
        '<span class="badge-face-value" style="color:var(--accent);border-color:var(--accent);background:#FFF1EE;">⚠ 高於原價</span>';
    }
  }

  const priceBlock = isTicket
    ? `
      <div class="item-price-row">
        <span class="item-price">${formatPrice(item.price)}</span>
        <span class="item-original">票面 ${formatPrice(item.originalPrice)}</span>
      </div>
      ${ticketBadge}`
    : `
      <div class="item-price-row">
        <span class="item-price">${formatPrice(item.price)}</span>
        ${showStruck ? `<span class="item-original is-struck">原價 ${formatPrice(item.originalPrice)}</span>` : ''}
      </div>`;

  return `
    <article class="item-card ${CATEGORY_CLASS[item.category] || ''} ${sold ? 'is-sold' : ''}"
             data-id="${escapeHtml(id)}" tabindex="0" role="button"
             aria-label="查看商品：${escapeHtml(item.title)}">
      <div class="item-card-top">
        <span class="item-category">${escapeHtml(item.category)}</span>
        <span class="item-status ${STATUS_CLASS[item.status] || ''}">${escapeHtml(item.status)}</span>
      </div>
      <h3 class="item-title">${escapeHtml(item.title)}</h3>
      ${priceBlock}
      <p class="item-desc">${escapeHtml(item.description)}</p>
      <div class="item-meta">
        <span>${escapeHtml(item.condition)}</span>
        <span>${escapeHtml(item.location)}</span>
      </div>
    </article>`;
}

// 用來丟棄「已經過期」的回應（快速切換分類或連續輸入搜尋時）
let loadSeq = 0;

async function loadItems() {
  const grid = document.getElementById('item-grid');
  const count = document.getElementById('market-count');
  if (!grid) return;

  const seq = ++loadSeq;
  grid.innerHTML = '<div class="market-state">載入中...</div>';

  const params = new URLSearchParams();
  if (appState.category !== '全部') params.set('category', appState.category);
  const q = appState.search.trim();
  if (q) params.set('q', q);
  const qs = params.toString();

  try {
    const data = await apiRequest(`${ITEMS_API}${qs ? `?${qs}` : ''}`);
    if (seq !== loadSeq || !grid.isConnected) return;

    const items = Array.isArray(data) ? data : data.items ?? [];
    count.textContent = `共 ${items.length} 件商品`;

    grid.innerHTML = items.length
      ? items.map(renderCard).join('')
      : '<div class="market-state">找不到符合條件的商品，換個分類或關鍵字試試看。</div>';
  } catch (err) {
    if (seq !== loadSeq || !grid.isConnected) return;
    count.textContent = '';
    grid.innerHTML = `
      <div class="market-state is-error">
        商品載入失敗：${escapeHtml(err.message || '未知錯誤')}
        <button class="mk-btn" id="market-retry" type="button">重新載入</button>
      </div>`;
  }
}

export async function renderHome() {
  const app = document.getElementById('app');

  app.innerHTML = `
    <section class="market-head">
      <div>
        <h1 class="market-title">市集</h1>
        <p class="market-sub">演唱會門票、官方周邊、二手書，學生之間直接轉手。</p>
      </div>
      <button class="mk-btn mk-btn-primary" id="market-create" type="button">＋ 刊登商品</button>
    </section>

    <div class="market-toolbar">
      <input type="search" id="market-search" placeholder="搜尋標題或商品描述..."
             value="${escapeHtml(appState.search)}" autocomplete="off" />
    </div>

    <div class="category-tabs" id="category-tabs" role="tablist">
      ${CATEGORIES.map(
        (c) => `
        <button type="button" role="tab"
                class="category-tab ${c === appState.category ? 'active' : ''}"
                data-category="${escapeHtml(c)}">${escapeHtml(c)}</button>`
      ).join('')}
    </div>

    <div class="market-count" id="market-count"></div>
    <div class="item-grid" id="item-grid"></div>
  `;

  // 刊登：需登入
  document.getElementById('market-create').addEventListener('click', () => {
    if (!appState.currentUser) {
      showToast('請先登入再刊登商品');
      openAuthModal();
      return;
    }
    navigate('create');
  });

  // 搜尋：輸入停頓 300ms 後才送出請求
  const searchInput = document.getElementById('market-search');
  let timer;
  searchInput.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      appState.search = searchInput.value;
      loadItems();
    }, 300);
  });

  // 分類切換：只更新 active 樣式與列表，不重畫搜尋框
  const tabs = document.getElementById('category-tabs');
  tabs.addEventListener('click', (e) => {
    const btn = e.target.closest('.category-tab');
    if (!btn) return;
    appState.category = btn.dataset.category;
    tabs.querySelectorAll('.category-tab').forEach((t) =>
      t.classList.toggle('active', t === btn)
    );
    loadItems();
  });

  // 卡片點擊 => 商品詳情；重試按鈕
  const grid = document.getElementById('item-grid');
  grid.addEventListener('click', (e) => {
    if (e.target.closest('#market-retry')) return loadItems();
    const card = e.target.closest('.item-card');
    if (card) navigate('detail', card.dataset.id);
  });
  grid.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const card = e.target.closest('.item-card');
    if (card) navigate('detail', card.dataset.id);
  });

  await loadItems();
}