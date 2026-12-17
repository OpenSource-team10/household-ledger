
(function () {
  'use strict';

  // ==========================================
  // 1. 기본 설정
  // ==========================================

  const Ledger = window.Ledger;

  if (
    !Ledger ||
    !Ledger.storage ||
    !Ledger.monthly ||
    !Ledger.category ||
    !Ledger.categorySummary ||
    !Ledger.categoryBudget ||
    !Ledger.csvExporter ||
    !Ledger.calendar ||
    typeof Ledger.parseTableRows !== 'function'
  ) {
    console.error('Ledger 모듈을 불러오지 못했습니다.');
    return;
  }

  const STORAGE = Ledger.storage;
  const MONTHLY = Ledger.monthly;
  const CATEGORY = Ledger.category;
  const CATEGORY_SUMMARY = Ledger.categorySummary;
  const CATEGORY_BUDGET = Ledger.categoryBudget;
  const CSV_EXPORTER = Ledger.csvExporter;
  const CALENDAR = Ledger.calendar;

  let entries = STORAGE.loadEntries();
  let pendingMappings = [];
  let currentMapping = null;
  let selectedMonth = 'all';
  let viewMode = 'list';
  let calendarMonth = '';
  let selectedCalendarDate = '';
  let searchKeyword = '';
  let filterType = 'all';

  const uploadedFiles = new Set();
  const selectedEntryIds = new Set();
  let lastFilteredIds = [];

  // ==========================================
  // 2. HTML 요소 연결
  // ==========================================

  const elements = {
    exportCsvBtn: document.getElementById('exportCsvBtn'),
    clearAllBtn: document.getElementById('clearAllBtn'),

    monthFilter: document.getElementById('monthFilter'),
    monthResetBtn: document.getElementById('monthResetBtn'),
    monthSummaryNote: document.getElementById('monthSummaryNote'),

    totalIncome: document.getElementById('totalIncome'),
    totalExpense: document.getElementById('totalExpense'),
    netTotal: document.getElementById('netTotal'),

    categorySummaryMeta:
      document.getElementById('categorySummaryMeta'),

    categorySummaryList:
      document.getElementById('categorySummaryList'),

    categoryBudgetForm:
      document.getElementById('categoryBudgetForm'),

    catBudgetSelect:
      document.getElementById('catBudgetSelect'),

    catBudgetInput:
      document.getElementById('catBudgetInput'),

    catBudgetDeleteBtn:
      document.getElementById('catBudgetDeleteBtn'),

    dropZone: document.getElementById('dropZone'),
    fileSelectBtn: document.getElementById('fileSelectBtn'),
    fileInput: document.getElementById('fileInput'),

    statusMessage: document.getElementById('statusMessage'),

    manualMappingSection:
      document.getElementById('manualMappingSection'),

    mappingDescription:
      document.getElementById('mappingDescription'),

    headerRowSelect:
      document.getElementById('headerRowSelect'),

    mapDateSelect:
      document.getElementById('mapDateSelect'),

    mapDescSelect:
      document.getElementById('mapDescSelect'),

    mapIncomeSelect:
      document.getElementById('mapIncomeSelect'),

    mapExpenseSelect:
      document.getElementById('mapExpenseSelect'),

    mappingError:
      document.getElementById('mappingError'),

    applyMappingBtn:
      document.getElementById('applyMappingBtn'),

    skipMappingBtn:
      document.getElementById('skipMappingBtn'),

    mappingPreviewTable:
      document.getElementById('mappingPreviewTable'),

    entryCount:
      document.getElementById('entryCount'),

    viewModeListBtn:
      document.getElementById('viewModeListBtn'),

    viewModeCalendarBtn:
      document.getElementById('viewModeCalendarBtn'),

    calendarViewContainer:
      document.getElementById('calendarViewContainer'),

    calPrevMonthBtn:
      document.getElementById('calPrevMonthBtn'),

    calNextMonthBtn:
      document.getElementById('calNextMonthBtn'),

    calMonthTitle:
      document.getElementById('calMonthTitle'),

    calNoSpendBadge:
      document.getElementById('calNoSpendBadge'),

    calendarGrid:
      document.getElementById('calendarGrid'),

    calendarDateFilterBar:
      document.getElementById('calendarDateFilterBar'),

    calendarSelectedDateText:
      document.getElementById('calendarSelectedDateText'),

    calendarClearDateBtn:
      document.getElementById('calendarClearDateBtn'),

    selectAllCheckbox:
      document.getElementById('selectAllCheckbox'),

    bulkActionBar:
      document.getElementById('bulkActionBar'),

    bulkSelectedCount:
      document.getElementById('bulkSelectedCount'),

    bulkCategorySelect:
      document.getElementById('bulkCategorySelect'),

    bulkCategoryApplyBtn:
      document.getElementById('bulkCategoryApplyBtn'),

    bulkDeleteBtn:
      document.getElementById('bulkDeleteBtn'),

    bulkClearSelectionBtn:
      document.getElementById('bulkClearSelectionBtn'),

    ledgerTableBody:
      document.getElementById('ledgerTableBody')
  };

  // ==========================================
  // 3. 공통 함수
  // ==========================================

  function formatMoney(value) {
    return Number(value || 0).toLocaleString('ko-KR') + '원';
  }

  function showStatus(message, type = 'info') {
    if (!elements.statusMessage) return;

    elements.statusMessage.textContent = message || '';
    elements.statusMessage.dataset.type = type;
    elements.statusMessage.hidden = !message;
  }

  function escapeHTML(value) {
    return String(value ?? '').replace(
      /[&<>"']/g,
      character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
      })[character]
    );
  }

  function makeFileKey(file) {
    return [
      file.name,
      file.size,
      file.lastModified
    ].join('_');
  }

  function refreshEntries() {
    entries = STORAGE.loadEntries();
  }

  // ==========================================
  // 4. 월별 조회 옵션 및 거래 합계 계산
  // ==========================================

  function updateMonthMeta() {
    if (elements.monthFilter) {
      elements.monthFilter.value = selectedMonth;
    }

    if (elements.monthResetBtn) {
      elements.monthResetBtn.hidden = selectedMonth === 'all';
    }

    if (elements.monthSummaryNote) {
      elements.monthSummaryNote.textContent =
        MONTHLY.formatMonthLabel(selectedMonth) + ' 기준';
    }
  }

  function renderMonthOptions() {
    const select = elements.monthFilter;
    const availableMonths = MONTHLY.getAvailableMonths(entries);
    const hasSelected =
      selectedMonth === 'all' ||
      availableMonths.some(item => item.month === selectedMonth);

    if (!hasSelected) {
      selectedMonth = 'all';
    }

    if (select) {
      select.innerHTML = '';

      const allOption = document.createElement('option');
      allOption.value = 'all';
      allOption.textContent = entries.length > 0
        ? `전체 기간 (${entries.length}건)`
        : '전체 기간';
      select.appendChild(allOption);

      availableMonths.forEach(item => {
        const option = document.createElement('option');
        option.value = item.month;
        option.textContent =
          `${MONTHLY.formatMonthLabel(item.month)} (${item.count}건)`;
        select.appendChild(option);
      });
    }

    updateMonthMeta();
  }

  function renderSummary() {
    const monthlyEntries = MONTHLY.filterEntriesByMonth(
      entries,
      selectedMonth
    );

    const { income, expense, balance } =
      MONTHLY.calculateSummary(monthlyEntries);

    if (elements.totalIncome) {
      elements.totalIncome.textContent = formatMoney(income);
    }

    if (elements.totalExpense) {
      elements.totalExpense.textContent = formatMoney(expense);
    }

    if (elements.netTotal) {
      elements.netTotal.textContent = formatMoney(balance);
      elements.netTotal.classList.remove('income', 'expense');
      if (balance > 0) {
        elements.netTotal.classList.add('income');
      } else if (balance < 0) {
        elements.netTotal.classList.add('expense');
      }
    }
    
    window.dispatchEvent(new CustomEvent('ledger:updated', {
      detail: { selectedMonth, income, expense, balance }
    }));
  }

  function populateCategoryBudgetSelect() {
    const select = elements.catBudgetSelect;
    if (!select) return;

    select.innerHTML = '';
    CATEGORY.CATEGORIES
      .filter(name => name !== '급여·수입')
      .forEach(name => {
        const option = document.createElement('option');
        option.value = name;
        option.textContent = name;
        select.appendChild(option);
      });
  }

  function syncCategoryBudgetForm() {
    const select = elements.catBudgetSelect;
    const input = elements.catBudgetInput;
    const deleteBtn = elements.catBudgetDeleteBtn;
    if (!select) return;

    const budgets = CATEGORY_BUDGET.getMonthBudgets(selectedMonth);
    const currentAmount = Number(budgets[select.value] || 0);

    if (input && document.activeElement !== input) {
      input.value = currentAmount > 0 ? String(currentAmount) : '';
    }

    if (deleteBtn) {
      deleteBtn.hidden = !(currentAmount > 0);
    }
  }

  function renderCategorySummary() {
    if (!elements.categorySummaryList) return;

    syncCategoryBudgetForm();

    const monthlyEntries = MONTHLY.filterEntriesByMonth(
      entries,
      selectedMonth
    );

    const { totalExpense, items } =
      CATEGORY_SUMMARY.aggregateExpensesByCategory(monthlyEntries);

    const monthBudgets = CATEGORY_BUDGET.getMonthBudgets(selectedMonth);

    // 지출이 있는 항목과 세부 예산이 설정된 항목을 통합
    const mergedMap = new Map();
    items.forEach(item => {
      mergedMap.set(item.category, { ...item });
    });

    Object.keys(monthBudgets).forEach(cat => {
      if (!mergedMap.has(cat) && Number(monthBudgets[cat]) > 0) {
        mergedMap.set(cat, {
          category: cat,
          amount: 0,
          count: 0,
          percent: 0
        });
      }
    });

    const mergedItems = Array.from(mergedMap.values()).sort((a, b) => {
      if (b.amount !== a.amount) {
        return b.amount - a.amount;
      }
      return a.category.localeCompare(b.category, 'ko');
    });

    if (elements.categorySummaryMeta) {
      const periodLabel = MONTHLY.formatMonthLabel(selectedMonth);
      elements.categorySummaryMeta.textContent =
        `${periodLabel} 지출 합계 ${formatMoney(totalExpense)}`;
    }

    elements.categorySummaryList.innerHTML = '';

    if (mergedItems.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'category-bar-empty';
      empty.textContent = '표시할 지출 내역이 없습니다.';
      elements.categorySummaryList.appendChild(empty);
      return;
    }

    mergedItems.forEach(item => {
      const budgetAmount = Number(monthBudgets[item.category] || 0);
      const evalInfo = CATEGORY_BUDGET.evaluate(item.amount, budgetAmount);

      const wrapper = document.createElement('div');
      wrapper.className = 'category-bar-item';

      const row = document.createElement('div');
      row.className = 'category-bar-row';

      if (evalInfo) {
        const widthPercent = Math.max(0, Math.min(100, evalInfo.ratio));
        const statusClass = `is-${evalInfo.status}`;
        const statusTextClass = `cat-status-${evalInfo.status}`;
        const statusTag =
          evalInfo.status === 'over'
            ? `초과 +${formatMoney(Math.abs(evalInfo.diff))}`
            : (evalInfo.status === 'warn'
              ? `주의 · 남은 예산 ${formatMoney(evalInfo.diff)}`
              : `남은 예산 ${formatMoney(evalInfo.diff)}`);

        row.innerHTML = `
          <div class="category-bar-label">
            ${escapeHTML(item.category)}
            <span class="category-bar-count">(${item.count}건)</span>
          </div>
          <div class="category-bar-track" aria-hidden="true">
            <div class="category-bar-fill ${statusClass}" style="width:${widthPercent}%"></div>
          </div>
          <div class="category-bar-value ${evalInfo.status === 'over' ? 'expense' : ''}">
            ${formatMoney(item.amount)}<span class="category-bar-percent">${CATEGORY_SUMMARY.formatPercent(evalInfo.ratio)}</span>
          </div>
        `;

        const meta = document.createElement('div');
        meta.className = 'category-budget-meta';
        meta.innerHTML = `
          <span>세부 예산 ${formatMoney(evalInfo.budget)} 중 ${formatMoney(evalInfo.spent)} 사용 (${CATEGORY_SUMMARY.formatPercent(evalInfo.ratio)})</span>
          <span class="${statusTextClass}">${statusTag}</span>
        `;

        wrapper.appendChild(row);
        wrapper.appendChild(meta);
      } else {
        const widthPercent = Math.max(0, Math.min(100, item.percent));

        row.innerHTML = `
          <div class="category-bar-label">
            ${escapeHTML(item.category)}
            <span class="category-bar-count">(${item.count}건)</span>
          </div>
          <div class="category-bar-track" aria-hidden="true">
            <div class="category-bar-fill" style="width:${widthPercent}%"></div>
          </div>
          <div class="category-bar-value expense">
            ${formatMoney(item.amount)}<span class="category-bar-percent">${CATEGORY_SUMMARY.formatPercent(item.percent)}</span>
          </div>
        `;

        wrapper.appendChild(row);
      }

      elements.categorySummaryList.appendChild(wrapper);
    });
  }

// ==========================================
  // 5. 검색 및 필터 UI 생성
  // ==========================================

  function createFilterUI() {
    if (document.getElementById('ledgerFilterArea')) {
      return;
    }

    const table = elements.ledgerTableBody?.closest('table');

    if (!table) return;

    const area = document.createElement('div');
    area.id = 'ledgerFilterArea';

    area.innerHTML = `
      <div class="filter-bar">
        <input
          id="ledgerSearch"
          class="filter-input"
          type="search"
          placeholder="거래 내용 검색"
          aria-label="거래 내용 검색"
        />

        <select
          id="ledgerTypeFilter"
          class="filter-select"
          aria-label="거래 유형 필터"
        >
          <option value="all">전체 거래</option>
          <option value="income">수입</option>
          <option value="expense">지출</option>
          <option value="bank">은행</option>
          <option value="card">카드</option>
        </select>

        <select
          id="ledgerSortOrder"
          class="filter-select"
          aria-label="정렬 기준"
        >
          <option value="date_desc">최신순</option>
          <option value="date_asc">오래된순</option>
          <option value="amount_desc">금액 높은순</option>
        </select>

        <div class="filter-date-range">
          <input
            id="ledgerStartDate"
            class="filter-date"
            type="date"
            aria-label="시작 날짜"
          />
          <span class="filter-date-sep" aria-hidden="true">~</span>
          <input
            id="ledgerEndDate"
            class="filter-date"
            type="date"
            aria-label="종료 날짜"
          />
        </div>

        <button
          type="button"
          id="ledgerFilterResetBtn"
          class="btn"
          disabled
        >필터 초기화</button>
      </div>
    `;

    table.parentNode.insertBefore(area, table);

    const searchInput = area.querySelector('#ledgerSearch');
    const typeSelect = area.querySelector('#ledgerTypeFilter');
    const sortSelect = area.querySelector('#ledgerSortOrder');
    const startDateInput = area.querySelector('#ledgerStartDate');
    const endDateInput = area.querySelector('#ledgerEndDate');
    const resetBtn = area.querySelector('#ledgerFilterResetBtn');

    function updateFilterResetButton() {
      const hasActiveFilter = Boolean(
        searchInput.value ||
        typeSelect.value !== 'all' ||
        sortSelect.value !== 'date_desc' ||
        startDateInput.value ||
        endDateInput.value
      );
      resetBtn.disabled = !hasActiveFilter;
    }

    searchInput.addEventListener('input', event => {
      searchKeyword = event.target.value.toLowerCase();
      updateFilterResetButton();
      renderLedger();
    });

    typeSelect.addEventListener('change', event => {
      filterType = event.target.value;
      updateFilterResetButton();
      renderLedger();
    });

    sortSelect.addEventListener('change', () => {
      updateFilterResetButton();
      renderLedger();
    });

    startDateInput.addEventListener('change', () => {
      updateFilterResetButton();
      renderLedger();
    });

    endDateInput.addEventListener('change', () => {
      updateFilterResetButton();
      renderLedger();
    });

    resetBtn.addEventListener('click', () => {
      searchKeyword = '';
      filterType = 'all';
      searchInput.value = '';
      typeSelect.value = 'all';
      sortSelect.value = 'date_desc';
      startDateInput.value = '';
      endDateInput.value = '';
      updateFilterResetButton();
      renderLedger();
    });
  }

  // ==========================================
  // 6. 거래 목록 표시
  // ==========================================

  function getFilteredEntries() {
    const area = document.getElementById('ledgerFilterArea');

    const startDate = area?.querySelector('#ledgerStartDate')?.value || '';
    const endDate = area?.querySelector('#ledgerEndDate')?.value || '';
    const sortOrder = area?.querySelector('#ledgerSortOrder')?.value || 'date_desc';

    const monthlyEntries = MONTHLY.filterEntriesByMonth(
      entries,
      selectedMonth
    );

    const filtered = monthlyEntries.filter(entry => {
      const text = (
        entry.description + ' ' +
        entry.source + ' ' +
        (entry.category || '')
      ).toLowerCase();

      if (
        searchKeyword &&
        !text.includes(searchKeyword)
      ) {
        return false;
      }

      if (
        filterType === 'income' &&
        entry.income <= 0
      ) {
        return false;
      }

      if (
        filterType === 'expense' &&
        entry.expense <= 0
      ) {
        return false;
      }

      if (
        filterType === 'bank' &&
        entry.sourceType !== 'bank'
      ) {
        return false;
      }

      if (
        filterType === 'card' &&
        entry.sourceType !== 'card'
      ) {
        return false;
      }

      const normalizedDate = Ledger.normalizeDate(entry.date);

      if (viewMode === 'calendar') {
        if (selectedCalendarDate && normalizedDate !== selectedCalendarDate) {
          return false;
        }
        if (!selectedCalendarDate && calendarMonth && !normalizedDate.startsWith(calendarMonth + '-')) {
          return false;
        }
      }

      if (startDate && normalizedDate < startDate) {
        return false;
      }

      if (endDate && normalizedDate > endDate) {
        return false;
      }

      return true;
    });

    filtered.sort((a, b) => {
      if (sortOrder === 'date_asc') {
        return String(a.date).localeCompare(String(b.date));
      }

      if (sortOrder === 'amount_desc') {
        const amountA = Math.max(Number(a.income || 0), Number(a.expense || 0));
        const amountB = Math.max(Number(b.income || 0), Number(b.expense || 0));
        if (amountB !== amountA) {
          return amountB - amountA;
        }
      }

      return String(b.date).localeCompare(String(a.date));
    });

    return filtered;
  }

  function populateBulkCategorySelect() {
    const select = elements.bulkCategorySelect;
    if (!select) return;

    select.innerHTML = '';
    CATEGORY.CATEGORIES.forEach(name => {
      const option = document.createElement('option');
      option.value = name;
      option.textContent = name;
      select.appendChild(option);
    });
  }

  function syncBulkUI(visibleIds) {
    const visibleSet = new Set(visibleIds);
    Array.from(selectedEntryIds).forEach(id => {
      if (!visibleSet.has(id)) {
        selectedEntryIds.delete(id);
      }
    });

    const selectedCount = selectedEntryIds.size;
    const totalVisible = visibleIds.length;

    if (elements.selectAllCheckbox) {
      elements.selectAllCheckbox.disabled = totalVisible === 0;
      elements.selectAllCheckbox.checked =
        totalVisible > 0 && selectedCount === totalVisible;
      elements.selectAllCheckbox.indeterminate =
        selectedCount > 0 && selectedCount < totalVisible;
    }

    if (elements.bulkSelectedCount) {
      elements.bulkSelectedCount.textContent =
        `${selectedCount.toLocaleString('ko-KR')}건 선택됨`;
    }

    if (elements.bulkActionBar) {
      elements.bulkActionBar.hidden = selectedCount === 0;
    }
  }

  function renderLedger() {
    if (!elements.ledgerTableBody) return;

    const filtered = getFilteredEntries();
    lastFilteredIds = filtered.map(entry => entry.id);
    syncBulkUI(lastFilteredIds);

    elements.ledgerTableBody.innerHTML = '';

    if (filtered.length === 0) {
      const emptyRow = document.createElement('tr');
      emptyRow.className = 'empty-row';
      const emptyText = entries.length === 0
        ? '등록된 거래내역이 없습니다. 위에서 .xlsx 또는 .csv 파일을 올려주세요.'
        : '선택한 조건에 해당하는 거래내역이 없습니다.';
      emptyRow.innerHTML = `<td colspan="7">${emptyText}</td>`;
      elements.ledgerTableBody.appendChild(emptyRow);
    }

    filtered.forEach(entry => {
      const row = document.createElement('tr');

      const sourceLabel =
        entry.sourceType === 'card'
          ? '카드'
          : '은행';

      const currentCategory = CATEGORY.normalizeCategory(
        entry.category,
        entry.description,
        { income: entry.income, expense: entry.expense }
      );

      const categoryOptions = CATEGORY.CATEGORIES.map(name => {
        const selectedAttr = name === currentCategory ? ' selected' : '';
        return `<option value="${escapeHTML(name)}"${selectedAttr}>${escapeHTML(name)}</option>`;
      }).join('');

      const checkedAttr = selectedEntryIds.has(entry.id) ? ' checked' : '';

      row.innerHTML = `
        <td class="col-select">
          <input
            type="checkbox"
            data-action="select-row"
            data-id="${escapeHTML(entry.id)}"
            aria-label="${escapeHTML(entry.description)} 선택"${checkedAttr}
          />
        </td>

        <td class="col-date">${escapeHTML(entry.date)}</td>

        <td class="col-desc">${escapeHTML(entry.description)}</td>

        <td class="col-category">
          <select
            class="category-select"
            data-action="category"
            data-id="${escapeHTML(entry.id)}"
            aria-label="카테고리 선택"
          >${categoryOptions}</select>
        </td>

        <td class="amount income">${entry.income > 0
          ? formatMoney(entry.income)
          : '-'
        }</td>

        <td class="amount expense">${entry.expense > 0
          ? formatMoney(entry.expense)
          : '-'
        }</td>

        <td class="col-source">
          ${escapeHTML(sourceLabel)}
          <br>
          <small>${escapeHTML(entry.source)}</small>
          <br>
          <button
            type="button"
            class="btn btn-sm"
            data-action="edit"
            data-id="${escapeHTML(entry.id)}"
          >수정</button>

          <button
            type="button"
            class="btn btn-sm btn-danger"
            data-action="delete"
            data-id="${escapeHTML(entry.id)}"
          >삭제</button>
        </td>
      `;

      elements.ledgerTableBody.appendChild(row);
    });

    if (elements.entryCount) {
      elements.entryCount.textContent =
        `총 ${filtered.length.toLocaleString('ko-KR')}건`;
    }
  }

  // ==========================================
  // 7. 화면 전체 갱신
  // ==========================================

  function updateViewModeButtons() {
    const isCalendar = viewMode === 'calendar';

    if (elements.viewModeListBtn) {
      elements.viewModeListBtn.classList.toggle('is-active', !isCalendar);
      elements.viewModeListBtn.setAttribute('aria-pressed', String(!isCalendar));
    }

    if (elements.viewModeCalendarBtn) {
      elements.viewModeCalendarBtn.classList.toggle('is-active', isCalendar);
      elements.viewModeCalendarBtn.setAttribute('aria-pressed', String(isCalendar));
    }

    if (elements.calendarViewContainer) {
      elements.calendarViewContainer.hidden = !isCalendar;
    }
  }

  function renderCalendarView() {
    updateViewModeButtons();

    if (viewMode !== 'calendar' || !elements.calendarGrid) {
      return;
    }

    if (!calendarMonth || (selectedMonth !== 'all' && calendarMonth !== selectedMonth)) {
      calendarMonth = CALENDAR.resolveDisplayMonth(entries, selectedMonth);
    }

    if (selectedCalendarDate && !selectedCalendarDate.startsWith(calendarMonth + '-')) {
      selectedCalendarDate = '';
    }

    if (elements.calMonthTitle) {
      elements.calMonthTitle.textContent = MONTHLY.formatMonthLabel(calendarMonth);
    }

    const { dailyMap, noSpendDays } = CALENDAR.aggregateDailyTotals(entries, calendarMonth);

    if (elements.calNoSpendBadge) {
      elements.calNoSpendBadge.textContent = `무지출 ${noSpendDays}일`;
    }

    const cells = CALENDAR.buildCalendarCells(calendarMonth);
    elements.calendarGrid.innerHTML = '';

    cells.forEach(cell => {
      if (!cell) {
        const blank = document.createElement('div');
        blank.className = 'calendar-day is-empty';
        blank.setAttribute('aria-hidden', 'true');
        elements.calendarGrid.appendChild(blank);
        return;
      }

      const totals = dailyMap.get(cell.date) || { income: 0, expense: 0, count: 0 };
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'calendar-day';
      btn.dataset.date = cell.date;
      if (selectedCalendarDate === cell.date) {
        btn.classList.add('is-selected');
      }
      btn.setAttribute(
        'aria-label',
        `${cell.date} 수입 ${formatMoney(totals.income)} 지출 ${formatMoney(totals.expense)}`
      );

      const incomeHtml = totals.income > 0
        ? `<span class="calendar-day-income">+${totals.income.toLocaleString('ko-KR')}</span>`
        : '';
      const expenseHtml = totals.expense > 0
        ? `<span class="calendar-day-expense">-${totals.expense.toLocaleString('ko-KR')}</span>`
        : '';

      btn.innerHTML = `
        <span class="calendar-day-num">${cell.day}</span>
        <span class="calendar-day-totals">${incomeHtml}${expenseHtml}</span>
      `;

      elements.calendarGrid.appendChild(btn);
    });

    if (elements.calendarDateFilterBar) {
      elements.calendarDateFilterBar.hidden = !selectedCalendarDate;
    }

    if (elements.calendarSelectedDateText && selectedCalendarDate) {
      elements.calendarSelectedDateText.textContent =
        `${selectedCalendarDate} 상세 거래내역`;
    }
  }

  function renderAll() {
    refreshEntries();
    renderMonthOptions();
    renderSummary();
    renderCategorySummary();
    renderCalendarView();
    renderLedger();
  }

  Ledger.refreshApp = renderAll;

  // ==========================================
  // 8. 파일 읽기
  // ==========================================

  async function readFile(file) {
    const extension = file.name
      .split('.')
      .pop()
      .toLowerCase();

    if (extension === 'csv') {
      return Ledger.readCsvFile(file);
    }

    if (extension === 'xlsx') {
      return Ledger.readXlsxFile(file);
    }

    if (extension === 'xls') {
      throw new Error(
        '구형 XLS 파일은 현재 지원하지 않습니다. XLSX 또는 CSV로 저장해 주세요.'
      );
    }

    throw new Error(
      '지원하지 않는 파일 형식입니다.'
    );
  }

  // ==========================================
  // 9. 파일 업로드 처리
  // ==========================================

  async function handleFiles(fileList) {
    const files = Array.from(fileList || []);

    if (files.length === 0) return;

    let successCount = 0;
    let failedCount = 0;

    showStatus('파일을 분석하고 있습니다.');

    for (const file of files) {
      const fileKey = makeFileKey(file);

      if (uploadedFiles.has(fileKey)) {
        showStatus(
          file.name + ' 파일은 이미 업로드한 파일입니다.',
          'warning'
        );
        continue;
      }

      try {
        const rows = await readFile(file);

        const result = Ledger.parseTableRows(
          rows,
          file.name
        );

        if (result.status === 'ok') {
          const saved = saveImportedEntries(result.entries);

          if (saved) {
            uploadedFiles.add(fileKey);
            successCount++;
          } else {
            failedCount++;
          }

        } else if (result.status === 'needs_mapping') {
          pendingMappings.push({
            file,
            fileKey,
            rows,
            source: file.name,
            suggestedHeaderIndex: result.suggestedHeaderIndex,
            suggestedMapping: result.suggestedMapping || {}
          });

        } else {
          failedCount++;
        }

      } catch (error) {
        console.error(file.name, error);
        failedCount++;

        showStatus(
          file.name + ': ' + error.message,
          'error'
        );
      }
    }

    renderAll();
    showNextMapping();

    if (!currentMapping) {
      showStatus(
        `업로드 완료: ${successCount}개 파일 처리, ${failedCount}개 파일 실패`,
        failedCount ? 'warning' : 'success'
      );
    } else {
      showStatus(
        '자동 분석이 어려운 파일의 열을 지정해 주세요.',
        'warning'
      );
    }
  }

  // ==========================================
  // 10. 거래 저장
  // ==========================================

  function saveImportedEntries(importedEntries) {
    if (!Array.isArray(importedEntries)) {
      return false;
    }

    const current = STORAGE.loadEntries();

    // 기존 ID와 동일한 거래만 중복 제외
    const existingIds = new Set(
      current.map(entry => entry.id)
    );

    const newEntries = importedEntries.filter(entry => {
      return !existingIds.has(entry.id);
    });

    if (newEntries.length === 0) {
      return true;
    }

    const success = STORAGE.saveEntries([
      ...current,
      ...newEntries
    ]);

    if (!success) {
      showStatus(
        '저장에 실패했습니다. 브라우저 저장 공간을 확인해 주세요.',
        'error'
      );

      return false;
    }

    return true;
  }

  // ==========================================
  // 11. 수동 매핑 화면
  // ==========================================

  function showNextMapping() {
    if (currentMapping || pendingMappings.length === 0) {
      if (
        !currentMapping &&
        pendingMappings.length === 0 &&
        elements.manualMappingSection
      ) {
        elements.manualMappingSection.hidden = true;
      }

      return;
    }

    currentMapping = pendingMappings.shift();

    renderMappingForm(currentMapping);
  }

  function renderMappingForm(mappingData) {
    const section = elements.manualMappingSection;

    if (!section) return;

    section.hidden = false;

    if (elements.mappingDescription) {
      elements.mappingDescription.textContent =
        mappingData.source +
        ' 파일의 날짜, 내용, 수입, 지출 열을 지정해 주세요.';
    }

    const rows = mappingData.rows;
    const suggestedHeader = Number(
      mappingData.suggestedHeaderIndex ?? 0
    );

    const headerSelect = elements.headerRowSelect;

    headerSelect.innerHTML = '';

    rows.slice(0, 20).forEach((row, index) => {
      const option = document.createElement('option');

      option.value = String(index);
      option.textContent =
        ` ${index + 1}행: ` +
        row.slice(0, 5).join(' / ');

      headerSelect.appendChild(option);
    });

    headerSelect.value = String(suggestedHeader);

    updateMappingColumns(
      mappingData.suggestedMapping
    );

    headerSelect.onchange = () => {
      updateMappingColumns({});
      renderMappingPreview();
    };

    renderMappingPreview();
  }

  function updateMappingColumns(suggested = {}) {
    const rows = currentMapping.rows;
    const headerIndex = Number(elements.headerRowSelect.value);
    const headers = rows[headerIndex] || [];

    const selects = [
      elements.mapDateSelect,
      elements.mapDescSelect,
      elements.mapIncomeSelect,
      elements.mapExpenseSelect
    ];

    selects.forEach(select => {
      if (!select) return;

      select.innerHTML = '';

      const emptyOption = document.createElement('option');
      emptyOption.value = '';
      emptyOption.textContent = '선택 안 함';

      select.appendChild(emptyOption);

      headers.forEach((header, index) => {
        const option = document.createElement('option');

        option.value = String(index);
        option.textContent =
          `${index + 1}. ${cleanValue(header)}`;

        select.appendChild(option);
      });
    });

    setSelectValue(elements.mapDateSelect, suggested.date);
    setSelectValue(elements.mapDescSelect, suggested.description);
    setSelectValue(elements.mapIncomeSelect, suggested.income);
    setSelectValue(elements.mapExpenseSelect, suggested.expense);
  }

  function setSelectValue(select, value) {
    if (!select || value === null || value === undefined) return;

    const option = Array.from(select.options).find(
      item => item.value === String(value)
    );

    if (option) {
      select.value = String(value);
    }
  }

  function cleanValue(value) {
    return String(value ?? '').trim();
  }

  // ==========================================
  // 12. 미리보기
  // ==========================================

  function renderMappingPreview() {
    if (!elements.mappingPreviewTable || !currentMapping) {
      return;
    }

    const rows = currentMapping.rows;
    const headerIndex = Number(elements.headerRowSelect.value);

    const previewRows = rows.slice(
      headerIndex,
      headerIndex + 5
    );

    const table = elements.mappingPreviewTable;

    table.innerHTML = '';

    previewRows.forEach(row => {
      const tr = document.createElement('tr');

      row.forEach(cell => {
        const td = document.createElement('td');
        td.textContent = cleanValue(cell);
        tr.appendChild(td);
      });

      table.appendChild(tr);
    });
  }

  // ==========================================
  // 13. 수동 매핑 적용
  // ==========================================

  function applyManualMapping() {
    if (!currentMapping) return;

    const headerIndex = Number(elements.headerRowSelect.value);

    const mapping = {
      date: getSelectIndex(elements.mapDateSelect),
      description: getSelectIndex(elements.mapDescSelect),
      income: getSelectIndex(elements.mapIncomeSelect),
      expense: getSelectIndex(elements.mapExpenseSelect)
    };

    if (
      mapping.date === null ||
      mapping.description === null ||
      (
        mapping.income === null &&
        mapping.expense === null
      )
    ) {
      if (elements.mappingError) {
        elements.mappingError.textContent =
          '날짜, 거래 내용, 수입 또는 지출 열을 지정해 주세요.';
      }

      return;
    }

    const result = Ledger.extractTransactions(
      currentMapping.rows,
      headerIndex,
      mapping,
      currentMapping.source
    );

    if (result.length === 0) {
      if (elements.mappingError) {
        elements.mappingError.textContent =
          '거래내역을 찾지 못했습니다. 열 선택을 확인해 주세요.';
      }

      return;
    }

    const saved = saveImportedEntries(result);

    if (!saved) return;

    uploadedFiles.add(currentMapping.fileKey);

    currentMapping = null;

    if (elements.mappingError) {
      elements.mappingError.textContent = '';
    }

    if (elements.manualMappingSection) {
      elements.manualMappingSection.hidden = true;
    }

    renderAll();

    showNextMapping();

    showStatus(
      '수동 매핑 거래내역이 저장되었습니다.',
      'success'
    );
  }

  function getSelectIndex(select) {
    if (!select || select.value === '') {
      return null;
    }

    const value = Number(select.value);

    return Number.isInteger(value) ? value : null;
  }

  // ==========================================
  // 14. 수동 매핑 건너뛰기
  // ==========================================

  function skipManualMapping() {
    if (!currentMapping) return;

    currentMapping = null;

    if (elements.manualMappingSection) {
      elements.manualMappingSection.hidden = true;
    }

    showNextMapping();

    showStatus(
      '선택한 파일의 수동 매핑을 건너뛰었습니다.',
      'info'
    );
  }

  // ==========================================
  // 15. 거래 수정
  // ==========================================

  function editEntry(id) {
    const entry = entries.find(item => item.id === id);

    if (!entry) return;

    const date = prompt(
      '거래 날짜를 입력하세요. (YYYY-MM-DD)',
      entry.date
    );

    if (date === null) return;

    const description = prompt(
      '거래 내용을 입력하세요.',
      entry.description
    );

    if (description === null) return;

    const income = prompt(
      '수입 금액을 입력하세요.',
      String(entry.income)
    );

    if (income === null) return;

    const expense = prompt(
      '지출 금액을 입력하세요.',
      String(entry.expense)
    );

    if (expense === null) return;

    const normalizedDate = Ledger.normalizeDate(date);

    const incomeNumber = Ledger.normalizeAmount(income);
    const expenseNumber = Ledger.normalizeAmount(expense);

    if (
      !normalizedDate ||
      !description.trim() ||
      incomeNumber < 0 ||
      expenseNumber < 0 ||
      (incomeNumber === 0 && expenseNumber === 0)
    ) {
      alert('입력값을 확인해 주세요.');
      return;
    }

    const success = STORAGE.updateEntry(id, {
      date: normalizedDate,
      description: description.trim(),
      income: incomeNumber,
      expense: expenseNumber
    });

    if (success) {
      renderAll();
      showStatus('거래가 수정되었습니다.', 'success');
    } else {
      alert('거래 수정에 실패했습니다.');
    }
  }

  // ==========================================
  // 16. 거래 삭제
  // ==========================================

  function deleteEntry(id) {
    const confirmed = confirm(
      '이 거래내역을 삭제하시겠습니까?'
    );

    if (!confirmed) return;

    const success = STORAGE.deleteEntry(id);

    if (success) {
      renderAll();
      showStatus('거래가 삭제되었습니다.', 'success');
    } else {
      alert('거래 삭제에 실패했습니다.');
    }
  }

  // ==========================================
  // 17. 거래 목록 버튼 이벤트
  // ==========================================

  function handleTableClick(event) {
    const button = event.target.closest('button[data-action]');

    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    if (action === 'edit') {
      editEntry(id);
    }

    if (action === 'delete') {
      deleteEntry(id);
    }
  }

  function handleTableChange(event) {
    const rowCheckbox = event.target.closest('input[data-action="select-row"]');
    if (rowCheckbox) {
      const rowId = rowCheckbox.dataset.id;
      if (rowCheckbox.checked) {
        selectedEntryIds.add(rowId);
      } else {
        selectedEntryIds.delete(rowId);
      }
      syncBulkUI(lastFilteredIds);
      return;
    }

    const select = event.target.closest('select[data-action="category"]');

    if (!select) return;

    const id = select.dataset.id;
    const nextCategory = select.value;

    const success = STORAGE.updateEntry(id, {
      category: nextCategory
    });

    if (success) {
      refreshEntries();
      renderCategorySummary();
      if (searchKeyword) {
        renderLedger();
      }
      showStatus(`카테고리가 "${nextCategory}"(으)로 변경되었습니다.`, 'success');
    } else {
      alert('카테고리 변경에 실패했습니다.');
    }
  }

  function handleSelectAllChange() {
    if (!elements.selectAllCheckbox) return;

    const shouldSelect = elements.selectAllCheckbox.checked;
    selectedEntryIds.clear();

    if (shouldSelect) {
      lastFilteredIds.forEach(id => selectedEntryIds.add(id));
    }

    const checkboxes = elements.ledgerTableBody?.querySelectorAll(
      'input[data-action="select-row"]'
    ) || [];
    checkboxes.forEach(box => {
      box.checked = shouldSelect;
    });

    syncBulkUI(lastFilteredIds);
  }

  function handleBulkCategoryApply() {
    if (selectedEntryIds.size === 0 || !elements.bulkCategorySelect) return;

    const nextCategory = elements.bulkCategorySelect.value;
    if (!nextCategory) return;

    const current = STORAGE.loadEntries();
    let updatedCount = 0;

    const nextEntries = current.map(entry => {
      if (selectedEntryIds.has(entry.id)) {
        updatedCount += 1;
        return { ...entry, category: nextCategory };
      }
      return entry;
    });

    if (updatedCount === 0) return;

    if (STORAGE.saveEntries(nextEntries)) {
      selectedEntryIds.clear();
      renderAll();
      showStatus(
        `선택한 ${updatedCount.toLocaleString('ko-KR')}건의 카테고리를 "${nextCategory}"(으)로 변경했습니다.`,
        'success'
      );
    } else {
      alert('카테고리 일괄 변경에 실패했습니다.');
    }
  }

  function handleBulkDelete() {
    const count = selectedEntryIds.size;
    if (count === 0) return;

    const confirmed = confirm(
      `선택한 ${count.toLocaleString('ko-KR')}건의 거래내역을 삭제하시겠습니까?`
    );
    if (!confirmed) return;

    const current = STORAGE.loadEntries();
    const remaining = current.filter(entry => !selectedEntryIds.has(entry.id));

    if (STORAGE.saveEntries(remaining)) {
      selectedEntryIds.clear();
      renderAll();
      showStatus(
        `선택한 ${count.toLocaleString('ko-KR')}건의 거래내역을 삭제했습니다.`,
        'success'
      );
    } else {
      alert('선택 삭제에 실패했습니다.');
    }
  }

  function handleBulkClearSelection() {
    selectedEntryIds.clear();
    const checkboxes = elements.ledgerTableBody?.querySelectorAll(
      'input[data-action="select-row"]'
    ) || [];
    checkboxes.forEach(box => {
      box.checked = false;
    });
    syncBulkUI(lastFilteredIds);
  }

  function handleExportCsv() {
    const targetEntries = getFilteredEntries();

    if (targetEntries.length === 0) {
      showStatus('내보낼 거래내역이 없습니다.', 'warning');
      return;
    }

    const fileName = CSV_EXPORTER.buildFileName(selectedMonth);
    CSV_EXPORTER.downloadCsv(targetEntries, fileName);

    showStatus(
      `총 ${targetEntries.length.toLocaleString('ko-KR')}건의 거래내역을 "${fileName}"으로 내보냈습니다.`,
      'success'
    );
  }

  // ==========================================
  // 18. 전체 거래 삭제
  // ==========================================

  function clearAllEntries() {
    const confirmed = confirm(
      '모든 가계부 거래내역과 저장된 예산을 삭제하시겠습니까?'
    );

    if (!confirmed) return;

    const success = STORAGE.clearEntries();

    if (success) {
      entries = [];
      selectedMonth = 'all';
      calendarMonth = '';
      selectedCalendarDate = '';
      uploadedFiles.clear();
      selectedEntryIds.clear();

      if (typeof Ledger.clearBudgets === 'function') {
        Ledger.clearBudgets();
      } else {
        window.dispatchEvent(new CustomEvent('ledger:cleared'));
      }

      CATEGORY_BUDGET.clearAll();
      if (elements.catBudgetInput) {
        elements.catBudgetInput.value = '';
      }

      renderAll();

      showStatus(
        '모든 거래내역과 예산이 삭제되었습니다.',
        'success'
      );
    } else {
      showStatus(
        '거래내역 삭제에 실패했습니다.',
        'error'
      );
    }
  }

  // ==========================================
  // 19. 드래그 앤 드롭
  // ==========================================

  function setupDragAndDrop() {
    const zone = elements.dropZone;

    if (!zone) return;

    ['dragenter', 'dragover'].forEach(type => {
      zone.addEventListener(type, event => {
        event.preventDefault();
        zone.classList.add('drag-over');
      });
    });

    ['dragleave', 'drop'].forEach(type => {
      zone.addEventListener(type, event => {
        event.preventDefault();
        zone.classList.remove('drag-over');
      });
    });

    zone.addEventListener('drop', event => {
      handleFiles(event.dataTransfer.files);
    });
  }

  // ==========================================
  // 20. 이벤트 연결
  // ==========================================

  function setupEvents() {
    elements.fileSelectBtn?.addEventListener(
      'click',
      () => elements.fileInput?.click()
    );

    elements.fileInput?.addEventListener(
      'change',
      event => {
        handleFiles(event.target.files);
        event.target.value = '';
      }
    );

    elements.exportCsvBtn?.addEventListener(
      'click',
      handleExportCsv
    );

    elements.clearAllBtn?.addEventListener(
      'click',
      clearAllEntries
    );

    elements.monthFilter?.addEventListener(
      'change',
      event => {
        selectedMonth = event.target.value || 'all';
        calendarMonth = CALENDAR.resolveDisplayMonth(entries, selectedMonth);
        selectedCalendarDate = '';
        updateMonthMeta();
        renderSummary();
        renderCategorySummary();
        renderCalendarView();
        renderLedger();
      }
    );

    elements.monthResetBtn?.addEventListener(
      'click',
      () => {
        selectedMonth = 'all';
        calendarMonth = CALENDAR.resolveDisplayMonth(entries, 'all');
        selectedCalendarDate = '';
        updateMonthMeta();
        renderSummary();
        renderCategorySummary();
        renderCalendarView();
        renderLedger();
      }
    );

    elements.viewModeListBtn?.addEventListener('click', () => {
      viewMode = 'list';
      selectedCalendarDate = '';
      renderCalendarView();
      renderLedger();
    });

    elements.viewModeCalendarBtn?.addEventListener('click', () => {
      viewMode = 'calendar';
      calendarMonth = CALENDAR.resolveDisplayMonth(entries, selectedMonth);
      selectedCalendarDate = '';
      renderCalendarView();
      renderLedger();
    });

    elements.calPrevMonthBtn?.addEventListener('click', () => {
      calendarMonth = CALENDAR.shiftYearMonth(
        calendarMonth || CALENDAR.resolveDisplayMonth(entries, selectedMonth),
        -1
      );
      selectedCalendarDate = '';
      if (selectedMonth !== 'all') {
        selectedMonth = 'all';
        updateMonthMeta();
        renderSummary();
        renderCategorySummary();
      }
      renderCalendarView();
      renderLedger();
    });

    elements.calNextMonthBtn?.addEventListener('click', () => {
      calendarMonth = CALENDAR.shiftYearMonth(
        calendarMonth || CALENDAR.resolveDisplayMonth(entries, selectedMonth),
        1
      );
      selectedCalendarDate = '';
      if (selectedMonth !== 'all') {
        selectedMonth = 'all';
        updateMonthMeta();
        renderSummary();
        renderCategorySummary();
      }
      renderCalendarView();
      renderLedger();
    });

    elements.calendarGrid?.addEventListener('click', event => {
      const dayBtn = event.target.closest('button.calendar-day[data-date]');
      if (!dayBtn) return;

      const clickedDate = dayBtn.dataset.date;
      selectedCalendarDate = selectedCalendarDate === clickedDate ? '' : clickedDate;
      renderCalendarView();
      renderLedger();
    });

    elements.calendarClearDateBtn?.addEventListener('click', () => {
      selectedCalendarDate = '';
      renderCalendarView();
      renderLedger();
    });

    elements.applyMappingBtn?.addEventListener(
      'click',
      applyManualMapping
    );

    elements.skipMappingBtn?.addEventListener(
      'click',
      skipManualMapping
    );

    elements.ledgerTableBody?.addEventListener(
      'click',
      handleTableClick
    );

    elements.ledgerTableBody?.addEventListener(
      'change',
      handleTableChange
    );

    elements.selectAllCheckbox?.addEventListener(
      'change',
      handleSelectAllChange
    );

    elements.bulkCategoryApplyBtn?.addEventListener(
      'click',
      handleBulkCategoryApply
    );

    elements.bulkDeleteBtn?.addEventListener(
      'click',
      handleBulkDelete
    );

    elements.bulkClearSelectionBtn?.addEventListener(
      'click',
      handleBulkClearSelection
    );

    elements.catBudgetSelect?.addEventListener('change', () => {
      syncCategoryBudgetForm();
    });

    elements.categoryBudgetForm?.addEventListener('submit', event => {
      event.preventDefault();
      if (!elements.catBudgetSelect || !elements.catBudgetInput) return;

      const categoryName = elements.catBudgetSelect.value;
      const amount = Math.round(Number(elements.catBudgetInput.value));
      if (!Number.isFinite(amount) || amount <= 0) {
        showStatus('0원보다 큰 카테고리 목표 예산을 입력해 주세요.', 'warning');
        return;
      }

      if (CATEGORY_BUDGET.setBudget(selectedMonth, categoryName, amount)) {
        renderCategorySummary();
        showStatus(
          `${MONTHLY.formatMonthLabel(selectedMonth)} "${categoryName}" 예산이 ${formatMoney(amount)}으로 저장되었습니다.`,
          'success'
        );
      }
    });

    elements.catBudgetDeleteBtn?.addEventListener('click', () => {
      if (!elements.catBudgetSelect) return;

      const categoryName = elements.catBudgetSelect.value;
      if (CATEGORY_BUDGET.removeBudget(selectedMonth, categoryName)) {
        if (elements.catBudgetInput) {
          elements.catBudgetInput.value = '';
        }
        renderCategorySummary();
        showStatus(
          `${MONTHLY.formatMonthLabel(selectedMonth)} "${categoryName}" 예산이 삭제되었습니다.`,
          'info'
        );
      }
    });

    setupDragAndDrop();
  }

  // ==========================================
  // 21. 앱 시작
  // ==========================================

  function init() {
    populateBulkCategorySelect();
    populateCategoryBudgetSelect();
    createFilterUI();
    setupEvents();

    if (elements.manualMappingSection) {
      elements.manualMappingSection.hidden = true;
    }

    renderAll();

    showStatus(
      '가계부가 준비되었습니다.',
      'success'
    );

    console.log('가계부 앱이 정상적으로 실행되었습니다.');
  }

  init();

})();
