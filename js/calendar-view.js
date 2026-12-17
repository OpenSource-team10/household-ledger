/**
 * 월별 달력(캘린더) 뷰 데이터 계산 모듈
 * - 외부 라이브러리 없이 표준 Date 객체로 월별 7열 달력 셀 구성
 * - 선택 월의 일자별 수입·지출 합계 및 무지출 일수 집계
 */
(function (global) {
  'use strict';

  const Ledger = (global.Ledger = global.Ledger || {});

  /**
   * 현재 시스템 날짜의 YYYY-MM 문자열 반환
   */
  function getCurrentYearMonth() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  }

  /**
   * 달력에 표시할 기준 연·월(YYYY-MM) 결정
   */
  function resolveDisplayMonth(entries, selectedMonth) {
    if (selectedMonth && selectedMonth !== 'all' && /^\d{4}-\d{2}$/.test(selectedMonth)) {
      return selectedMonth;
    }

    if (Ledger.monthly && typeof Ledger.monthly.getAvailableMonths === 'function') {
      const available = Ledger.monthly.getAvailableMonths(entries);
      if (available.length > 0) {
        return available[0].month;
      }
    }

    return getCurrentYearMonth();
  }

  /**
   * YYYY-MM 문자열을 delta 개월(-1, +1 등) 이동
   */
  function shiftYearMonth(yearMonth, delta) {
    const match = /^(\d{4})-(\d{2})$/.exec(String(yearMonth || ''));
    const baseYear = match ? Number(match[1]) : new Date().getFullYear();
    const baseMonth = match ? Number(match[2]) - 1 : new Date().getMonth();

    const moved = new Date(baseYear, baseMonth + Number(delta || 0), 1);
    const y = moved.getFullYear();
    const m = String(moved.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  }

  /**
   * 특정 연·월의 7열 달력 셀 배열 생성 (앞쪽 빈 칸은 null)
   */
  function buildCalendarCells(yearMonth) {
    const match = /^(\d{4})-(\d{2})$/.exec(String(yearMonth || ''));
    if (!match) {
      return [];
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const firstDayOfWeek = new Date(year, month - 1, 1).getDay();
    const daysInMonth = new Date(year, month, 0).getDate();
    const cells = [];

    for (let i = 0; i < firstDayOfWeek; i += 1) {
      cells.push(null);
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({
        date: dateStr,
        day,
        dayOfWeek: (firstDayOfWeek + day - 1) % 7
      });
    }

    // 마지막 주도 7칸 정렬 유지
    while (cells.length % 7 !== 0) {
      cells.push(null);
    }

    return cells;
  }

  /**
   * 특정 연·월의 일자별 수입·지출 합계 및 무지출 일수 계산
   */
  function aggregateDailyTotals(entries, yearMonth) {
    const dailyMap = new Map();
    const list = Array.isArray(entries) ? entries : [];

    for (let i = 0; i < list.length; i += 1) {
      const entry = list[i];
      if (!entry || !entry.date) {
        continue;
      }

      const normalized =
        typeof Ledger.normalizeDate === 'function'
          ? Ledger.normalizeDate(entry.date)
          : String(entry.date).trim();

      if (!normalized || !normalized.startsWith(yearMonth + '-')) {
        continue;
      }

      const current = dailyMap.get(normalized) || {
        income: 0,
        expense: 0,
        count: 0
      };

      current.income += Number(entry.income || 0);
      current.expense += Number(entry.expense || 0);
      current.count += 1;
      dailyMap.set(normalized, current);
    }

    const match = /^(\d{4})-(\d{2})$/.exec(String(yearMonth || ''));
    const daysInMonth = match
      ? new Date(Number(match[1]), Number(match[2]), 0).getDate()
      : 0;

    let spendDays = 0;
    dailyMap.forEach((info) => {
      if (info.expense > 0) {
        spendDays += 1;
      }
    });

    return {
      dailyMap,
      daysInMonth,
      spendDays,
      noSpendDays: Math.max(0, daysInMonth - spendDays)
    };
  }

  Ledger.calendar = {
    getCurrentYearMonth,
    resolveDisplayMonth,
    shiftYearMonth,
    buildCalendarCells,
    aggregateDailyTotals
  };
})(window);
