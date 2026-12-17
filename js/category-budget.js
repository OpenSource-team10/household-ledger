/**
 * 카테고리별 세부 예산 저장 및 소진율 계산 모듈
 * - 월별('all' 또는 'YYYY-MM') 카테고리 목표 예산을 localStorage에 저장
 * - 항목별 지출 대비 소진율(%)과 상태(safe / warn / over) 계산
 */
(function (global) {
  'use strict';

  const Ledger = (global.Ledger = global.Ledger || {});
  const STORAGE_KEY = 'household_ledger_category_budgets_v1';

  /**
   * 저장된 전체 월별 카테고리 예산 맵 불러오기
   */
  function loadAll() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_err) {
      return {};
    }
  }

  /**
   * 전체 카테고리 예산 맵 저장
   */
  function saveAll(data) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (_err) {
      return false;
    }
  }

  /**
   * 특정 월 키('all' 또는 'YYYY-MM')의 카테고리별 예산 객체 반환
   */
  function getMonthBudgets(monthKey) {
    const key = monthKey || 'all';
    const all = loadAll();
    const map = all[key];
    return map && typeof map === 'object' ? { ...map } : {};
  }

  /**
   * 특정 월·카테고리의 목표 예산 저장
   */
  function setBudget(monthKey, category, amount) {
    const key = monthKey || 'all';
    const cat = String(category || '').trim();
    const num = Math.round(Number(amount));

    if (!cat || !Number.isFinite(num) || num <= 0) {
      return false;
    }

    const all = loadAll();
    if (!all[key] || typeof all[key] !== 'object') {
      all[key] = {};
    }
    all[key][cat] = num;
    return saveAll(all);
  }

  /**
   * 특정 월·카테고리의 목표 예산 삭제
   */
  function removeBudget(monthKey, category) {
    const key = monthKey || 'all';
    const cat = String(category || '').trim();
    const all = loadAll();

    if (all[key] && typeof all[key] === 'object') {
      delete all[key][cat];
      if (Object.keys(all[key]).length === 0) {
        delete all[key];
      }
      return saveAll(all);
    }
    return true;
  }

  /**
   * 저장된 모든 카테고리별 세부 예산 초기화
   */
  function clearAll() {
    try {
      global.localStorage.removeItem(STORAGE_KEY);
      return true;
    } catch (_err) {
      return false;
    }
  }

  /**
   * 지출액과 목표 예산으로 소진율(%) 및 상태(safe / warn / over) 계산
   */
  function evaluate(spentAmount, budgetAmount) {
    const spent = Math.max(0, Number(spentAmount || 0));
    const budget = Number(budgetAmount || 0);

    if (!Number.isFinite(budget) || budget <= 0) {
      return null;
    }

    const rawRatio = (spent / budget) * 100;
    const ratio = Math.round(rawRatio * 10) / 10;
    const diff = budget - spent;
    const status = rawRatio > 100 ? 'over' : (rawRatio >= 80 ? 'warn' : 'safe');

    return {
      spent,
      budget,
      ratio,
      diff,
      status
    };
  }

  Ledger.categoryBudget = {
    STORAGE_KEY,
    loadAll,
    getMonthBudgets,
    setBudget,
    removeBudget,
    clearAll,
    evaluate
  };
})(window);
