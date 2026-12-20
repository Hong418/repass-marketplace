
import { appState, navigate } from './state.js';
import { escapeHtml, showToast } from './utils.js';
import { apiRequest } from './api.js';
import { openAuthModal } from './auth.js';

const ITEMS_API = '/api/items';

const TICKET = '演唱會門票';
const CATEGORIES = ['演唱會門票', '官方周邊', '二手書'];
const CONDITIONS = ['全新', '九成新', '八成新', '七成新', '有明顯使用痕跡'];

const LIMITS = { title: 100, description: 1000 };

function send(url, method, payload) {
  return apiRequest(url, { method, body: JSON.stringify(payload) });
}

function formatPrice(n) {
  return `NT$ ${Number(n).toLocaleString('zh-TW')}`;
}

/** 防黃牛檢核：回傳 { state, message }，state 為 idle / ok / over */
function checkTicketPrice(category, price, originalPrice) {
  if (category !== TICKET) return { state: 'idle', message: '' };

  if (price === '' || originalPrice === '') {
    return {
      state: 'idle',
      message:
        '本平台禁止高於票面原價轉售。轉售價等於或低於票面原價，系統會自動標示「原價讓票」認證標章。',
    };
  }

  const p = Number(price);
  const o = Number(originalPrice);
  if (p > o) {
    return {
      state: 'over',
      message: `✕ 轉售價高於票面原價 ${formatPrice(p - o)}，無法刊登。請調整為票面原價以下。`,
    };
  }
  return {
    state: 'ok',
    message: '✓ 符合原價讓票規範，刊登後將標示「原價讓票」認證標章。',
  };
}

/** 送出前的完整驗證，回傳錯誤訊息或 null */
function validate(data) {
  if (!data.title) return '請輸入商品標題';
  if (data.title.length > LIMITS.title) return `標題最多 ${LIMITS.title} 字`;
  if (!data.description) return '請輸入商品描述';
  if (data.description.length > LIMITS.description) {
    return `描述最多 ${LIMITS.description} 字`;
  }
  if (data.price === '' || !Number.isInteger(Number(data.price)) || Number(data.price) < 0) {
    return '轉售價請輸入 0 以上的整數';
  }
  if (
    data.originalPrice === '' ||
    !Number.isInteger(Number(data.originalPrice)) ||
    Number(data.originalPrice) < 0
  ) {
    return '原價請輸入 0 以上的整數';
  }
  const check = checkTicketPrice(data.category, data.price, data.originalPrice);
  if (check.state === 'over') return '門票轉售價不得高於票面原價';
  return null;
}

