const languageButtons = document.querySelectorAll('[data-locale]');
const translatedText = Array.from(document.querySelectorAll('[data-en]'), element => ({
  element,
  original: element.textContent,
}));
const translatedAttributes = [['alt', 'data-en-alt'], ['aria-label', 'data-en-label']]
  .flatMap(([attribute, translationAttribute]) => Array.from(
    document.querySelectorAll(`[${translationAttribute}]`), element => ({
      element,
      attribute,
      original: element.getAttribute(attribute),
      translation: element.getAttribute(translationAttribute),
    }),
  ));

function applyLanguage(language) {
  const english = language === 'en';
  document.documentElement.lang = english ? 'en' : 'zh-CN';
  document.title = english ? 'Xingxin Medical Internship Notebook · Yijing Zhou' : '行信医疗实习手记 · 周宜静';
  translatedText.forEach(({ element, original }) => {
    element.textContent = english ? element.dataset.en : original;
  });
  translatedAttributes.forEach(({ element, attribute, original, translation }) => {
    element.setAttribute(attribute, english ? translation : original);
  });
  languageButtons.forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.locale === language));
  });
}

const localeKey = 'xingxin-language';
try {
  if (localStorage.getItem(localeKey) === 'en') applyLanguage('en');
} catch {
  // Language switching still works when storage is unavailable.
}
languageButtons.forEach(button => {
  button.addEventListener('click', () => {
    applyLanguage(button.dataset.locale);
    try {
      localStorage.setItem(localeKey, button.dataset.locale);
    } catch {
      // Keep the current language even if the preference cannot be saved.
    }
  });
});

document.querySelectorAll('[data-switcher]').forEach(switcher => {
  const buttons = switcher.querySelectorAll('[data-select]');
  const panels = switcher.querySelectorAll('[data-panel]');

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
