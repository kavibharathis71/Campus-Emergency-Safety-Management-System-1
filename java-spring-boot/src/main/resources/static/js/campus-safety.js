document.addEventListener('DOMContentLoaded', () => {
  const confirmForms = document.querySelectorAll('form[data-confirm]');
  confirmForms.forEach((form) => {
    form.addEventListener('submit', (event) => {
      const msg = form.getAttribute('data-confirm') || 'Are you sure?';
      if (!window.confirm(msg)) {
        event.preventDefault();
      }
    });
  });

  const searchInput = document.getElementById('emergencySearchInput');
  const tableRows = document.querySelectorAll('tbody tr[data-search-text]');
  if (searchInput && tableRows.length > 0) {
    searchInput.addEventListener('input', (event) => {
      const query = event.target.value.trim().toLowerCase();
      tableRows.forEach((row) => {
        const text = (row.getAttribute('data-search-text') || '').toLowerCase();
        row.style.display = text.includes(query) ? '' : 'none';
      });
    });
  }
});
