/**
 * 월별 조회 유틸리티 모듈
 * - 거래내역에서 조회 가능한 연·월(YYYY-MM) 목록을 추출하고 최신순으로 정렬
 * - 선택된 월에 해당하는 거래만 필터링하고 요약(총 수입·총 지출·합계)을 계산
 */
(function (global) {
  'use strict';

  const Ledger = (global.Ledger = global.Ledger || {});

  /**
   * 날짜 문자열에서 YYYY-MM 형식의 연·월 추출
   */
  function getYearMonth(dateValue) {
    if (!dateValue) {
      return '';
    }

    const normalized =
      typeof Ledger.normalizeDate === 'function'
        ? Ledger.normalizeDate(dateValue)
        : String(dateValue).trim();

    const match = /^(\d{4})-(\d{2})-\d{2}$/.exec(normalized || '');
    return match ? match[1] + '-' + match[2] : '';
  }

  /**
   * 거래 목록에 존재하는 연·월 목록과 월별 건수를 최신순으로 반환
   * 반환 예: [{ month: '2026-11', count: 13 }, { month: '2026-10', count: 5 }]
   */
  function getAvailableMonths(entries) {
    if (!Array.isArray(entries) || entries.length === 0) {
      return [];
    }

    const counts = new Map();

    for (let i = 0; i < entries.length; i += 1) {
      const ym = getYearMonth(entries[i] && entries[i].date);
      if (!ym) {
        continue;
      }
      counts.set(ym, (counts.get(ym) || 0) + 1);
    }

    return Array.from(counts.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([month, count]) => ({ month, count }));
  }

  /**
   * 선택된 월('all' 또는 'YYYY-MM')에 해당하는 거래 목록 필터링
   */
  function filterEntriesByMonth(entries, selectedMonth) {
    if (!Array.isArray(entries)) {
      return [];
    }

    if (!selectedMonth || selectedMonth === 'all') {
      return entries.slice();
    }

    return entries.filter((entry) => getYearMonth(entry && entry.date) === selectedMonth);
  }

  /**
   * 전달된 거래 목록의 총 수입, 총 지출, 합계(수입 - 지출) 계산
   */
  function calculateSummary(entries) {
    if (!Array.isArray(entries) || entries.length === 0) {
      return { income: 0, expense: 0, balance: 0 };
    }

    let income = 0;
    let expense = 0;

    for (let i = 0; i < entries.length; i += 1) {
      income += Number(entries[i].income || 0);
      expense += Number(entries[i].expense || 0);
    }

    return {
      income,
      expense,
      balance: income - expense
    };
  }

  /**
   * 'YYYY-MM'을 'YYYY년 M월' 표시 문구로 변환 ('all'은 '전체 기간')
   */
  function formatMonthLabel(yearMonth) {
    if (!yearMonth || yearMonth === 'all') {
      return '전체 기간';
    }

    const match = /^(\d{4})-(\d{2})$/.exec(String(yearMonth));
    if (!match) {
      return String(yearMonth);
    }

    return match[1] + '년 ' + Number(match[2]) + '월';
  }

  Ledger.monthly = {
    getYearMonth,
    getAvailableMonths,
    filterEntriesByMonth,
    calculateSummary,
    formatMonthLabel
  };
})(window);
