/**
 * 정리된 가계부 데이터 CSV 내보내기 모듈
 * - Excel에서 한글이 깨지지 않도록 UTF-8 BOM(\uFEFF) 포함
 * - RFC 4180 규칙에 따라 쉼표·큰따옴표·줄바꿈이 포함된 필드를 안전하게 이스케이프
 */
(function (global) {
  'use strict';

  const Ledger = (global.Ledger = global.Ledger || {});

  const UTF8_BOM = '\uFEFF';
  const CSV_HEADERS = ['날짜', '내용', '카테고리', '수입', '지출', '출처'];

  /**
   * CSV 셀 값을 RFC 4180 형식으로 이스케이프
   */
  function escapeCsvCell(value) {
    const str = String(value === null || value === undefined ? '' : value);
    if (/[",\r\n]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  /**
   * 거래 목록을 최신 날짜순 UTF-8 BOM 포함 CSV 문자열(CRLF)로 변환
   */
  function entriesToCsv(entries) {
    const list = Array.isArray(entries) ? entries.slice() : [];
    list.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

    const lines = [CSV_HEADERS.map(escapeCsvCell).join(',')];

    for (let i = 0; i < list.length; i += 1) {
      const entry = list[i];
      if (!entry) {
        continue;
      }

      const category =
        Ledger.category && typeof Ledger.category.normalizeCategory === 'function'
          ? Ledger.category.normalizeCategory(
            entry.category,
            entry.description,
            { income: entry.income, expense: entry.expense }
          )
          : String(entry.category || '기타').trim() || '기타';

      const row = [
        entry.date || '',
        entry.description || '',
        category,
        Number(entry.income || 0),
        Number(entry.expense || 0),
        entry.source || ''
      ];

      lines.push(row.map(escapeCsvCell).join(','));
    }

    return UTF8_BOM + lines.join('\r\n') + '\r\n';
  }

  /**
   * 선택된 월('all' 또는 'YYYY-MM')에 맞는 CSV 파일명 생성
   */
  function buildFileName(selectedMonth) {
    if (selectedMonth && selectedMonth !== 'all' && /^\d{4}-\d{2}$/.test(selectedMonth)) {
      return '가계부_' + selectedMonth + '.csv';
    }
    return '가계부_전체.csv';
  }

  /**
   * 거래 목록을 UTF-8 BOM 포함 CSV 파일로 브라우저에서 즉시 다운로드
   */
  function downloadCsv(entries, fileName) {
    const csvText = entriesToCsv(entries);
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = global.URL.createObjectURL(blob);

    const link = global.document.createElement('a');
    link.href = url;
    link.download = fileName || buildFileName('all');
    link.style.display = 'none';

    global.document.body.appendChild(link);
    link.click();
    global.document.body.removeChild(link);
    global.URL.revokeObjectURL(url);

    return {
      fileName: link.download,
      csvText,
      count: Array.isArray(entries) ? entries.length : 0
    };
  }

  Ledger.csvExporter = {
    UTF8_BOM,
    CSV_HEADERS: CSV_HEADERS.slice(),
    escapeCsvCell,
    entriesToCsv,
    buildFileName,
    downloadCsv
  };
})(window);
