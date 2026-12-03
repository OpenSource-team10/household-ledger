/**
 * 순수 JavaScript .xlsx 파일 리더
 * - 외부 라이브러리 없이 ZIP 구조 파싱 + DecompressionStream('deflate-raw') + DOMParser 사용
 * - sharedStrings, 인라인 문자열(inlineStr), 숫자, 엑셀 날짜 시리얼 값 지원
 * - 첫 번째 시트만 읽어 2차원 문자열 배열로 반환
 */
(function (global) {
  'use strict';

  const Ledger = (global.Ledger = global.Ledger || {});
  const utf8Decoder = new TextDecoder('utf-8');

  // 엑셀 기본 내장 날짜/시간 서식 번호 목록
  const BUILTIN_DATE_NUM_FMT_IDS = new Set([
    14, 15, 16, 17, 18, 19, 20, 21, 22,
    27, 28, 29, 30, 31, 32, 33, 34, 35, 36,
    45, 46, 47,
    50, 51, 52, 53, 54, 55, 56, 57, 58
  ]);

  /**
   * ZIP 파일에서 End of Central Directory(EOCD) 위치를 뒤에서부터 탐색
   */
  function findEocdOffset(view) {
    const minOffset = Math.max(0, view.byteLength - 65557);
    for (let i = view.byteLength - 22; i >= minOffset; i -= 1) {
      if (view.getUint32(i, true) === 0x06054b50) {
        return i;
      }
    }
    return -1;
  }

  /**
   * ZIP Central Directory를 읽어 파일명 -> 엔트리 메타데이터 맵 생성
   */
  function parseZipEntries(buffer) {
    const bytes = new Uint8Array(buffer);
    const view = new DataView(buffer);
    const eocdOffset = findEocdOffset(view);

    if (eocdOffset < 0) {
      throw new Error('올바른 .xlsx(ZIP) 파일 형식이 아닙니다.');
    }

    const totalEntries = view.getUint16(eocdOffset + 10, true);
    const cdOffset = view.getUint32(eocdOffset + 16, true);
    const entries = new Map();

    let offset = cdOffset;
    for (let i = 0; i < totalEntries; i += 1) {
      if (offset + 46 > view.byteLength || view.getUint32(offset, true) !== 0x02014b50) {
        throw new Error('ZIP 중앙 디렉터리 구조가 손상되었습니다.');
      }

      const compressionMethod = view.getUint16(offset + 10, true);
      const compressedSize = view.getUint32(offset + 20, true);
      const uncompressedSize = view.getUint32(offset + 24, true);
      const nameLength = view.getUint16(offset + 28, true);
      const extraLength = view.getUint16(offset + 30, true);
      const commentLength = view.getUint16(offset + 32, true);
      const localHeaderOffset = view.getUint32(offset + 42, true);

      const rawName = utf8Decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLength));
      const normalizedName = rawName.replace(/\\/g, '/').replace(/^\/+/, '');

      entries.set(normalizedName, {
        name: normalizedName,
        compressionMethod,
        compressedSize,
        uncompressedSize,
        localHeaderOffset
      });

      offset += 46 + nameLength + extraLength + commentLength;
    }

    return { bytes, view, entries };
  }

  /**
   * ZIP 내부의 특정 엔트리를 압축 해제하여 UTF-8 문자열로 반환
   */
  async function readZipEntryText(zip, entryName) {
    const entry = zip.entries.get(entryName);
    if (!entry) {
      return null;
    }

    const lh = entry.localHeaderOffset;
    if (lh + 30 > zip.view.byteLength || zip.view.getUint32(lh, true) !== 0x04034b50) {
      throw new Error('ZIP 파일 헤더를 읽을 수 없습니다.');
    }

    const nameLength = zip.view.getUint16(lh + 26, true);
    const extraLength = zip.view.getUint16(lh + 28, true);
    const dataStart = lh + 30 + nameLength + extraLength;
    const compressedData = zip.bytes.subarray(dataStart, dataStart + entry.compressedSize);

    let rawBytes;
    if (entry.compressionMethod === 0) {
      rawBytes = compressedData;
    } else if (entry.compressionMethod === 8) {
      if (typeof DecompressionStream === 'undefined') {
        throw new Error('이 브라우저는 DecompressionStream을 지원하지 않아 .xlsx 파일을 읽을 수 없습니다.');
      }
      const stream = new Blob([compressedData])
        .stream()
        .pipeThrough(new DecompressionStream('deflate-raw'));
      const decompressedBuffer = await new Response(stream).arrayBuffer();
      rawBytes = new Uint8Array(decompressedBuffer);
    } else {
      throw new Error('지원하지 않는 ZIP 압축 방식입니다. (방식: ' + entry.compressionMethod + ')');
    }

    return utf8Decoder.decode(rawBytes);
  }

  /**
   * XML 문자열을 DOM 문서로 파싱
   */
  function parseXml(xmlText) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlText, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length > 0) {
      throw new Error('.xlsx 내부 XML을 읽는 중 오류가 발생했습니다.');
    }
    return doc;
  }

  /**
   * 네임스페이스 접두사와 무관하게 로컬 태그명으로 자식/하위 요소 조회
   */
  function getElementsByLocalName(root, localName) {
    return Array.from(root.getElementsByTagNameNS('*', localName));
  }

  /**
   * 네임스페이스 접두사와 무관하게 로컬 속성명으로 속성값 조회
   */
  function getAttrByLocalName(element, localName) {
    if (!element || !element.attributes) {
      return null;
    }
    for (let i = 0; i < element.attributes.length; i += 1) {
      const attr = element.attributes[i];
      if (attr.localName === localName) {
        return attr.value;
      }
    }
    return null;
  }

  /**
   * <si> 또는 <is> 요소 내부의 텍스트 추출 (발음 기호 <rPh> 제외)
   */
  function extractRichText(container) {
    let result = '';
    const children = container.childNodes;
    for (let i = 0; i < children.length; i += 1) {
      const node = children[i];
      if (node.nodeType !== 1) {
        continue;
      }
      if (node.localName === 't') {
        result += node.textContent || '';
      } else if (node.localName === 'r') {
        const tNodes = getElementsByLocalName(node, 't');
        for (let j = 0; j < tNodes.length; j += 1) {
          result += tNodes[j].textContent || '';
        }
      }
    }
    return result;
  }

  /**
   * xl/sharedStrings.xml 파싱
   */
  function parseSharedStrings(xmlText) {
    if (!xmlText) {
      return [];
    }
    const doc = parseXml(xmlText);
    const siList = getElementsByLocalName(doc, 'si');
    return siList.map(extractRichText);
  }

  /**
   * 커스텀 엑셀 서식 문자열이 날짜 서식인지 판별
   */
  function isCustomDateFormatCode(formatCode) {
    if (!formatCode) {
      return false;
    }
    // 큰따옴표 리터럴, 대괄호 로캘/색상 지정, 백슬래시 이스케이프 제거
    const cleaned = formatCode
      .replace(/"[^"]*"/g, '')
      .replace(/\[[^\]]*\]/g, '')
      .replace(/\\./g, '')
      .toLowerCase();

    return /[yd]/.test(cleaned) || (/m/.test(cleaned) && /[hs]/.test(cleaned));
  }

  /**
   * xl/styles.xml 파싱하여 각 스타일 인덱스(s)가 날짜 서식인지 여부 배열 반환
   */
  function parseDateStyles(xmlText) {
    if (!xmlText) {
      return [];
    }
    const doc = parseXml(xmlText);
    const customFormats = new Map();

    const numFmtNodes = getElementsByLocalName(doc, 'numFmt');
    for (let i = 0; i < numFmtNodes.length; i += 1) {
      const id = Number(numFmtNodes[i].getAttribute('numFmtId'));
      const code = numFmtNodes[i].getAttribute('formatCode') || '';
      if (Number.isFinite(id)) {
        customFormats.set(id, code);
      }
    }

    const cellXfsList = getElementsByLocalName(doc, 'cellXfs');
    if (cellXfsList.length === 0) {
      return [];
    }

    const xfNodes = Array.from(cellXfsList[0].childNodes).filter(
      (node) => node.nodeType === 1 && node.localName === 'xf'
    );

    return xfNodes.map((xf) => {
      const numFmtId = Number(xf.getAttribute('numFmtId'));
      if (!Number.isFinite(numFmtId)) {
        return false;
      }
      if (BUILTIN_DATE_NUM_FMT_IDS.has(numFmtId)) {
        return true;
      }
      if (customFormats.has(numFmtId)) {
        return isCustomDateFormatCode(customFormats.get(numFmtId));
      }
      return false;
    });
  }

  /**
   * 엑셀 날짜 시리얼 숫자를 YYYY-MM-DD 문자열로 변환
   */
  function excelSerialToDateString(serial, use1904System) {
    if (!Number.isFinite(serial) || serial < 1) {
      return String(serial);
    }

    const wholeDays = Math.floor(serial);
    let utcMs;

    if (use1904System) {
      utcMs = Date.UTC(1904, 0, 1) + wholeDays * 86400000;
    } else {
      // 엑셀 1900년 윤년 버그(60번 = 1900-02-29) 보정
      const adjustedDays = wholeDays < 60 ? wholeDays + 1 : wholeDays;
      utcMs = Date.UTC(1899, 11, 30) + adjustedDays * 86400000;
    }

    const date = new Date(utcMs);
    if (Number.isNaN(date.getTime())) {
      return String(serial);
    }

    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');
    return year + '-' + month + '-' + day;
  }

  /**
   * 첫 번째 워크시트 경로 및 1904 날짜 체계 여부 확인
   */
  async function resolveFirstSheetInfo(zip) {
    let use1904System = false;
    let firstSheetPath = null;

    const workbookXml = await readZipEntryText(zip, 'xl/workbook.xml');
    if (workbookXml) {
      const wbDoc = parseXml(workbookXml);
      const wbPrNodes = getElementsByLocalName(wbDoc, 'workbookPr');
      if (wbPrNodes.length > 0 && wbPrNodes[0].getAttribute('date1904') === '1') {
        use1904System = true;
      }

      const sheetNodes = getElementsByLocalName(wbDoc, 'sheet');
      if (sheetNodes.length > 0) {
        const relId = getAttrByLocalName(sheetNodes[0], 'id');
        const relsXml = await readZipEntryText(zip, 'xl/_rels/workbook.xml.rels');

        if (relId && relsXml) {
          const relsDoc = parseXml(relsXml);
          const relNodes = getElementsByLocalName(relsDoc, 'Relationship');
          for (let i = 0; i < relNodes.length; i += 1) {
            if (relNodes[i].getAttribute('Id') === relId) {
              const target = (relNodes[i].getAttribute('Target') || '').replace(/\\/g, '/');
              if (target.startsWith('/')) {
                firstSheetPath = target.replace(/^\/+/, '');
              } else if (target.startsWith('xl/')) {
                firstSheetPath = target;
              } else {
                firstSheetPath = 'xl/' + target.replace(/^\.\//, '');
              }
              break;
            }
          }
        }
      }
    }

    // 경로를 찾지 못했으면 기본 시트 경로 탐색
    if (!firstSheetPath || !zip.entries.has(firstSheetPath)) {
      if (zip.entries.has('xl/worksheets/sheet1.xml')) {
        firstSheetPath = 'xl/worksheets/sheet1.xml';
      } else {
        for (const name of zip.entries.keys()) {
          if (/^xl\/worksheets\/sheet\d+\.xml$/i.test(name)) {
            firstSheetPath = name;
            break;
          }
        }
      }
    }

    if (!firstSheetPath || !zip.entries.has(firstSheetPath)) {
      throw new Error('.xlsx 파일에서 시트 데이터를 찾을 수 없습니다.');
    }

    return { firstSheetPath, use1904System };
  }

  /**
   * 셀 참조(예: "C5", "AA12")에서 0 기반 열 인덱스 계산
   */
  function cellRefToColIndex(ref) {
    const match = /^([A-Za-z]+)/.exec(ref || '');
    if (!match) {
      return -1;
    }
    const letters = match[1].toUpperCase();
    let index = 0;
    for (let i = 0; i < letters.length; i += 1) {
      index = index * 26 + (letters.charCodeAt(i) - 64);
    }
    return index - 1;
  }

  /**
   * 워크시트 XML을 2차원 배열로 변환
   */
  function parseWorksheet(xmlText, sharedStrings, dateStyles, use1904System) {
    const doc = parseXml(xmlText);
    const rowNodes = getElementsByLocalName(doc, 'row');
    const rows = [];

    for (let i = 0; i < rowNodes.length; i += 1) {
      const rowNode = rowNodes[i];
      const cellNodes = Array.from(rowNode.childNodes).filter(
        (node) => node.nodeType === 1 && node.localName === 'c'
      );

      const rowValues = [];
      let fallbackCol = 0;

      for (let j = 0; j < cellNodes.length; j += 1) {
        const cell = cellNodes[j];
        const ref = cell.getAttribute('r');
        const colIndex = ref ? cellRefToColIndex(ref) : fallbackCol;
        const targetCol = colIndex >= 0 ? colIndex : fallbackCol;
        fallbackCol = targetCol + 1;

        const type = cell.getAttribute('t') || '';
        const styleAttr = cell.getAttribute('s');
        const styleIndex = styleAttr !== null ? Number(styleAttr) : -1;

        let value = '';
        if (type === 'inlineStr') {
          const isNodes = getElementsByLocalName(cell, 'is');
          if (isNodes.length > 0) {
            value = extractRichText(isNodes[0]);
          }
        } else {
          const vNodes = getElementsByLocalName(cell, 'v');
          const rawText = vNodes.length > 0 ? vNodes[0].textContent || '' : '';

          if (type === 's') {
            const idx = Number(rawText);
            value = Number.isInteger(idx) && sharedStrings[idx] !== undefined ? sharedStrings[idx] : '';
          } else if (type === 'str' || type === 'e' || type === 'd') {
            value = rawText;
          } else if (type === 'b') {
            value = rawText === '1' ? 'TRUE' : 'FALSE';
          } else if (rawText !== '') {
            // 숫자 또는 날짜 시리얼 값 처리
            const num = Number(rawText);
            if (Number.isFinite(num) && styleIndex >= 0 && dateStyles[styleIndex]) {
              value = excelSerialToDateString(num, use1904System);
            } else {
              value = rawText;
            }
          }
        }

        rowValues[targetCol] = value;
      }

      // 빈 칸(sparse slot)을 빈 문자열로 채움
      for (let k = 0; k < rowValues.length; k += 1) {
        if (rowValues[k] === undefined) {
          rowValues[k] = '';
        }
      }

      const hasContent = rowValues.some((cellVal) => String(cellVal).trim() !== '');
      if (hasContent) {
        rows.push(rowValues);
      }
    }

    return rows;
  }

  /**
   * File 객체를 받아 .xlsx 첫 번째 시트를 2차원 배열로 반환
   */
  async function readXlsxFile(file) {
    const buffer = await file.arrayBuffer();
    const zip = parseZipEntries(buffer);

    const [sheetInfo, sharedStringsXml, stylesXml] = await Promise.all([
      resolveFirstSheetInfo(zip),
      readZipEntryText(zip, 'xl/sharedStrings.xml'),
      readZipEntryText(zip, 'xl/styles.xml')
    ]);

    const sheetXml = await readZipEntryText(zip, sheetInfo.firstSheetPath);
    if (!sheetXml) {
      throw new Error('첫 번째 시트 내용을 읽을 수 없습니다.');
    }

    const sharedStrings = parseSharedStrings(sharedStringsXml);
    const dateStyles = parseDateStyles(stylesXml);

    return parseWorksheet(sheetXml, sharedStrings, dateStyles, sheetInfo.use1904System);
  }

  Ledger.readXlsxFile = readXlsxFile;
  Ledger.excelSerialToDateString = excelSerialToDateString;
})(window);
