// 거래 목록 표 정렬 (날짜, 수입, 지출)
(function () {
  const table = document.querySelector('.ledger-table');
  const tbody = document.getElementById('ledgerTableBody');
  if (!table || !tbody) return;

  const headers = Array.from(table.querySelectorAll('thead th'));
  const sortableLabels = ['날짜', '수입', '지출'];

  function parseAmount(text) {
    const cleaned = text.replace(/[^0-9-]/g, '');
    const num = parseInt(cleaned, 10);
    return Number.isNaN(num) ? 0 : num;
  }

  headers.forEach((th) => {
    const label = th.textContent.trim();
    if (!sortableLabels.includes(label)) return;

    th.classList.add('sortable');
    th.setAttribute('aria-sort', 'none');
    th.title = `${label} 기준 정렬`;

    th.addEventListener('click', () => {
      const colIndex = Array.from(th.parentElement.children).indexOf(th);
      const currentSort = th.getAttribute('data-sort');
      const nextSort = currentSort === 'asc' ? 'desc' : 'asc';

      // 다른 헤더 정렬 표시 초기화
      headers.forEach((other) => {
        if (other !== th) {
          other.removeAttribute('data-sort');
          if (other.classList.contains('sortable')) {
            other.setAttribute('aria-sort', 'none');
          }
        }
      });

      th.setAttribute('data-sort', nextSort);
      th.setAttribute('aria-sort', nextSort === 'asc' ? 'ascending' : 'descending');

      const rows = Array.from(tbody.querySelectorAll('tr')).filter(
        (row) => !row.classList.contains('empty-row')
      );
      if (rows.length <= 1) return;

      const isNumeric = label === '수입' || label === '지출';

      rows.sort((rowA, rowB) => {
        const cellA = rowA.children[colIndex]?.textContent.trim() || '';
        const cellB = rowB.children[colIndex]?.textContent.trim() || '';

        let result = 0;
        if (isNumeric) {
          result = parseAmount(cellA) - parseAmount(cellB);
        } else {
          result = cellA.localeCompare(cellB, 'ko');
        }
        return nextSort === 'asc' ? result : -result;
      });

      rows.forEach((row) => tbody.appendChild(row));
    });
  });
})();
