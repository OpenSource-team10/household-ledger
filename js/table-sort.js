// 거래 목록 표 정렬 (날짜, 수입, 지출)
(function () {
  'use strict';

  const table = document.querySelector('.ledger-table');
  const tbody = document.getElementById('ledgerTableBody');
  if (!table || !tbody) return;

  const headers = Array.from(table.querySelectorAll('thead th'));
  const sortableLabels = ['날짜', '수입', '지출'];
  let isSortingByHeader = false;

  function parseAmount(text) {
    const cleaned = text.replace(/[^0-9-]/g, '');
    const num = parseInt(cleaned, 10);
    return Number.isNaN(num) ? 0 : num;
  }

  function resetHeaderIndicators(exceptTh) {
    headers.forEach((other) => {
      if (other !== exceptTh) {
        other.removeAttribute('data-sort');
        if (other.classList.contains('sortable')) {
          other.setAttribute('aria-sort', 'none');
        }
      }
    });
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

      resetHeaderIndicators(th);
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

      // 헤더 클릭으로 DOM 순서를 바꾸는 동안은 자체 재렌더링 감지를 건너뜀
      isSortingByHeader = true;
      rows.forEach((row) => tbody.appendChild(row));
      Promise.resolve().then(() => {
        isSortingByHeader = false;
      });
    });
  });

  // 검색·필터·월 변경·정렬 드롭다운 등으로 표가 새로 그려지면 헤더 정렬 표시 초기화
  const observer = new MutationObserver(() => {
    if (!isSortingByHeader) {
      resetHeaderIndicators(null);
    }
  });
  observer.observe(tbody, { childList: true });
})();
