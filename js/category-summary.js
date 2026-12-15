/**
 * 카테고리별 지출 합계 및 비중 계산 모듈
 * - 외부 차트 라이브러리 없이 순수 HTML/CSS 막대 표시에 필요한 집계 데이터 생성
 * - 지출 금액 내림차순 정렬 및 각 카테고리별 건수·비율(%) 계산
 */
(function (global) {
  'use strict';

  const Ledger = (global.Ledger = global.Ledger || {});

  /**
   * 전달된 거래 목록에서 지출(> 0) 거래를 카테고리별로 집계
   * 반환 형식:
   * {
   *   totalExpense: number,
   *   items: [{ category: string, amount: number, count: number, percent: number }]
   * }
   */
  function aggregateExpensesByCategory(entries) {
    if (!Array.isArray(entries) || entries.length === 0) {
      return { totalExpense: 0, items: [] };
    }

    const grouped = new Map();
    let totalExpense = 0;

    for (let i = 0; i < entries.length; i += 1) {
      const entry = entries[i];
      if (!entry) {
        continue;
      }

      const expense = Number(entry.expense || 0);
      if (!Number.isFinite(expense) || expense <= 0) {
        continue;
      }

      const category =
        Ledger.category && typeof Ledger.category.normalizeCategory === 'function'
          ? Ledger.category.normalizeCategory(
            entry.category,
            entry.description,
            { income: entry.income, expense }
          )
          : String(entry.category || '기타').trim() || '기타';

      const current = grouped.get(category) || { category, amount: 0, count: 0 };
      current.amount += expense;
      current.count += 1;
      grouped.set(category, current);
      totalExpense += expense;
    }

    if (totalExpense <= 0) {
      return { totalExpense: 0, items: [] };
    }

    const items = Array.from(grouped.values())
      .sort((a, b) => {
        if (b.amount !== a.amount) {
          return b.amount - a.amount;
        }
        return a.category.localeCompare(b.category, 'ko');
      })
      .map((item) => {
        const rawPercent = (item.amount / totalExpense) * 100;
        return {
          category: item.category,
          amount: item.amount,
          count: item.count,
          percent: Math.round(rawPercent * 10) / 10
        };
      });

    return {
      totalExpense,
      items
    };
  }

  /**
   * 비율(%)을 소수 첫째 자리 문자열로 포맷 (예: 73.2 -> "73.2%")
   */
  function formatPercent(percent) {
    const num = Number(percent || 0);
    return num.toFixed(1) + '%';
  }

  Ledger.categorySummary = {
    aggregateExpensesByCategory,
    formatPercent
  };
})(window);
