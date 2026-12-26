(() => {
  "use strict";

  const sections = Array.from(document.querySelectorAll("main > section"));
  const header = document.querySelector(".masthead");
  const navLinks = Array.from(header.querySelectorAll("nav a"));
  const languages = Array.from(document.querySelectorAll("[data-locale]"));
  const frame = document.getElementById("block-frame");
  const film = document.getElementById("history-video");
  const caption = document.getElementById("history-caption");
  const replay = document.getElementById("replay-history");
  const frameDescriptions = {
    now: ["当前帧 · 方块已经移到桌面中央。", "Current frame · The block has moved to the center of the table."],
    history: ["回放中 · 留意方块从哪一格出发。", "Replaying · Watch which square the block starts on."],
    start: ["起始帧 · 方块原先在最右侧的蓝格。", "Starting frame · The block began on the rightmost blue square."]
  };
  const translations = Array.from(document.querySelectorAll("[data-en]"), el => [el, el.textContent]);
  const attributeTranslations = [];
  for (const [key, attr] of [["enAlt","alt"],["enLabel","aria-label"]]) {
    for (const el of document.querySelectorAll(key === "enAlt" ? "[data-en-alt]" : "[data-en-label]")) {
      attributeTranslations.push([el, attr, el.getAttribute(attr), el.dataset[key]]);
    }
  }
  let lang = "zh";
  let view = "now";
  let replayRequest = 0;
  function sectionMarker() {
    const anchorInset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    return Math.max(header.getBoundingClientRect().bottom + 16, anchorInset) + 2;
  }
  function currentSection() {
    const edge = sectionMarker();
    return sections.filter(section => section.getBoundingClientRect().top <= edge).pop() || sections[0];
  }
  function setNav() {
    const active = "#" + currentSection().id;
    for (const a of navLinks) {
      if (a.hash === active) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    }
  }
  function updateViewerText() {
    const text = frameDescriptions[view][lang === "zh" ? 0 : 1];
    caption.textContent = text;
    frame.alt = text;
    replay.setAttribute("aria-controls", "history-video");
  }
  function showStill(which) {
    replayRequest++;
    film.pause();
    film.hidden = true;
    view = which;
    frame.src = which === "start" ? "assets/block-start.webp" : "assets/block-now.webp";
    updateViewerText();
  }
  replay.addEventListener("click", async () => {
    const request = ++replayRequest;
    view = "history";
    frame.src = "assets/block-start.webp";
    updateViewerText();
    film.hidden = false;
    film.currentTime = 0;
    try {
      await film.play();
    } catch {
      if (request === replayRequest) showStill("start");
    }
  });
  document.getElementById("reset-history").addEventListener("click", () => showStill("now"));
  // Stop when the replay catches up with the paused frame, then leave the starting square visible.
  film.addEventListener("timeupdate", () => { if (view === "history" && film.currentTime >= 6.54) showStill("start"); });
  film.addEventListener("ended", () => { if (view === "history") showStill("start"); });
  film.addEventListener("error", () => { if (view === "history") showStill("start"); });
  function changeLanguage(next, retainPosition) {
    const section = currentSection();
    const threshold = sectionMarker();
    const fraction = Math.max(0, (threshold - section.getBoundingClientRect().top) / section.offsetHeight);
    const previousTop = window.scrollY;
    lang = next;
    const en = lang === "en";
    document.documentElement.lang = en ? "en" : "zh-CN";
    document.title = en ? "AEM Research Notebook · Yijing Zhou" : "AEM 研究手记 · Yijing Zhou";
    for (const [el, zh] of translations) el.textContent = en ? el.dataset.en : zh;
    for (const [el, attr, zh, english] of attributeTranslations) el.setAttribute(attr, en ? english : zh);
    for (const b of languages) b.setAttribute("aria-pressed", String(b.dataset.locale === next));
    window.renderMethod(lang);
    window.renderResults(lang);
    updateViewerText();
    if (retainPosition && previousTop > 1) {
      const top = section.getBoundingClientRect().top + window.scrollY;
      window.scrollTo(0, top + fraction * section.offsetHeight - sectionMarker() + 1);
    }
    setNav();
  }
  for (const button of languages) button.addEventListener("click", () => {
    if (lang !== button.dataset.locale) changeLanguage(button.dataset.locale, true);
  });
  document.getElementById("watch-drawer").addEventListener("click", e => {
    const video = document.getElementById("drawer-video");
    if (!video) return;
    e.preventDefault();
    history.replaceState(null, "", "#drawer-video");
    video.scrollIntoView({block: "center"});
    video.focus({preventScroll: true});
    if (video.ended) video.currentTime = 0;
    video.play().catch(() => {
      if (video.error) document.querySelector(".aem-stills")?.scrollIntoView({block: "center"});
    });
  });
  let scrollQueued = false;
  window.addEventListener("scroll", () => {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => { setNav(); scrollQueued = false; });
  }, {passive: true});
  changeLanguage("zh", false);
})();
