/**
 * [共同骨架] 全站共享狀態與路由函式橋接（避免循環依賴）
 */
export const appState = {
  currentUser: null,
  view: 'home',
  editItemId: null,
  category: '全部',
  search: '',
  profileTab: 'myItems',
};

let navigatorFn = () => {};

export function registerNavigator(fn) {
  navigatorFn = fn;
}

export function navigate(view, param = null) {
  return navigatorFn(view, param);
}
