// Apply saved or system color scheme before first paint (external script for strict CSP).
try {
  var t = localStorage.getItem("upt:theme");
  if (t) document.documentElement.dataset.theme = JSON.parse(t);
  else if (matchMedia("(prefers-color-scheme: dark)").matches) document.documentElement.dataset.theme = "dark";
} catch (e) {}
