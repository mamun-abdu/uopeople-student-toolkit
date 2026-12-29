// Apply a saved theme before first paint. External file because the CSP blocks inline scripts.
try {
  var saved = JSON.parse(localStorage.getItem("upt:theme"));
  if (saved === "dark" || saved === "light") document.documentElement.dataset.theme = saved;
} catch (e) {}
