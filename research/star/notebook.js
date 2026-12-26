(() => {
  "use strict";
  const grid = document.getElementById("dot-grid");
  for (let i = 0; i < 100; i++) {
    const dot = document.createElement("i");
    if (i < 4) dot.classList.add("labeled");
    grid.appendChild(dot);
  }
  const bookmarks = Array.from(document.querySelectorAll(".mast nav a"));
  const sections = Array.from(document.querySelectorAll("main > section"));
  const languageButtons = Array.from(document.querySelectorAll("[data-lang]"));
  const translations = Array.from(document.querySelectorAll("[data-en]"), el => [el, el.textContent]);
  const labels = Array.from(document.querySelectorAll("[data-en-label]"), el => [el, el.getAttribute("aria-label")]);
  const description = document.querySelector('meta[name="description"]');
  const zhDescription = description.content;
  let language;
  function marker() {
    const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    return Math.max(offset, document.querySelector(".masthead").offsetHeight + 10) + 2;
  }
  function readingSection() {
    const edge = marker();
    return sections.filter(section => section.getBoundingClientRect().top <= edge).pop() || sections[0];
  }
  function markBookmark() {
    const id = readingSection().id;
    for (const link of bookmarks) {
      if (link.hash === "#" + id) link.setAttribute("aria-current","location");
      else link.removeAttribute("aria-current");
    }
  }
  function render(lang, keepPlace) {
    if (language === lang) return;
    const section = readingSection();
    const pos = window.scrollY;
    const relative = Math.max(0, (marker() - section.getBoundingClientRect().top) / section.offsetHeight);
    const en = lang === "en";
    language = lang;
    document.documentElement.lang = en ? "en" : "zh-CN";
    document.title = en ? "STAR Research Notebook · Yijing Zhou" : "STAR 研究手记 · Yijing Zhou";
    description.content = en ? "Yijing Zhou’s research notebook on teacher–student segmentation, contrastive learning and evaluation with scarce medical image annotations." : zhDescription;
    for (const [el, zh] of translations) el.textContent = en ? el.dataset.en : zh;
    for (const [el, zh] of labels) el.setAttribute("aria-label", en ? el.dataset.enLabel : zh);
    for (const b of languageButtons) b.setAttribute("aria-pressed",String(b.dataset.lang === lang));
    window.renderViewer(lang);
    window.renderMethod(lang);
    window.renderResults(lang);
    window.renderRole(lang);
    if (keepPlace && pos > 1) {
      const top = section.getBoundingClientRect().top + window.scrollY;
      window.scrollTo(0,top + relative * section.offsetHeight - marker() + 1);
    }
    markBookmark();
  }
  for (const b of languageButtons) b.addEventListener("click", () => render(b.dataset.lang, true));
  let queued = false;
  window.addEventListener("scroll", () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { markBookmark(); queued = false; });
  }, {passive:true});
  render("zh", false);
})();
