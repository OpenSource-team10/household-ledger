/**
 * localStorage 기반 거래내역 저장·불러오기·삭제 모듈
 */
(function (global) {
  'use strict';

  const Ledger = (global.Ledger = global.Ledger || {});
  const STORAGE_KEY = 'household_ledger_entries_v1';

  /**
   * 저장된 거래내역 목록을 불러옴
   */
  function loadEntries() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed.filter(
        (item) =>
          item &&
          typeof item.date === 'string' &&
          typeof item.description === 'string' &&
          typeof item.income === 'number' &&
          typeof item.expense === 'number'
      );
    } catch (_err) {
      return [];
    }
  }

  /**
   * 거래내역 목록을 localStorage에 저장
   */
  function saveEntries(entries) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
      return true;
    } catch (_err) {
      return false;
    }
  }

  /**
   * 저장된 모든 거래내역을 삭제
   */
  function clearEntries() {
    try {
      global.localStorage.removeItem(STORAGE_KEY);
    } catch (_err) {
      // 스토리지 접근 실패 시 무시
    }
  }

  Ledger.storage = {
    loadEntries,
    saveEntries,
    clearEntries
  };
})(window);
