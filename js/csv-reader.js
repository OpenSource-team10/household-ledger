
(function (global) {
  'use strict';

  const Ledger = global.Ledger = global.Ledger || {};

  // ==========================================
  // 1. CSV 파일 읽기
  // ==========================================

  async function readCsvFile(file) {
    if (!file) {
      throw new Error('CSV 파일이 선택되지 않았습니다.');
    }

    const buffer = await file.arrayBuffer();

    const text = decodeCsvBuffer(buffer);

    return parseCsvText(text);
  }

  // ==========================================
  // 2. 파일 인코딩 판별 및 변환
  // ==========================================

  function decodeCsvBuffer(buffer) {
    const bytes = new Uint8Array(buffer);

    if (bytes.length === 0) {
      return '';
    }

    // UTF-8 BOM
    if (
      bytes[0] === 0xEF &&
      bytes[1] === 0xBB &&
      bytes[2] === 0xBF
    ) {
      return decodeText(bytes, 'utf-8', true);
    }

    // UTF-16 LE BOM
    if (
      bytes[0] === 0xFF &&
      bytes[1] === 0xFE
    ) {
      return decodeText(bytes, 'utf-16le', true);
    }

    // UTF-16 BE BOM
    if (
      bytes[0] === 0xFE &&
      bytes[1] === 0xFF
    ) {
      return decodeText(bytes, 'utf-16be', true);
    }

    // BOM이 없는 UTF-16 추정
    if (looksLikeUtf16(bytes)) {
      try {
        const encoding = looksLikeUtf16BE(bytes)
          ? 'utf-16be'
          : 'utf-16le';

        return decodeText(bytes, encoding, false);
      } catch (error) {
        console.warn('UTF-16 변환 실패:', error);
      }
    }

    // UTF-8 우선 시도
    try {
      return decodeText(bytes, 'utf-8', false);
    } catch (error) {
      console.warn('UTF-8 변환 실패:', error);
    }

    // 국내 금융기관 CSV 대응
    const koreanEncodings = [
      'euc-kr',
      'windows-949',
      'cp949'
    ];

    for (const encoding of koreanEncodings) {
      try {
        return decodeText(bytes, encoding, false);
      } catch (error) {
        console.warn(
          encoding + ' 변환 실패:',
          error
        );
      }
    }

    throw new Error(
      'CSV 파일의 문자 인코딩을 읽을 수 없습니다.'
    );
  }

  function decodeText(bytes, encoding, ignoreBOM) {
    const decoder = new TextDecoder(encoding, {
      fatal: true,
      ignoreBOM: !!ignoreBOM
    });

    return decoder
      .decode(bytes)
      .replace(/^\uFEFF/, '');
  }

  function looksLikeUtf16(bytes) {
    if (bytes.length < 4) {
      return false;
    }

    const sampleLength = Math.min(bytes.length, 100);
    let oddZeros = 0;
    let evenZeros = 0;

    for (let i = 0; i < sampleLength; i++) {
      if (bytes[i] === 0) {
        if (i % 2 === 0) {
          evenZeros++;
        } else {
          oddZeros++;
        }
      }
    }

    return oddZeros > sampleLength * 0.2 ||
      evenZeros > sampleLength * 0.2;
  }

  function looksLikeUtf16BE(bytes) {
    let evenZeros = 0;
    let oddZeros = 0;

    const sampleLength = Math.min(bytes.length, 100);

    for (let i = 0; i < sampleLength; i++) {
      if (bytes[i] === 0) {
        if (i % 2 === 0) {
          evenZeros++;
        } else {
          oddZeros++;
        }
      }
    }

    return evenZeros > oddZeros;
  }

  // ==========================================
  // 3. CSV 문자열 파싱
  // ==========================================

  function parseCsvText(text) {
    if (typeof text !== 'string') {
      throw new Error('CSV 데이터가 문자열이 아닙니다.');
    }

    text = text.replace(/^\uFEFF/, '');

    if (!text.trim()) {
      return [];
    }

    const rows = [];

    let row = [];
    let cell = '';

    let insideQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      const next = text[i + 1];

      // 따옴표 처리
      if (char === '"') {
        if (insideQuotes && next === '"') {
          cell += '"';
          i++;
        } else {
          insideQuotes = !insideQuotes;
        }

        continue;
      }

      // 따옴표 내부의 쉼표 및 줄바꿈은 데이터로 유지
      if (insideQuotes) {
        cell += char;
        continue;
      }

      // 셀 구분
      if (char === ',') {
        row.push(cleanCell(cell));
        cell = '';
        continue;
      }

      // 줄바꿈 처리
      if (char === '\n' || char === '\r') {
        if (char === '\r' && next === '\n') {
          i++;
        }

        row.push(cleanCell(cell));

        if (!isEmptyRow(row)) {
          rows.push(row);
        }

        row = [];
        cell = '';

        continue;
      }

      cell += char;
    }

    // 마지막 셀 및 마지막 행 처리
    row.push(cleanCell(cell));

    if (!isEmptyRow(row)) {
      rows.push(row);
    }

    if (insideQuotes) {
      throw new Error(
        'CSV 파일의 따옴표 구조가 올바르지 않습니다.'
      );
    }

    return normalizeRows(rows);
  }

  // ==========================================
  // 4. 셀 데이터 정리
  // ==========================================

  function cleanCell(value) {
    return String(value ?? '')
      .replace(/^\uFEFF/, '')
      .replace(/\u0000/g, '')
      .trim();
  }

  // ==========================================
  // 5. 빈 행 확인
  // ==========================================

  function isEmptyRow(row) {
    return row.every(cell => {
      return String(cell ?? '').trim() === '';
    });
  }

  // ==========================================
  // 6. 데이터 행 정리
  // ==========================================

  function normalizeRows(rows) {
    if (!Array.isArray(rows)) {
      return [];
    }

    return rows
      .map(row => row.map(cleanCell))
      .filter(row => !isEmptyRow(row));
  }

  // ==========================================
  // 7. 외부 공개
  // ==========================================

  Ledger.readCsvFile = readCsvFile;
  Ledger.parseCsvText = parseCsvText;
  Ledger.decodeCsvBuffer = decodeCsvBuffer;

})(window);
