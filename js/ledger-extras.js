(function (global) {
  'use strict';

  const Ledger = global.Ledger;

  if (!Ledger || !Ledger.storage || !Ledger.monthly || !Ledger.category) {
    return;
  }

  const STORAGE = Ledger.storage;
  const MONTHLY = Ledger.monthly;
  const CATEGORY = Ledger.category;
  const BUDGET_STORAGE_KEY = 'household_ledger_budgets_v1';

  // ==========================================
  // 공통 유틸
  // ==========================================

  function formatMoney(value) {
    return Math.round(Number(value || 0)).toLocaleString('ko-KR') + '원';
  }

  function getTodayString() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getSelectedMonth() {
    const select = document.getElementById('monthFilter');
    return (select && select.value) || 'all';
  }

  function showAppStatus(message, type = 'info') {
    const statusEl = document.getElementById('statusMessage');
    if (!statusEl) return;
    statusEl.textContent = message || '';
    statusEl.dataset.type = type;
    statusEl.hidden = !message;
  }

  // ==========================================
  // 1. 월간 리포트 인쇄 / PDF 저장
  // ==========================================

  function updatePrintMeta() {
    const meta = document.getElementById('printMeta');
    if (!meta) return;
    const periodLabel = MONTHLY.formatMonthLabel(getSelectedMonth());
    meta.textContent = `조회 기간: ${periodLabel} 기준 · 출력일: ${getTodayString()}`;
  }

  function setupPrintFeature() {
    const headerTitleGroup = document.querySelector('.header-title-group');
    if (headerTitleGroup && !document.getElementById('printMeta')) {
      const meta = document.createElement('p');
      meta.id = 'printMeta';
      meta.className = 'print-only-meta';
      headerTitleGroup.appendChild(meta);
    }

    const headerActions = document.querySelector('.header-actions');
    if (!headerActions || document.getElementById('printReportBtn')) {
      return;
    }

    const printBtn = document.createElement('button');
    printBtn.type = 'button';
    printBtn.id = 'printReportBtn';
    printBtn.className = 'btn';
    printBtn.textContent = '인쇄 / PDF';

    printBtn.addEventListener('click', () => {
      updatePrintMeta();
      global.print();
    });

    headerActions.insertBefore(printBtn, headerActions.firstChild);
  }

  // ==========================================
  // 2. 월별 예산 설정 및 지출률 막대
  // ==========================================

  function loadBudgets() {
    try {
      const raw = localStorage.getItem(BUDGET_STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (error) {
      console.error('예산 데이터를 불러오지 못했습니다.', error);
      return {};
    }
  }

  function saveBudgets(budgets) {
    try {
      localStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(budgets));
      return true;
    } catch (error) {
      console.error('예산 데이터를 저장하지 못했습니다.', error);
      return false;
    }
  }

  function clearBudgets() {
    try {
      localStorage.removeItem(BUDGET_STORAGE_KEY);
    } catch (error) {
      console.error('예산 데이터를 초기화하지 못했습니다.', error);
      return false;
    }

    const input = document.getElementById('budgetInput');
    if (input) {
      input.value = '';
    }

    renderBudget();
    return true;
  }

  function setupBudgetFeature() {
    if (document.getElementById('budgetSection')) {
      return;
    }

    const anchor = document.getElementById('categorySummarySection');
    if (!anchor) return;

    const section = document.createElement('section');
    section.id = 'budgetSection';
    section.className = 'category-summary-section budget-section';
    section.setAttribute('aria-label', '월별 예산 관리');

    section.innerHTML = `
      <div class="section-bar">
        <h2>월별 예산 관리</h2>
        <span id="budgetPeriodBadge" class="entry-count">전체 기간</span>
      </div>
      <form id="budgetForm" class="budget-form">
        <input
          type="number"
          id="budgetInput"
          class="filter-input budget-input"
          min="1"
          step="1"
          placeholder="목표 예산 입력 (원)"
          aria-label="목표 예산 금액"
        />
        <button type="submit" class="btn btn-accent">예산 저장</button>
        <button type="button" id="budgetDeleteBtn" class="btn btn-sm" hidden>예산 삭제</button>
      </form>
      <div id="budgetResult" class="budget-result"></div>
    `;

    anchor.insertAdjacentElement('afterend', section);

    const form = section.querySelector('#budgetForm');
    const input = section.querySelector('#budgetInput');
    const deleteBtn = section.querySelector('#budgetDeleteBtn');

    form.addEventListener('submit', event => {
      event.preventDefault();
      const amount = Math.round(Number(input.value));
      if (!Number.isFinite(amount) || amount <= 0) {
        showAppStatus('0원보다 큰 목표 예산 금액을 입력해 주세요.', 'warning');
        return;
      }

      const month = getSelectedMonth();
      const budgets = loadBudgets();
      budgets[month] = amount;

      if (saveBudgets(budgets)) {
        renderBudget();
        showAppStatus(
          `${MONTHLY.formatMonthLabel(month)} 예산이 ${formatMoney(amount)}으로 저장되었습니다.`,
          'success'
        );
      }
    });

    deleteBtn.addEventListener('click', () => {
      const month = getSelectedMonth();
      const budgets = loadBudgets();
      delete budgets[month];

      if (saveBudgets(budgets)) {
        input.value = '';
        renderBudget();
        showAppStatus(`${MONTHLY.formatMonthLabel(month)} 예산이 삭제되었습니다.`, 'info');
      }
    });
  }

  function renderBudget(detail) {
    const resultEl = document.getElementById('budgetResult');
    if (!resultEl) return;

    const month = (detail && detail.selectedMonth) || getSelectedMonth();
    const periodLabel = MONTHLY.formatMonthLabel(month);

    let expense = 0;
    if (detail && typeof detail.expense === 'number') {
      expense = detail.expense;
    } else {
      const monthlyEntries = MONTHLY.filterEntriesByMonth(STORAGE.loadEntries(), month);
      expense = MONTHLY.calculateSummary(monthlyEntries).expense;
    }

    const budgets = loadBudgets();
    const budgetAmount = Number(budgets[month] || 0);

    const badge = document.getElementById('budgetPeriodBadge');
    const input = document.getElementById('budgetInput');
    const deleteBtn = document.getElementById('budgetDeleteBtn');

    if (badge) {
      badge.textContent = periodLabel;
    }
    if (input && document.activeElement !== input) {
      input.value = budgetAmount > 0 ? String(budgetAmount) : '';
    }
    if (deleteBtn) {
      deleteBtn.hidden = !(budgetAmount > 0);
    }

    resultEl.innerHTML = '';

    if (budgetAmount <= 0) {
      const empty = document.createElement('p');
      empty.className = 'category-bar-empty';
      empty.textContent = '목표 예산을 저장하면 현재 지출률(%)과 남은 예산을 확인할 수 있습니다.';
      resultEl.appendChild(empty);
      return;
    }

    const ratio = (expense / budgetAmount) * 100;
    const clampedWidth = Math.max(0, Math.min(100, ratio));
    const diff = budgetAmount - expense;
    const statusClass = ratio > 100 ? 'is-over' : (ratio >= 80 ? 'is-warn' : 'is-safe');

    const summaryRow = document.createElement('div');
    summaryRow.className = 'budget-summary-row';

    const usageSpan = document.createElement('span');
    usageSpan.className = 'budget-usage-text';
    usageSpan.textContent = `지출 ${formatMoney(expense)} / 예산 ${formatMoney(budgetAmount)} (${ratio.toFixed(1)}%)`;

    const diffSpan = document.createElement('span');
    if (diff >= 0) {
      diffSpan.className = 'budget-remain';
      diffSpan.textContent = `남은 예산 ${formatMoney(diff)}`;
    } else {
      diffSpan.className = 'budget-over expense';
      diffSpan.textContent = `예산 초과 +${formatMoney(Math.abs(diff))}`;
    }

    summaryRow.appendChild(usageSpan);
    summaryRow.appendChild(diffSpan);

    const track = document.createElement('div');
    track.className = 'budget-bar-track';
    track.setAttribute('aria-hidden', 'true');

    const fill = document.createElement('div');
    fill.className = `budget-bar-fill ${statusClass}`;
    fill.style.width = `${clampedWidth}%`;
    track.appendChild(fill);

    resultEl.appendChild(summaryRow);
    resultEl.appendChild(track);
  }

  // ==========================================
  // 3. 거래내역 직접 추가 (수동 입력)
  // ==========================================

  function setupManualEntryFeature() {
    const ledgerSection = document.querySelector('.ledger-section');
    const sectionBar = ledgerSection && ledgerSection.querySelector('.section-bar');
    if (!ledgerSection || !sectionBar || document.getElementById('manualEntryPanel')) {
      return;
    }

    const entryCount = document.getElementById('entryCount');
    const rightGroup = document.createElement('div');
    rightGroup.className = 'ledger-bar-right';

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.id = 'toggleManualEntryBtn';
    toggleBtn.className = 'btn btn-accent btn-sm';
    toggleBtn.textContent = '+ 거래 추가';
    toggleBtn.setAttribute('aria-expanded', 'false');

    if (entryCount && entryCount.parentNode === sectionBar) {
      sectionBar.insertBefore(rightGroup, entryCount);
      rightGroup.appendChild(entryCount);
    } else {
      sectionBar.appendChild(rightGroup);
    }
    rightGroup.appendChild(toggleBtn);

    const panel = document.createElement('form');
    panel.id = 'manualEntryPanel';
    panel.className = 'manual-entry-panel';
    panel.hidden = true;

    panel.innerHTML = `
      <div class="manual-entry-grid">
        <label class="manual-entry-field">
          <span>날짜</span>
          <input type="date" id="manualDate" class="filter-date" required />
        </label>
        <label class="manual-entry-field">
          <span>구분</span>
          <select id="manualType" class="filter-select">
            <option value="expense">지출</option>
            <option value="income">수입</option>
          </select>
        </label>
        <label class="manual-entry-field">
          <span>거래 내용</span>
          <input type="text" id="manualDesc" class="filter-input" placeholder="예: 점심 식사, 편의점" required />
        </label>
        <label class="manual-entry-field">
          <span>금액 (원)</span>
          <input type="number" id="manualAmount" class="filter-input" min="1" step="1" placeholder="예: 9500" required />
        </label>
        <label class="manual-entry-field">
          <span>카테고리</span>
          <select id="manualCategory" class="filter-select"></select>
        </label>
        <label class="manual-entry-field">
          <span>결제 수단</span>
          <select id="manualSource" class="filter-select">
            <option value="cash">현금 (직접 입력)</option>
            <option value="bank">은행 계좌</option>
            <option value="card">카드</option>
          </select>
        </label>
      </div>
      <div id="manualEntryError" class="mapping-error" hidden></div>
      <div class="manual-entry-actions">
        <button type="button" id="cancelManualEntryBtn" class="btn">닫기</button>
        <button type="submit" class="btn btn-accent">거래 저장</button>
      </div>
    `;

    sectionBar.insertAdjacentElement('afterend', panel);

    const dateInput = panel.querySelector('#manualDate');
    const typeSelect = panel.querySelector('#manualType');
    const descInput = panel.querySelector('#manualDesc');
    const amountInput = panel.querySelector('#manualAmount');
    const categorySelect = panel.querySelector('#manualCategory');
    const sourceSelect = panel.querySelector('#manualSource');
    const errorEl = panel.querySelector('#manualEntryError');
    const cancelBtn = panel.querySelector('#cancelManualEntryBtn');

    dateInput.value = getTodayString();

    const autoOpt = document.createElement('option');
    autoOpt.value = '';
    autoOpt.textContent = '자동 분류';
    categorySelect.appendChild(autoOpt);

    (CATEGORY.CATEGORIES || []).forEach(name => {
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      categorySelect.appendChild(opt);
    });

    function setPanelOpen(isOpen) {
      panel.hidden = !isOpen;
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
      toggleBtn.textContent = isOpen ? '입력 닫기' : '+ 거래 추가';
      if (isOpen) {
        if (!dateInput.value) {
          dateInput.value = getTodayString();
        }
        descInput.focus();
      }
    }

    toggleBtn.addEventListener('click', () => {
      setPanelOpen(panel.hidden);
    });

    cancelBtn.addEventListener('click', () => {
      errorEl.hidden = true;
      setPanelOpen(false);
    });

    panel.addEventListener('submit', event => {
      event.preventDefault();
      errorEl.hidden = true;

      const rawDate = dateInput.value.trim();
      const date = typeof Ledger.normalizeDate === 'function'
        ? Ledger.normalizeDate(rawDate)
        : rawDate;
      const description = descInput.value.trim();
      const amount = Math.round(Number(amountInput.value));

      if (!date || !description || !Number.isFinite(amount) || amount <= 0) {
        errorEl.textContent = '날짜, 거래 내용, 0원보다 큰 금액을 정확히 입력해 주세요.';
        errorEl.hidden = false;
        return;
      }

      const isIncome = typeSelect.value === 'income';
      const sourceMode = sourceSelect.value;
      const sourceMap = {
        cash: { source: '직접 입력', sourceType: 'bank' },
        bank: { source: '은행 직접 입력', sourceType: 'bank' },
        card: { source: '카드 직접 입력', sourceType: 'card' }
      };
      const sourceInfo = sourceMap[sourceMode] || sourceMap.cash;

      const added = STORAGE.addEntry({
        date,
        description,
        category: categorySelect.value || '',
        income: isIncome ? amount : 0,
        expense: isIncome ? 0 : amount,
        source: sourceInfo.source,
        sourceType: sourceInfo.sourceType
      });

      if (!added) {
        errorEl.textContent = '거래 저장에 실패했습니다. 브라우저 저장 공간을 확인해 주세요.';
        errorEl.hidden = false;
        return;
      }

      if (typeof Ledger.refreshApp === 'function') {
        Ledger.refreshApp();
      }

      const entryMonth = date.slice(0, 7);
      const monthFilter = document.getElementById('monthFilter');
      if (
        monthFilter &&
        monthFilter.value !== 'all' &&
        monthFilter.value !== entryMonth
      ) {
        monthFilter.value = entryMonth;
        monthFilter.dispatchEvent(new Event('change'));
      }

      descInput.value = '';
      amountInput.value = '';
      categorySelect.value = '';
      descInput.focus();

      showAppStatus(`"${description}" 거래내역이 추가되었습니다.`, 'success');
    });
  }

  // ==========================================
  // 초기화 및 동기화
  // ==========================================

  global.addEventListener('ledger:updated', event => {
    renderBudget(event.detail);
    updatePrintMeta();
  });

  global.addEventListener('ledger:cleared', () => {
    clearBudgets();
  });

  Ledger.clearBudgets = clearBudgets;

  function initExtras() {
    setupPrintFeature();
    setupBudgetFeature();
    setupManualEntryFeature();
    renderBudget();
    updatePrintMeta();
  }

  initExtras();

})(window);
