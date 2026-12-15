
(function (global) {
  'use strict';

  const Ledger = global.Ledger = global.Ledger || {};

  // ==========================================
  // 1. 저장소 설정
  // ==========================================

  const STORAGE_KEY = 'household_ledger_entries_v1';

  // ==========================================
  // 2. 거래 ID 생성
  // ==========================================

  function createId() {
    if (
      global.crypto &&
      typeof global.crypto.randomUUID === 'function'
    ) {
      return global.crypto.randomUUID();
    }

    return 'ledger_' +
      Date.now() + '_' +
      Math.random().toString(36).slice(2);
  }

  // ==========================================
  // 3. 숫자 변환 및 검증
  // ==========================================

  function toAmount(value) {
    const number = Number(value);

    if (!Number.isFinite(number)) {
      return 0;
    }

    return Math.abs(number);
  }

  // ==========================================
  // 4. 거래 유형 정규화
  // ==========================================

  function normalizeSourceType(value, source) {
    const type = String(value || '').toLowerCase();
    const sourceText = String(source || '').toLowerCase();

    if (
      type === 'card' ||
      type === 'credit' ||
      type === 'debit'
    ) {
      return 'card';
    }

    if (
      /신용카드|체크카드|카드이용|카드승인/.test(sourceText) ||
      /credit card|debit card/.test(sourceText)
    ) {
      return 'card';
    }

    return 'bank';
  }

  function normalizeTransactionType(income, expense) {
    if (income > 0 && expense === 0) {
      return 'income';
    }

    if (expense > 0 && income === 0) {
      return 'expense';
    }

    return 'mixed';
  }

  // ==========================================
  // 5. 거래 데이터 정리
  // ==========================================

  function normalizeEntry(entry) {
    if (!entry || typeof entry !== 'object') {
      return null;
    }

    const date = String(entry.date || '').trim();
    const description = String(entry.description || '').trim();

    if (!date || !description) {
      return null;
    }

    const income = toAmount(entry.income);
    const expense = toAmount(entry.expense);

    if (income === 0 && expense === 0) {
      return null;
    }

    const source = String(
      entry.source || '직접 입력'
    ).trim();

    const sourceType = normalizeSourceType(
      entry.sourceType,
      source
    );

    const category =
      Ledger.category && typeof Ledger.category.normalizeCategory === 'function'
        ? Ledger.category.normalizeCategory(
          entry.category,
          description,
          { income, expense }
        )
        : String(entry.category || '기타').trim() || '기타';

    return {
      ...entry,

      id: String(entry.id || createId()),

      date,
      description,
      category,

      income,
      expense,

      source,

      sourceType,

      transactionType: normalizeTransactionType(
        income,
        expense
      )
    };
  }

  // ==========================================
  // 6. 전체 데이터 불러오기
  // ==========================================

  function loadEntries() {
    try {
      const savedData = localStorage.getItem(STORAGE_KEY);

      if (!savedData) {
        return [];
      }

      const parsedData = JSON.parse(savedData);

      if (!Array.isArray(parsedData)) {
        console.warn('가계부 저장 데이터 형식이 올바르지 않습니다.');
        return [];
      }

      const entries = parsedData
        .map(normalizeEntry)
        .filter(Boolean);

      // 기존 데이터에 새 필드가 추가되었다면 저장
      const needsMigration = parsedData.some((entry, index) => {
        if (!entry || typeof entry !== 'object') {
          return true;
        }

        const normalized = entries.find(
          item => item.id === String(entry.id || '')
        );

        return (
          !entry.id ||
          !entry.category ||
          !entry.sourceType ||
          !entry.transactionType ||
          !normalized
        );
      });

      if (needsMigration) {
        saveEntries(entries);
      }

      return entries;

    } catch (error) {
      console.error('가계부 데이터를 불러오지 못했습니다.', error);
      return [];
    }
  }

  // ==========================================
  // 7. 전체 데이터 저장
  // ==========================================

  function saveEntries(entries) {
    try {
      if (!Array.isArray(entries)) {
        console.error('저장할 데이터가 배열이 아닙니다.');
        return false;
      }

      const normalizedEntries = entries
        .map(normalizeEntry)
        .filter(Boolean);

      const json = JSON.stringify(normalizedEntries);

      localStorage.setItem(STORAGE_KEY, json);

      return true;

    } catch (error) {
      console.error('가계부 데이터 저장 실패:', error);

      return false;
    }
  }

  // ==========================================
  // 8. 거래 추가
  // ==========================================

  function addEntry(entry) {
    const normalized = normalizeEntry(entry);

    if (!normalized) {
      return false;
    }

    const entries = loadEntries();

    entries.push(normalized);

    return saveEntries(entries);
  }

  // ==========================================
  // 9. 거래 수정
  // ==========================================

  function updateEntry(id, updatedData) {
    if (!id || !updatedData) {
      return false;
    }

    const entries = loadEntries();

    const index = entries.findIndex(
      entry => entry.id === id
    );

    if (index === -1) {
      return false;
    }

    const updatedEntry = normalizeEntry({
      ...entries[index],
      ...updatedData,
      id: entries[index].id
    });

    if (!updatedEntry) {
      return false;
    }

    entries[index] = updatedEntry;

    return saveEntries(entries);
  }

  // ==========================================
  // 10. 거래 삭제
  // ==========================================

  function deleteEntry(id) {
    if (!id) {
      return false;
    }

    const entries = loadEntries();

    const filtered = entries.filter(
      entry => entry.id !== id
    );

    if (filtered.length === entries.length) {
      return false;
    }

    return saveEntries(filtered);
  }

  // ==========================================
  // 11. 전체 거래 삭제
  // ==========================================

  function clearEntries() {
    try {
      localStorage.removeItem(STORAGE_KEY);
      return true;

    } catch (error) {
      console.error('전체 거래 삭제 실패:', error);
      return false;
    }
  }

  // ==========================================
  // 12. 저장 데이터 초기화 여부 확인
  // ==========================================

  function hasEntries() {
    return loadEntries().length > 0;
  }

  // ==========================================
  // 13. 외부 공개
  // ==========================================

  Ledger.storage = {
    loadEntries,
    saveEntries,
    addEntry,
    updateEntry,
    deleteEntry,
    clearEntries,
    hasEntries
  };

})(window);
