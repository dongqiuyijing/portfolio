(() => {
  if (window.parent === window) return;
  function returnToCabin() {
    const origin = location.origin === 'null' ? '*' : location.origin;
    window.parent.postMessage('return-to-project-cabin', origin);
  }
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented || event.repeat ||
        document.fullscreenElement || document.querySelector('dialog[open]')) return;
    event.preventDefault();
    returnToCabin();
  });
})();
