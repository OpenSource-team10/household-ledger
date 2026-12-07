
(function (global) {
  'use strict';

  const Ledger = global.Ledger = global.Ledger || {};

  // ==========================================
  // 1. XLSX 파일 읽기
  // ==========================================

  async function readXlsxFile(file) {
    if (!file) {
      throw new Error('엑셀 파일이 선택되지 않았습니다.');
    }

    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      throw new Error('현재 .xlsx 파일만 지원합니다.');
    }

    if (typeof DecompressionStream === 'undefined') {
      throw new Error(
        '현재 브라우저는 엑셀 압축 해제를 지원하지 않습니다. 최신 Chrome 또는 Edge를 이용해 주세요.'
      );
    }

    const buffer = await file.arrayBuffer();
    const zipFiles = await unzip(buffer);

    const workbookXml = zipFiles['xl/workbook.xml'];

    if (!workbookXml) {
      throw new Error('엑셀 통합 문서를 찾을 수 없습니다.');
    }

    const relationshipsXml =
      zipFiles['xl/_rels/workbook.xml.rels'];

    if (!relationshipsXml) {
      throw new Error('엑셀 시트 정보를 찾을 수 없습니다.');
    }

    const workbook = parseXml(workbookXml);
    const relationships = parseXml(relationshipsXml);

    const sharedStrings = zipFiles['xl/sharedStrings.xml']
      ? parseSharedStrings(zipFiles['xl/sharedStrings.xml'])
      : [];

    const styles = zipFiles['xl/styles.xml']
      ? parseStyles(zipFiles['xl/styles.xml'])
      : {};

    const use1904System = detect1904DateSystem(workbook);

    const sheet = workbook.getElementsByTagName('sheet')[0];

    if (!sheet) {
      throw new Error('엑셀 파일에 시트가 없습니다.');
    }

    const relationshipId =
      sheet.getAttribute('r:id') ||
      sheet.getAttributeNS(
        'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
        'id'
      );

    const relationship = Array.from(
      relationships.getElementsByTagName('Relationship')
    ).find(item => {
      return item.getAttribute('Id') === relationshipId;
    });

    if (!relationship) {
      throw new Error('첫 번째 시트의 위치를 찾을 수 없습니다.');
    }

    const sheetPath = normalizeSheetPath(
      relationship.getAttribute('Target')
    );

    const sheetXml = zipFiles[sheetPath];

    if (!sheetXml) {
      throw new Error('엑셀 시트 데이터를 읽을 수 없습니다.');
    }

    return parseSheet(
      sheetXml,
      sharedStrings,
      styles,
      use1904System
    );
  }

  // ==========================================
  // 2. ZIP 압축 해제
  // ==========================================

  async function unzip(buffer) {
    const bytes = new Uint8Array(buffer);
    const view = new DataView(buffer);

    let endOffset = -1;

    // ZIP 중앙 디렉터리 찾기
    const searchStart = Math.max(0, bytes.length - 65557);

    for (let i = bytes.length - 22; i >= searchStart; i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        endOffset = i;
        break;
      }
    }

    if (endOffset === -1) {
      throw new Error('올바른 XLSX 압축 파일이 아닙니다.');
    }

    const totalEntries = view.getUint16(
      endOffset + 10,
      true
    );

    let directoryOffset = view.getUint32(
      endOffset + 16,
      true
    );

    const files = {};

    for (let i = 0; i < totalEntries; i++) {
      if (
        directoryOffset + 46 > bytes.length ||
        view.getUint32(directoryOffset, true) !== 0x02014b50
      ) {
        throw new Error('엑셀 ZIP 구조가 올바르지 않습니다.');
      }

      const compressionMethod = view.getUint16(
        directoryOffset + 10,
        true
      );

      const compressedSize = view.getUint32(
        directoryOffset + 20,
        true
      );

      const fileNameLength = view.getUint16(
        directoryOffset + 28,
        true
      );

      const extraLength = view.getUint16(
        directoryOffset + 30,
        true
      );

      const commentLength = view.getUint16(
        directoryOffset + 32,
        true
      );

      const localOffset = view.getUint32(
        directoryOffset + 42,
        true
      );

      const fileName = new TextDecoder().decode(
        bytes.slice(
          directoryOffset + 46,
          directoryOffset + 46 + fileNameLength
        )
      );

      const localNameLength = view.getUint16(
        localOffset + 26,
        true
      );

      const localExtraLength = view.getUint16(
        localOffset + 28,
        true
      );

      const dataOffset =
        localOffset +
        30 +
        localNameLength +
        localExtraLength;

      const compressedData = bytes.slice(
        dataOffset,
        dataOffset + compressedSize
      );

      let content;

      if (compressionMethod === 0) {
        content = compressedData;

      } else if (compressionMethod === 8) {
        const stream = new Blob([compressedData])
          .stream()
          .pipeThrough(
            new DecompressionStream('deflate-raw')
          );

        content = new Uint8Array(
          await new Response(stream).arrayBuffer()
        );

      } else {
        throw new Error(
          '지원하지 않는 엑셀 압축 방식입니다.'
        );
      }

      files[fileName] = new TextDecoder().decode(content);

      directoryOffset +=
        46 +
        fileNameLength +
        extraLength +
        commentLength;
    }

    return files;
  }

  // ==========================================
  // 3. XML 파싱
  // ==========================================

  function parseXml(xmlText) {
    const document = new DOMParser().parseFromString(
      xmlText,
      'application/xml'
    );

    if (document.getElementsByTagName('parsererror').length) {
      throw new Error('엑셀 XML을 해석하지 못했습니다.');
    }

    return document;
  }

  // ==========================================
  // 4. 시트 경로 정리
  // ==========================================

  function normalizeSheetPath(target) {
    let path = String(target || '')
      .replace(/\\/g, '/');

    if (path.startsWith('/')) {
      return path.slice(1);
    }

    if (path.startsWith('xl/')) {
      return path;
    }

    return 'xl/' + path.replace(/^\/+/, '');
  }

  // ==========================================
  // 5. 공유 문자열 읽기
  // ==========================================

  function parseSharedStrings(xmlText) {
    const xml = parseXml(xmlText);

    return Array.from(
      xml.getElementsByTagName('si')
    ).map(item => {
      return Array.from(
        item.getElementsByTagName('t')
      ).map(node => node.textContent || '').join('');
    });
  }

  // ==========================================
  // 6. 날짜 서식 확인
  // ==========================================

  function parseStyles(xmlText) {
    const xml = parseXml(xmlText);

    const customFormats = {};

    Array.from(
      xml.getElementsByTagName('numFmt')
    ).forEach(item => {
      customFormats[item.getAttribute('numFmtId')] =
        item.getAttribute('formatCode') || '';
    });

    const cellXfs = xml.getElementsByTagName('cellXfs')[0];

    const styles = {};

    if (!cellXfs) return styles;

    Array.from(cellXfs.children).forEach((item, index) => {
      const numFmtId = Number(
        item.getAttribute('numFmtId') || 0
      );

      styles[index] = isDateFormat(
        numFmtId,
        customFormats[numFmtId] || ''
      );
    });

    return styles;
  }

  function isDateFormat(numFmtId, formatCode) {
    const builtInDateFormats = [
      14, 15, 16, 17, 18, 19, 20, 21,
      22, 27, 28, 29, 30, 31, 32, 33,
      34, 35, 36, 45, 46, 47, 50, 57
    ];

    if (builtInDateFormats.includes(numFmtId)) {
      return true;
    }

    const cleaned = formatCode
      .replace(/"[^"]*"/g, '')
      .replace(/\\./g, '')
      .replace(/\[[^\]]*\]/g, '')
      .toLowerCase();

    return /[ymd]/.test(cleaned);
  }

  // ==========================================
  // 7. 1904 날짜 시스템 확인
  // ==========================================

  function detect1904DateSystem(workbook) {
    const properties =
      workbook.getElementsByTagName('workbookPr')[0];

    if (!properties) return false;

    return (
      properties.getAttribute('date1904') === '1' ||
      properties.getAttribute('date1904') === 'true'
    );
  }

  // ==========================================
  // 8. 셀 주소 분석
  // ==========================================

  function getCellPosition(reference) {
    const match = String(reference || '').match(
      /^([A-Z]+)(\d+)$/i
    );

    if (!match) return null;

    let column = 0;

    for (const char of match[1].toUpperCase()) {
      column = column * 26 + char.charCodeAt(0) - 64;
    }

    return {
      row: Number(match[2]) - 1,
      column: column - 1
    };
  }

  // ==========================================
  // 9. 날짜 시리얼 변환
  // ==========================================

  function excelSerialToDateString(serial, use1904System) {
    if (!Number.isFinite(serial) || serial < 0) {
      return '';
    }

    let milliseconds;

    if (use1904System) {
      milliseconds =
        Date.UTC(1904, 0, 1) +
        serial * 86400000;
    } else {
      milliseconds =
        Date.UTC(1899, 11, 30) +
        serial * 86400000;
    }

    const date = new Date(milliseconds);

    return [
      date.getUTCFullYear(),
      String(date.getUTCMonth() + 1).padStart(2, '0'),
      String(date.getUTCDate()).padStart(2, '0')
    ].join('-');
  }

  // ==========================================
  // 10. 셀 값 변환
  // ==========================================

  function getCellValue(cell, sharedStrings, styles, use1904System) {
    const type = cell.getAttribute('t');
    const styleIndex = Number(
      cell.getAttribute('s') || 0
    );

    if (type === 'inlineStr') {
      return Array.from(
        cell.getElementsByTagName('t')
      ).map(node => node.textContent || '').join('');
    }

    const valueNode = cell.getElementsByTagName('v')[0];

    if (!valueNode) return '';

    const rawValue = valueNode.textContent || '';

    if (type === 's') {
      return sharedStrings[Number(rawValue)] ?? '';
    }

    if (type === 'str') {
      return rawValue;
    }

    if (type === 'b') {
      return rawValue === '1' ? 'TRUE' : 'FALSE';
    }

    if (type === 'e') {
      return '';
    }

    if (rawValue === '') return '';

    const number = Number(rawValue);

    if (!Number.isFinite(number)) {
      return rawValue;
    }

    if (styles[styleIndex]) {
      return excelSerialToDateString(
        number,
        use1904System
      );
    }

    return number;
  }

  // ==========================================
  // 11. 시트 데이터 추출
  // ==========================================

  function parseSheet(
    xmlText,
    sharedStrings,
    styles,
    use1904System
  ) {
    const xml = parseXml(xmlText);

    const sheetData = xml.getElementsByTagName('sheetData')[0];

    if (!sheetData) {
      return [];
    }

    const rows = [];

    Array.from(
      sheetData.getElementsByTagName('row')
    ).forEach(rowElement => {
      const cells = Array.from(
        rowElement.getElementsByTagName('c')
      );

      const row = [];

      cells.forEach(cell => {
        const position = getCellPosition(
          cell.getAttribute('r')
        );

        if (!position) return;

        row[position.column] = getCellValue(
          cell,
          sharedStrings,
          styles,
          use1904System
        );
      });

      if (row.length > 0) {
        rows.push(row);
      }
    });

    return rows
      .map(row => row.map(value => value ?? ''))
      .filter(row => {
        return row.some(value => String(value).trim() !== '');
      });
  }

  // ==========================================
  // 12. 외부 공개
  // ==========================================

  Ledger.readXlsxFile = readXlsxFile;
  Ledger.excelSerialToDateString = excelSerialToDateString;

})(window);