export async function renderItemForm() {
  const app = document.getElementById('app');

  if (!appState.currentUser) {
    showToast('請先登入再刊登商品');
    openAuthModal();
    navigate('home');
    return;
  }

  // 編輯模式：先載入既有商品
  const editId = appState.editItemId;
  const isEdit = Boolean(editId);
  let item = null;

  if (isEdit) {
    app.innerHTML = '<div class="market-state">載入商品中...</div>';
    try {
      const data = await apiRequest(`${ITEMS_API}/${editId}`);
      item = data.item ?? data;
    } catch (err) {
      showToast(err.message || '載入商品失敗');
      navigate('home');
      return;
    }
  }

  const v = {
    title: item?.title ?? '',
    category: item?.category ?? TICKET,
    price: item?.price ?? '',
    originalPrice: item?.originalPrice ?? '',
    condition: item?.condition ?? '九成新',
    location: item?.location ?? '',
    description: item?.description ?? '',
  };

  // 既有商品的狀況若不在預設選項內，補進選項避免被改掉
  const conditionOptions = CONDITIONS.includes(v.condition)
    ? CONDITIONS
    : [...CONDITIONS, v.condition];

  app.innerHTML = `
    <section class="item-form-wrap">
      <h1 class="market-title">${isEdit ? '編輯商品' : '刊登商品'}</h1>

      <form class="item-form" id="item-form" novalidate>
        <label class="field">
          <span class="field-label">商品分類</span>
          <select name="category" id="f-category" ${isEdit ? 'disabled' : ''}>
            ${CATEGORIES.map(
              (c) => `<option value="${escapeHtml(c)}" ${c === v.category ? 'selected' : ''}>${escapeHtml(c)}</option>`
            ).join('')}
          </select>
          ${isEdit ? '<span class="field-note">分類刊登後無法更改</span>' : ''}
        </label>

        <label class="field">
          <span class="field-label">標題</span>
          <input type="text" name="title" id="f-title" maxlength="${LIMITS.title}"
                 value="${escapeHtml(v.title)}" placeholder="例如：五月天 2026 台北場 搖滾區 1 張" />
        </label>

        <div class="field-row">
          <label class="field">
            <span class="field-label">轉售價（NT$）</span>
            <input type="number" name="price" id="f-price" min="0" step="1"
                   inputmode="numeric" value="${escapeHtml(v.price)}" />
          </label>
          <label class="field">
            <span class="field-label" id="f-original-label">原價（NT$）</span>
            <input type="number" name="originalPrice" id="f-original" min="0" step="1"
                   inputmode="numeric" value="${escapeHtml(v.originalPrice)}" />
          </label>
        </div>

        <div class="price-hint" id="price-hint" role="status" hidden></div>

        <div class="field-row">
          <label class="field">
            <span class="field-label">商品狀況</span>
            <select name="condition" id="f-condition">
              ${conditionOptions
                .map(
                  (c) => `<option value="${escapeHtml(c)}" ${c === v.condition ? 'selected' : ''}>${escapeHtml(c)}</option>`
                )
                .join('')}
            </select>
          </label>
          <label class="field">
            <span class="field-label">面交／寄送方式（選填）</span>
            <input type="text" name="location" id="f-location"
                   value="${escapeHtml(v.location)}" placeholder="預設：校內面交／超商寄送" />
          </label>
        </div>

        <label class="field">
          <span class="field-label">商品描述</span>
          <textarea name="description" id="f-desc" rows="6" maxlength="${LIMITS.description}"
                    placeholder="座位區域、取貨方式、商品細節…">${escapeHtml(v.description)}</textarea>
          <span class="field-note" id="f-desc-count"></span>
        </label>

        <div class="form-actions">
          <button type="button" class="mk-btn" id="f-cancel">取消</button>
          <button type="submit" class="mk-btn mk-btn-primary" id="f-submit">
            ${isEdit ? '儲存變更' : '確認刊登'}
          </button>
        </div>
      </form>
    </section>
  `;

  const $ = (id) => document.getElementById(id);
  const categoryEl = $('f-category');
  const priceEl = $('f-price');
  const originalEl = $('f-original');
  const hintEl = $('price-hint');
  const descEl = $('f-desc');

  // 分類相關的欄位文字與防黃牛提示
  function refreshPriceUi() {
    const category = categoryEl.value;
    $('f-original-label').textContent =
      category === TICKET ? '票面原價（NT$）' : '商品原價／新品價（NT$）';

    const check = checkTicketPrice(category, priceEl.value, originalEl.value);
    hintEl.hidden = check.state === 'idle' && !check.message;
    hintEl.textContent = check.message;
    hintEl.className = `price-hint hint-${check.state}`;
  }

  function refreshDescCount() {
    $('f-desc-count').textContent = `${descEl.value.length} / ${LIMITS.description}`;
  }

  categoryEl.addEventListener('change', refreshPriceUi);
  priceEl.addEventListener('input', refreshPriceUi);
  originalEl.addEventListener('input', refreshPriceUi);
  descEl.addEventListener('input', refreshDescCount);
  refreshPriceUi();
  refreshDescCount();

  $('f-cancel').addEventListener('click', () => navigate('home'));

  $('item-form').addEventListener('submit', async (e) => {
    e.preventDefault();

    const data = {
      // disabled 的欄位不會進 FormData，所以直接讀 value
      category: categoryEl.value,
      title: $('f-title').value.trim(),
      price: priceEl.value.trim(),
      originalPrice: originalEl.value.trim(),
      condition: $('f-condition').value,
      location: $('f-location').value.trim(),
      description: descEl.value.trim(),
    };

    const error = validate(data);
    if (error) {
      showToast(error);
      return;
    }

    const payload = {
      title: data.title,
      price: Number(data.price),
      originalPrice: Number(data.originalPrice),
      condition: data.condition,
      description: data.description,
    };
    if (data.location) payload.location = data.location;
    if (!isEdit) payload.category = data.category;

    const submitBtn = $('f-submit');
    submitBtn.disabled = true;

    try {
      if (isEdit) {
        await send(`${ITEMS_API}/${editId}`, 'PUT', payload);
        showToast('已更新商品');
      } else {
        await send(ITEMS_API, 'POST', payload);
        showToast('刊登成功');
      }
      navigate('home');
    } catch (err) {
      showToast(err.message || '送出失敗，請稍後再試');
      submitBtn.disabled = false;
    }
  });
}