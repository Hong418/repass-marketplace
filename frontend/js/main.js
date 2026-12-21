import { appState, registerNavigator } from './state.js';
import { renderHome } from './home.js';
import { renderItemForm } from './itemForm.js';
import { openItemDetail } from './itemDetail.js';
import { apiRequest, TOKEN_KEY } from './api.js';
import { renderHeader } from './auth.js';
import { renderProfile } from './profile.js';

async function restoreSession() {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) {
    appState.currentUser = null;
    return;
  }
  try {
    const data = await apiRequest('/api/users/me');
    appState.currentUser = data.user;
  } 
  catch {
    localStorage.removeItem(TOKEN_KEY);
    appState.currentUser = null;
  }
}

async function navigate(view, param = null) {
  // 商品詳情是 Modal，不可覆蓋 appState.view，避免收藏/改狀態/刪除後背景重刷出錯
  if (view === 'detail') {
    if (param) {
      await openItemDetail(param);
    }
    return;
  }

  appState.view = view;
  appState.editItemId = view === 'edit' ? param : null;
  renderHeader();

  if (view === 'home') {
    await renderHome();
  } 
  else if (view === 'create' || view === 'edit') {
    await renderItemForm();
  } 
  else if (view === 'profile') {
    await renderProfile();
  } 
  else {
    await renderHome();
  }
}

registerNavigator(navigate);
document.getElementById('brand-home').addEventListener('click', () => navigate('home'));

(async () => {
  await restoreSession();
  await navigate('home');
})();