(() => {
  if (window.parent === window) return;

  // Embedded notebooks follow the tower's switcher, even when a standalone
  // visit has stored a different language on this device.
  const language=new URL(location.href).searchParams.get('lang');
  if((language==='en'||language==='zh') && typeof applyLanguage==='function'){
    applyLanguage(language);
    document.querySelector('.language')?.remove();
  }

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.repeat || event.defaultPrevented ||
        document.fullscreenElement || document.querySelector('dialog[open]')) return;
    event.preventDefault();
    window.parent.postMessage('return-to-career-tower', location.origin);
  });

  // Keep notebook section jumps out of the surrounding tour's history.
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link || link.target || link.hasAttribute('download')) return;
    const section = document.getElementById(link.hash.slice(1));
    if (!section) return;
    event.preventDefault();
    section.scrollIntoView({block:'start'});
    if (!section.hasAttribute('tabindex')) section.tabIndex = -1;
    section.focus({preventScroll:true});
  });
})();
