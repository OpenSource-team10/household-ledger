// 지출 요약 통계 자동 계산
(function () {
  const totalCountEl = document.getElementById('stat-total-count');
  const maxExpenseEl = document.getElementById('stat-max-expense');
  const avgExpenseEl = document.getElementById('stat-avg-expense');
  const tbody = document.getElementById('ledgerTableBody');

  if (!totalCountEl || !maxExpenseEl || !avgExpenseEl || !tbody) return;

  function parseAmount(text) {
    const cleaned = text.replace(/[^0-9]/g, '');
    const num = parseInt(cleaned, 10);
    return Number.isNaN(num) ? 0 : num;
  }

  function updateSummaryStats() {
    const rows = Array.from(tbody.querySelectorAll('tr')).filter(
      (row) => !row.classList.contains('empty-row') && row.style.display !== 'none'
    );

    const expenses = [];

    rows.forEach((row) => {
      const expenseCell = row.querySelector('td.expense');
      if (expenseCell) {
        const expense = parseAmount(expenseCell.textContent);
        if (expense > 0) {
          expenses.push(expense);
        }
        return;
      }

      const cells = row.querySelectorAll('td');
      if (cells.length >= 6) {
        const expense = parseAmount(cells[cells.length - 2].textContent);
        if (expense > 0) {
          expenses.push(expense);
        }
      }
    });

    const totalCount = rows.length;
    const maxExpense = expenses.length > 0 ? Math.max(...expenses) : 0;
    const avgExpense =
      expenses.length > 0
        ? Math.round(expenses.reduce((sum, val) => sum + val, 0) / expenses.length)
        : 0;

    totalCountEl.textContent = `${totalCount.toLocaleString()}건`;
    maxExpenseEl.textContent = `${maxExpense.toLocaleString()}원`;
    avgExpenseEl.textContent = `${avgExpense.toLocaleString()}원`;
  }

  updateSummaryStats();
  const observer = new MutationObserver(updateSummaryStats);
  observer.observe(tbody, { childList: true, subtree: true, attributes: true });
})();
