/**
 * 순수 JavaScript .csv 파일 리더
 * - UTF-8 우선 디코딩, 한글 깨짐/디코딩 오류 시 EUC-KR로 자동 재디코딩
 * - 따옴표 안의 쉼표, 줄바꿈, 이스케이프 따옴표("")를 정확히 처리
 */
(function (global) {
  'use strict';

  const Ledger = (global.Ledger = global.Ledger || {});

  /**
   * ArrayBuffer를 UTF-8 또는 EUC-KR(UTF-16 BOM 포함) 문자열로 변환
   */
  function decodeCsvBuffer(buffer) {
    const bytes = new Uint8Array(buffer);

    // UTF-16 BOM 확인
    if (bytes.length >= 2) {
      if (bytes[0] === 0xff && bytes[1] === 0xfe) {
        return new TextDecoder('utf-16le').decode(bytes.subarray(2));
      }
      if (bytes[0] === 0xfe && bytes[1] === 0xff) {
        return new TextDecoder('utf-16be').decode(bytes.subarray(2));
      }
    }

    // UTF-8 BOM 제거 후 우선 디코딩 시도
    const hasUtf8Bom =
      bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
    const targetBytes = hasUtf8Bom ? bytes.subarray(3) : bytes;

    try {
      const utf8Text = new TextDecoder('utf-8', { fatal: true }).decode(targetBytes);
      // 대체 문자(\uFFFD)가 없으면 UTF-8 정상 디코딩으로 판단
      if (!utf8Text.includes('\uFFFD')) {
        return utf8Text;
      }
    } catch (_err) {
      // UTF-8 바이트 시퀀스가 아니면 EUC-KR로 재시도
    }

    return new TextDecoder('euc-kr').decode(bytes);
  }

  /**
   * CSV 문자열을 RFC 4180 규칙에 따라 2차원 문자열 배열로 파싱
   */
  function parseCsvText(text) {
    const rows = [];
    let currentRow = [];
    let currentField = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i += 1) {
      const ch = text[i];

      if (inQuotes) {
        if (ch === '"') {
          // 따옴표 두 개("")는 리터럴 큰따옴표 하나로 처리
          if (text[i + 1] === '"') {
            currentField += '"';
            i += 1;
          } else {
            inQuotes = false;
          }
        } else {
          currentField += ch;
        }
      } else if (ch === '"' && currentField === '') {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentField);
        currentField = '';
      } else if (ch === '\r') {
        if (text[i + 1] === '\n') {
          i += 1;
        }
        currentRow.push(currentField);
        if (currentRow.some((cell) => cell.trim() !== '')) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = '';
      } else if (ch === '\n') {
        currentRow.push(currentField);
        if (currentRow.some((cell) => cell.trim() !== '')) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = '';
      } else {
        currentField += ch;
      }
    }

    // 마지막 줄 처리
    if (currentField !== '' || currentRow.length > 0) {
      currentRow.push(currentField);
      if (currentRow.some((cell) => cell.trim() !== '')) {
        rows.push(currentRow);
      }
    }

    return rows;
  }

  /**
   * File 객체를 받아 .csv 내용을 2차원 배열로 반환
   */
  async function readCsvFile(file) {
    const buffer = await file.arrayBuffer();
    const text = decodeCsvBuffer(buffer);
    return parseCsvText(text);
  }

  Ledger.readCsvFile = readCsvFile;
  Ledger.parseCsvText = parseCsvText;
  Ledger.decodeCsvBuffer = decodeCsvBuffer;
})(window);
