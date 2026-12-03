/**
 * 가계부 메인 화면 제어 모듈
 * - 파일 선택 및 드래그 앤 드롭 처리 (다중 파일 지원)
 * - 자동 컬럼 인식 실패 시 수동 매핑 화면 표시
 * - 요약 카드(총 수입/총 지출/합계) 및 거래 목록 표 렌더링
 * - localStorage 영속화 및 전체 삭제
 */
(function (global) {
  'use strict';

  const Ledger = (global.Ledger = global.Ledger || {});

  // 화면 상태
  let entries = [];
  let pendingMappingQueue = [];

  // DOM 요소 참조
  const el = {};

  /**
   * 숫자를 "12,000원" 형식으로 변환
   */
  function formatCurrency(amount) {
    return Number(amount || 0).toLocaleString('ko-KR') + '원';
  }

  /**
   * 파일 확장자(소문자) 추출
   */
  function getExtension(fileName) {
    const idx = fileName.lastIndexOf('.');
    return idx >= 0 ? fileName.slice(idx).toLowerCase() : '';
  }

  /**
   * 상태 안내 메시지 표시
   */
  function showStatus(messages, isError) {
    if (!messages || messages.length === 0) {
      el.statusMessage.hidden = true;
      el.statusMessage.textContent = '';
      el.statusMessage.classList.remove('is-error');
      return;
    }

    el.statusMessage.textContent = Array.isArray(messages) ? messages.join('\n') : messages;
    el.statusMessage.classList.toggle('is-error', Boolean(isError));
    el.statusMessage.hidden = false;
  }

  /**
   * 거래 목록을 최신 날짜가 위로 오도록 정렬하여 반환
   */
  function getSortedEntries(list) {
    return list
      .map((item, idx) => ({ item, idx }))
      .sort((a, b) => {
        if (a.item.date !== b.item.date) {
          return b.item.date.localeCompare(a.item.date);
        }
        return a.idx - b.idx;
      })
      .map((wrapped) => wrapped.item);
  }

  /**
   * 요약 카드 3개 및 거래 목록 표 렌더링
   */
  function renderLedger() {
    let totalIncome = 0;
    let totalExpense = 0;

    for (let i = 0; i < entries.length; i += 1) {
      totalIncome += entries[i].income;
      totalExpense += entries[i].expense;
    }

    const netTotal = totalIncome - totalExpense;

    el.totalIncome.textContent = formatCurrency(totalIncome);
    el.totalExpense.textContent = formatCurrency(totalExpense);
    el.netTotal.textContent = formatCurrency(netTotal);

    el.netTotal.classList.remove('income', 'expense');
    if (netTotal > 0) {
      el.netTotal.classList.add('income');
    } else if (netTotal < 0) {
      el.netTotal.classList.add('expense');
    }

    el.entryCount.textContent = '총 ' + entries.length.toLocaleString('ko-KR') + '건';

    // 테이블 본문 초기화 후 재렌더링
    el.ledgerTableBody.textContent = '';

    if (entries.length === 0) {
      const tr = document.createElement('tr');
      tr.className = 'empty-row';
      const td = document.createElement('td');
      td.colSpan = 5;
      td.textContent = '등록된 거래내역이 없습니다. 위에서 .xlsx 또는 .csv 파일을 올려주세요.';
      tr.appendChild(td);
      el.ledgerTableBody.appendChild(tr);
      return;
    }

    const sorted = getSortedEntries(entries);
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < sorted.length; i += 1) {
      const item = sorted[i];
      const tr = document.createElement('tr');

      const tdDate = document.createElement('td');
      tdDate.className = 'col-date';
      tdDate.textContent = item.date;

      const tdDesc = document.createElement('td');
      tdDesc.className = 'col-desc';
      tdDesc.textContent = item.description;

      const tdIncome = document.createElement('td');
      tdIncome.className = 'amount income';
      tdIncome.textContent = item.income !== 0 ? formatCurrency(item.income) : '';

      const tdExpense = document.createElement('td');
      tdExpense.className = 'amount expense';
      tdExpense.textContent = item.expense !== 0 ? formatCurrency(item.expense) : '';

      const tdSource = document.createElement('td');
      tdSource.className = 'col-source';
      tdSource.textContent = item.source;

      tr.appendChild(tdDate);
      tr.appendChild(tdDesc);
      tr.appendChild(tdIncome);
      tr.appendChild(tdExpense);
      tr.appendChild(tdSource);
      fragment.appendChild(tr);
    }

    el.ledgerTableBody.appendChild(fragment);
  }

  /**
   * 거래내역 추가 후 저장 및 화면 갱신
   */
  function appendEntries(newEntries) {
    if (!newEntries || newEntries.length === 0) {
      return;
    }
    entries = entries.concat(newEntries);
    const saved = Ledger.storage.saveEntries(entries);
    renderLedger();

    if (!saved) {
      showStatus('브라우저 저장 공간(localStorage)이 부족해 새로고침 시 유지되지 않을 수 있습니다.', true);
    }
  }

  /**
   * 수동 컬럼 매핑 화면의 열 선택 드롭다운 채우기
   */
  function populateColumnSelects(rows, headerIndex, suggestedMapping) {
    let maxCols = 0;
    const scanLimit = Math.min(rows.length, 20);
    for (let i = 0; i < scanLimit; i += 1) {
      if (rows[i].length > maxCols) {
        maxCols = rows[i].length;
      }
    }

    const headerRow = headerIndex >= 0 && rows[headerIndex] ? rows[headerIndex] : [];
    const selects = [
      { element: el.mapDateSelect, defaultIndex: suggestedMapping.date, emptyLabel: '선택 안 함' },
      { element: el.mapDescSelect, defaultIndex: suggestedMapping.description, emptyLabel: '선택 안 함' },
      { element: el.mapIncomeSelect, defaultIndex: suggestedMapping.income, emptyLabel: '없음' },
      { element: el.mapExpenseSelect, defaultIndex: suggestedMapping.expense, emptyLabel: '없음' }
    ];

    for (let s = 0; s < selects.length; s += 1) {
      const cfg = selects[s];
      const selectEl = cfg.element;
      selectEl.textContent = '';

      const noneOption = document.createElement('option');
      noneOption.value = '-1';
      noneOption.textContent = cfg.emptyLabel;
      selectEl.appendChild(noneOption);

      for (let col = 0; col < maxCols; col += 1) {
        const option = document.createElement('option');
        option.value = String(col);
        const headerText = String(headerRow[col] || '').trim();
        option.textContent = headerText ? (col + 1) + '열: ' + headerText : (col + 1) + '열';
        selectEl.appendChild(option);
      }

      if (cfg.defaultIndex >= 0 && cfg.defaultIndex < maxCols) {
        selectEl.value = String(cfg.defaultIndex);
      } else {
        selectEl.value = '-1';
      }
    }
  }

  /**
   * 수동 컬럼 매핑용 파일 앞부분 미리보기 표 렌더링
   */
  function renderMappingPreview(rows, selectedHeaderIndex) {
    el.mappingPreviewTable.textContent = '';
    const previewCount = Math.min(rows.length, 8);
    let maxCols = 0;

    for (let i = 0; i < previewCount; i += 1) {
      if (rows[i].length > maxCols) {
        maxCols = rows[i].length;
      }
    }

    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    const rowNumTh = document.createElement('th');
    rowNumTh.textContent = '행';
    headRow.appendChild(rowNumTh);

    for (let c = 0; c < maxCols; c += 1) {
      const th = document.createElement('th');
      th.textContent = (c + 1) + '열';
      headRow.appendChild(th);
    }
    thead.appendChild(headRow);
    el.mappingPreviewTable.appendChild(thead);

    const tbody = document.createElement('tbody');
    for (let r = 0; r < previewCount; r += 1) {
      const tr = document.createElement('tr');
      if (r === selectedHeaderIndex) {
        tr.className = 'is-header-row';
      }

      const tdIndex = document.createElement('td');
      tdIndex.textContent = String(r + 1);
      tr.appendChild(tdIndex);

      for (let c = 0; c < maxCols; c += 1) {
        const td = document.createElement('td');
        const val = String(rows[r][c] || '').trim();
        td.textContent = val.length > 24 ? val.slice(0, 24) + '...' : val;
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }

    el.mappingPreviewTable.appendChild(tbody);
  }

  /**
   * 대기열의 다음 파일에 대한 수동 매핑 화면 표시
   */
  function showNextManualMapping() {
    if (pendingMappingQueue.length === 0) {
      el.manualMappingSection.hidden = true;
      el.mappingError.hidden = true;
      return;
    }

    const task = pendingMappingQueue[0];
    const remainingText =
      pendingMappingQueue.length > 1 ? ' (대기 ' + pendingMappingQueue.length + '건)' : '';

    el.mappingDescription.textContent =
      '"' + task.source + '" 파일의 열을 자동으로 인식하지 못했습니다. 각 항목에 해당하는 열을 선택해 주세요.' + remainingText;
    el.mappingError.hidden = true;

    // 제목 줄 드롭다운 구성 (앞쪽 20줄)
    el.headerRowSelect.textContent = '';
    const noHeaderOpt = document.createElement('option');
    noHeaderOpt.value = '-1';
    noHeaderOpt.textContent = '제목 줄 없음 (1행부터 데이터)';
    el.headerRowSelect.appendChild(noHeaderOpt);

    const rowLimit = Math.min(task.rows.length, 20);
    for (let i = 0; i < rowLimit; i += 1) {
      const opt = document.createElement('option');
      opt.value = String(i);
      const summary = task.rows[i]
        .map((cell) => String(cell || '').trim())
        .filter(Boolean)
        .slice(0, 4)
        .join(' | ');
      opt.textContent = (i + 1) + '행: ' + (summary.length > 45 ? summary.slice(0, 45) + '...' : summary);
      el.headerRowSelect.appendChild(opt);
    }

    el.headerRowSelect.value = String(task.suggestedHeaderIndex);
    populateColumnSelects(task.rows, task.suggestedHeaderIndex, task.suggestedMapping);
    renderMappingPreview(task.rows, task.suggestedHeaderIndex);

    el.manualMappingSection.hidden = false;
  }

  /**
   * 수동 매핑에서 제목 줄 변경 시 열 이름과 미리보기 갱신
   */
  function handleHeaderRowChange() {
    if (pendingMappingQueue.length === 0) {
      return;
    }
    const task = pendingMappingQueue[0];
    const selectedHeaderIndex = Number(el.headerRowSelect.value);
    const currentMapping = {
      date: Number(el.mapDateSelect.value),
      description: Number(el.mapDescSelect.value),
      income: Number(el.mapIncomeSelect.value),
      expense: Number(el.mapExpenseSelect.value)
    };
    populateColumnSelects(task.rows, selectedHeaderIndex, currentMapping);
    renderMappingPreview(task.rows, selectedHeaderIndex);
  }

  /**
   * 수동 매핑 적용 버튼 처리
   */
  function handleApplyManualMapping() {
    if (pendingMappingQueue.length === 0) {
      return;
    }

    const task = pendingMappingQueue[0];
    const headerIndex = Number(el.headerRowSelect.value);
    const mapping = {
      date: Number(el.mapDateSelect.value),
      description: Number(el.mapDescSelect.value),
      income: Number(el.mapIncomeSelect.value),
      expense: Number(el.mapExpenseSelect.value)
    };

    if (mapping.date < 0 || mapping.description < 0) {
      el.mappingError.textContent = '날짜 열과 내용 열은 반드시 선택해야 합니다.';
      el.mappingError.hidden = false;
      return;
    }

    if (mapping.income < 0 && mapping.expense < 0) {
      el.mappingError.textContent = '입금 또는 출금 열 중 하나 이상을 선택해 주세요.';
      el.mappingError.hidden = false;
      return;
    }

    const extracted = Ledger.extractTransactions(task.rows, headerIndex, mapping, task.source);
    if (extracted.length === 0) {
      el.mappingError.textContent = '선택한 열에서 유효한 거래내역(날짜 형식 포함)을 찾지 못했습니다. 열 선택을 다시 확인해 주세요.';
      el.mappingError.hidden = false;
      return;
    }

    appendEntries(extracted);
    pendingMappingQueue.shift();
    showStatus('"' + task.source + '"에서 ' + extracted.length + '건의 거래내역을 추가했습니다.', false);
    showNextManualMapping();
  }

  /**
   * 수동 매핑 건너뛰기 버튼 처리
   */
  function handleSkipManualMapping() {
    if (pendingMappingQueue.length === 0) {
      return;
    }
    const skipped = pendingMappingQueue.shift();
    showStatus('"' + skipped.source + '" 파일 반영을 건너뛰었습니다.', false);
    showNextManualMapping();
  }

  /**
   * 업로드된 파일 목록 순차 처리
   */
  async function handleFiles(fileList) {
    const files = Array.from(fileList || []);
    if (files.length === 0) {
      return;
    }

    const notices = [];
    let hasError = false;
    let addedCount = 0;
    let processedFileCount = 0;

    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      const ext = getExtension(file.name);

      if (ext === '.xls') {
        notices.push(file.name + ': 엑셀에서 .xlsx로 다시 저장한 뒤 올려주세요.');
        hasError = true;
        continue;
      }

      if (ext !== '.xlsx' && ext !== '.csv') {
        notices.push(file.name + ': .xlsx 또는 .csv 파일만 지원합니다.');
        hasError = true;
        continue;
      }

      try {
        const rows =
          ext === '.xlsx'
            ? await Ledger.readXlsxFile(file)
            : await Ledger.readCsvFile(file);

        const parsed = Ledger.parseTableRows(rows, file.name);

        if (parsed.status === 'empty') {
          notices.push(file.name + ': 읽을 수 있는 데이터가 없습니다.');
          hasError = true;
        } else if (parsed.status === 'needs_mapping') {
          pendingMappingQueue.push(parsed);
          notices.push(file.name + ': 열 이름을 자동으로 찾지 못해 아래에서 직접 지정이 필요합니다.');
        } else if (parsed.entries.length === 0) {
          notices.push(file.name + ': 유효한 거래내역 행이 없습니다.');
          hasError = true;
        } else {
          appendEntries(parsed.entries);
          addedCount += parsed.entries.length;
          processedFileCount += 1;
        }
      } catch (err) {
        notices.push(file.name + ': ' + (err && err.message ? err.message : '파일을 읽는 중 오류가 발생했습니다.'));
        hasError = true;
      }
    }

    if (processedFileCount > 0) {
      notices.unshift(
        processedFileCount + '개 파일에서 ' + addedCount.toLocaleString('ko-KR') + '건의 거래내역을 불러왔습니다.'
      );
    }

    showStatus(notices, hasError && processedFileCount === 0);
    showNextManualMapping();
  }

  /**
   * 전체 삭제 버튼 처리
   */
  function handleClearAll() {
    if (entries.length === 0 && pendingMappingQueue.length === 0) {
      showStatus('삭제할 거래내역이 없습니다.', false);
      return;
    }

    const confirmed = global.confirm('저장된 거래내역을 모두 삭제하시겠습니까?');
    if (!confirmed) {
      return;
    }

    entries = [];
    pendingMappingQueue = [];
    Ledger.storage.clearEntries();
    renderLedger();
    showNextManualMapping();
    showStatus('모든 거래내역을 삭제했습니다.', false);
  }

  /**
   * 초기화 및 이벤트 바인딩
   */
  function init() {
    el.totalIncome = document.getElementById('totalIncome');
    el.totalExpense = document.getElementById('totalExpense');
    el.netTotal = document.getElementById('netTotal');
    el.entryCount = document.getElementById('entryCount');
    el.ledgerTableBody = document.getElementById('ledgerTableBody');
    el.dropZone = document.getElementById('dropZone');
    el.fileSelectBtn = document.getElementById('fileSelectBtn');
    el.fileInput = document.getElementById('fileInput');
    el.statusMessage = document.getElementById('statusMessage');
    el.clearAllBtn = document.getElementById('clearAllBtn');

    el.manualMappingSection = document.getElementById('manualMappingSection');
    el.mappingDescription = document.getElementById('mappingDescription');
    el.headerRowSelect = document.getElementById('headerRowSelect');
    el.mapDateSelect = document.getElementById('mapDateSelect');
    el.mapDescSelect = document.getElementById('mapDescSelect');
    el.mapIncomeSelect = document.getElementById('mapIncomeSelect');
    el.mapExpenseSelect = document.getElementById('mapExpenseSelect');
    el.mappingError = document.getElementById('mappingError');
    el.applyMappingBtn = document.getElementById('applyMappingBtn');
    el.skipMappingBtn = document.getElementById('skipMappingBtn');
    el.mappingPreviewTable = document.getElementById('mappingPreviewTable');

    // 저장된 데이터 복원
    entries = Ledger.storage.loadEntries();
    renderLedger();

    // 파일 선택 버튼
    el.fileSelectBtn.addEventListener('click', function () {
      el.fileInput.click();
    });

    el.fileInput.addEventListener('change', function (event) {
      handleFiles(event.target.files);
      // 같은 파일을 다시 선택할 수 있도록 값 초기화
      el.fileInput.value = '';
    });

    // 드래그 앤 드롭 이벤트
    el.dropZone.addEventListener('dragover', function (event) {
      event.preventDefault();
      el.dropZone.classList.add('is-dragover');
    });

    el.dropZone.addEventListener('dragleave', function (event) {
      if (!el.dropZone.contains(event.relatedTarget)) {
        el.dropZone.classList.remove('is-dragover');
      }
    });

    el.dropZone.addEventListener('drop', function (event) {
      event.preventDefault();
      el.dropZone.classList.remove('is-dragover');
      if (event.dataTransfer && event.dataTransfer.files) {
        handleFiles(event.dataTransfer.files);
      }
    });

    // 키보드 접근성 (Enter/Space로 파일 선택 열기)
    el.dropZone.addEventListener('keydown', function (event) {
      if (event.target === el.dropZone && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        el.fileInput.click();
      }
    });

    // 수동 매핑 이벤트
    el.headerRowSelect.addEventListener('change', handleHeaderRowChange);
    el.applyMappingBtn.addEventListener('click', handleApplyManualMapping);
    el.skipMappingBtn.addEventListener('click', handleSkipManualMapping);

    // 전체 삭제 버튼
    el.clearAllBtn.addEventListener('click', handleClearAll);
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
