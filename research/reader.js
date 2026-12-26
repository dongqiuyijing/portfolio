(() => {
  'use strict';
  if (window.parent === window) return;
  // Keep the original notebooks' language handlers and interactive state.
  // AEM uses data-locale and STAR uses data-lang.
  const controls=document.querySelector('.language');
  const setLanguage=language=>{
    if(language!=='en' && language!=='zh')return;
    if(document.documentElement.lang.split('-')[0]===language)return;
    controls.querySelector('[data-locale="'+language+'"],[data-lang="'+language+'"]')?.click();
  };
  controls.style.display='none';
  setLanguage(new URL(location.href).searchParams.get('lang'));
  window.addEventListener('message',event=>{
    if(event.source!==parent || event.origin!==location.origin || event.data?.type!=='gallery-language')return;
    setLanguage(event.data.language);
  });
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||event.repeat||event.defaultPrevented||document.fullscreenElement||
       document.querySelector('dialog[open]'))return;
    event.preventDefault();
    parent.postMessage('return-to-research-gallery',location.origin);
  });
  // Navigate the embedded sections without creating extra tour history entries.
  document.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
    const link=event.target.closest('a[href^="#"]');
    if(!link || link.target || link.hasAttribute('download'))return;
    const section=document.getElementById(link.hash.slice(1));
    if(!section)return;
    event.preventDefault();
    section.scrollIntoView({block:'start'});
    if(!section.hasAttribute('tabindex'))section.tabIndex=-1;
    section.focus({preventScroll:true});
  });
})();
