try {
  if (localStorage.getItem('knowcode:theme:v1') === 'dark') {
    document.documentElement.dataset.theme = 'dark';
  }
} catch { /* Default to light when storage is unavailable. */ }
