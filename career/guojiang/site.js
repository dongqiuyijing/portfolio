const languageButtons = document.querySelectorAll('[data-locale]');
const translatedText = Array.from(document.querySelectorAll('[data-en]'), element => ({
  element,
  original: element.innerHTML,
}));
const translatedAttributes = ['alt', 'aria-label'].flatMap(attribute => {
  const suffix = attribute === 'alt' ? 'alt' : 'label';
  return Array.from(document.querySelectorAll(`[data-en-${suffix}]`), element => ({
    element,
    attribute,
    original: element.getAttribute(attribute),
    translation: element.getAttribute(`data-en-${suffix}`),
  }));
});

function applyLanguage(language) {
  const english = language === 'en';
  document.documentElement.lang = english ? 'en' : 'zh-CN';
  document.title = english ? 'Guojiang Internship Notebook · Yijing Zhou' : '国匠实习手记 · 周宜静';
  translatedText.forEach(({ element, original }) => {
    if (english) element.textContent = element.dataset.en;
    else element.innerHTML = original;
  });
  translatedAttributes.forEach(({ element, attribute, original, translation }) => {
    element.setAttribute(attribute, english ? translation : original);
  });
  languageButtons.forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.locale === language));
  });
}

let savedLanguage;
try {
  savedLanguage = localStorage.getItem('guojiang-language');
} catch {
  savedLanguage = null;
}
if (savedLanguage === 'en') applyLanguage('en');
languageButtons.forEach(button => {
  button.addEventListener('click', () => {
    const language = button.dataset.locale;
    applyLanguage(language);
    try {
      localStorage.setItem('guojiang-language', language);
    } catch {
      // Storage can be disabled in private browsing contexts.
    }
  });
});

document.querySelectorAll('[data-switcher]').forEach(switcher => {
  const owned = selector => Array.from(switcher.querySelectorAll(selector))
    .filter(element => element.closest('[data-switcher]') === switcher);
  const buttons = owned('[data-select]');
  const panels = owned('[data-panel]');

  function select(id) {
    buttons.forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.select === id));
    });
    panels.forEach(panel => {
      panel.hidden = panel.id !== id;
    });
  }

  select(buttons[0].dataset.select);
  buttons.forEach(button => button.addEventListener('click', () => select(button.dataset.select)));
});
