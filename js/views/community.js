import { icon } from "../icons.js";

const REPO = "mamun-abdu/uopeople-student-toolkit";
const GH = "https://github.com/" + REPO + "/discussions";
// Discussion categories. "Study Partners" and "Tips" fall back to the main Discussions page until they exist.
const CATS = [
  ["Q&A", "Ask how something works, or ask about a tool", GH + "/categories/q-a", "messages-square"],
  ["Study Partners", "Find classmates in the same course or time zone", GH, "graduation-cap"],
  ["Tips", "Share what helps you get through a term", GH, "lightbulb"],
  ["Ideas & Feedback", "Suggest a feature or report something wrong", GH + "/categories/ideas", "sparkles"],
];
const theme = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

export async function render(el) {
  el.innerHTML =
    '<div class="grid g2" style="margin-bottom:var(--s4)">' + CATS.map(([t, d, href, ico]) =>
      '<a class="entry" href="' + href + '" target="_blank" rel="noopener noreferrer"><span class="ico">' + icon(ico, { size: 20 }) + '</span><span class="txt"><b>' + t + "</b><br><span>" + d + "</span></span></a>").join("") + "</div>" +
    '<div class="card"><h2>Community guidelines</h2><ul style="margin:0;padding-left:20px">' +
      "<li><b>Be kind.</b> Everyone here is studying, often alongside work and family, in many countries and time zones.</li>" +
      "<li><b>Don't share assignment answers, graded work or exam content</b>, and don't ask for them. This follows UoPeople's academic integrity policy. Discussing concepts and study methods is welcome.</li>" +
      "<li><b>Keep personal details private.</b> No phone numbers, emails or student IDs in public posts.</li>" +
      "<li><b>Report abuse.</b> Use “Report content” in the ⋯ menu of any comment or discussion. Reports go to the maintainer and to GitHub, and harmful posts are removed.</li>" +
      '</ul><p class="small muted" style="margin:12px 0 0">Termwise is unofficial. For official help, contact UoPeople through the student portal. Full rules: <a href="https://github.com/' + REPO + '/blob/main/CODE_OF_CONDUCT.md" target="_blank" rel="noopener noreferrer">Code of Conduct</a>.</p></div>' +
    '<div class="card"><h2>Say hello</h2><p class="small muted">Comments are stored in GitHub Discussions and need a GitHub account. Nothing loads from GitHub until you choose to.</p>' +
      '<div id="giscus"><button class="btn primary" id="loadG">' + icon("messages-square", { size: 16 }) + " Load comments</button></div></div>";

  let frameObserver = null;
  function load() {
    const box = el.querySelector("#giscus");
    box.innerHTML = '<p class="small muted">Loading…</p>';
    const s = document.createElement("script");
    const attrs = { src: "https://giscus.app/client.js", "data-repo": REPO, "data-repo-id": "R_kgDOWVyi9Q", "data-category": "General", "data-category-id": "DIC_kwDOWVyi9c4DNn_3",
      "data-mapping": "specific", "data-term": "Termwise community", "data-strict": "1", "data-reactions-enabled": "1", "data-emit-metadata": "0", "data-input-position": "top",
      "data-theme": theme(), "data-lang": "en", "data-loading": "lazy", crossorigin: "anonymous" };
    for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v);
    s.async = true;
    box.append(s);
    // Follow the site's light/dark switch.
    frameObserver = new MutationObserver(() => {
      const f = document.querySelector("iframe.giscus-frame");
      if (f) f.contentWindow.postMessage({ giscus: { setConfig: { theme: theme() } } }, "https://giscus.app");
    });
    frameObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    setTimeout(() => { const p = box.querySelector("p.small"); if (p && box.querySelector("iframe")) p.remove(); }, 4000);
  }
  el.querySelector("#loadG").addEventListener("click", load);
  return () => frameObserver?.disconnect();
}
