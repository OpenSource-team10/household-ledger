/**
 * 다크 모드 전환 및 상태 저장 모듈
 * - html과 body 모두에 dark-mode 클래스를 동기화해 뷰포트 하단부까지 일관되게 전환
 * - localStorage('theme')에 사용자 선택 테마를 저장하고 페이지 로드 시 복원
 */
(function (global) {
  'use strict';

  const Ledger = (global.Ledger = global.Ledger || {});
  const THEME_STORAGE_KEY = 'theme';

  /**
   * 저장된 테마('dark' | 'light') 불러오기
   */
  function loadSavedTheme() {
    try {
      return global.localStorage.getItem(THEME_STORAGE_KEY) === 'dark'
        ? 'dark'
        : 'light';
    } catch (_err) {
      return 'light';
    }
  }

  /**
   * 선택한 테마를 localStorage에 저장
   */
  function saveTheme(theme) {
    try {
      global.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (_err) {
      // 스토리지 접근 불가 환경에서는 화면 상태만 유지
    }
  }

  /**
   * html·body 클래스 및 전환 버튼 문구·접근성 속성 동기화
   */
  function applyTheme(theme) {
    const isDark = theme === 'dark';
    const root = global.document.documentElement;
    const body = global.document.body;
    const toggleBtn = global.document.getElementById('dark-mode-toggle');

    if (root) {
      root.classList.toggle('dark-mode', isDark);
      root.dataset.theme = isDark ? 'dark' : 'light';
    }

    if (body) {
      body.classList.toggle('dark-mode', isDark);
    }

    if (toggleBtn) {
      toggleBtn.textContent = isDark ? '라이트 모드' : '다크 모드';
      toggleBtn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    }

    return isDark ? 'dark' : 'light';
  }

  /**
   * 현재 적용된 테마 반환
   */
  function getCurrentTheme() {
    const root = global.document.documentElement;
    return root && root.classList.contains('dark-mode') ? 'dark' : 'light';
  }

  /**
   * 라이트/다크 모드 전환 및 저장
   */
  function toggleTheme() {
    const nextTheme = getCurrentTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme);
    saveTheme(nextTheme);
    return nextTheme;
  }

  function initTheme() {
    applyTheme(loadSavedTheme());

    const toggleBtn = global.document.getElementById('dark-mode-toggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', toggleTheme);
    }
  }

  Ledger.theme = {
    applyTheme,
    toggleTheme,
    getCurrentTheme
  };

  initTheme();
})(window);
