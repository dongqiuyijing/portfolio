(() => {
  'use strict';
  let active;
  function close() {
    if (!active) return false;
    active.close();
    return true;
  }
  function open({trigger=document.activeElement,onClose}={}) {
    if (active) return false;
    const {text}=window.PortfolioLocale;
    const dialog=document.createElement('dialog');
    dialog.className='portrait-dialog';
    dialog.setAttribute('aria-labelledby','portrait-title');
    dialog.innerHTML=`
      <header class="portrait-head">
        <h2 id="portrait-title">${text('抬臂 · 正面视图','Raised arm · Front view')}</h2>
        <button type="button" autofocus aria-label="${text('关闭人物视窗','Close character viewer')}">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 6l12 12M6 18L18 6"/></svg>
          ${text('关闭','Close')}
        </button>
      </header>
      <div class="portrait-stage">
        <img src="assets/avatar/model-front.webp" fetchpriority="high" draggable="false"
             alt="${text('抬臂人物的正面全身像','Full-length front view of the dancer with one arm raised')}">
      </div>`;
    dialog.querySelector('button').onclick=close;
    dialog.addEventListener('click',event=>{
      if(event.target!==dialog)return;
      const r=dialog.getBoundingClientRect();
      if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)close();
    });
    dialog.addEventListener('close',()=>{
      dialog.remove();
      active=null;
      if(trigger?.isConnected)trigger.focus({preventScroll:true});
      onClose?.();
    },{once:true});
    document.body.append(dialog);
    dialog.showModal();
    active=dialog;
    return true;
  }
  window.PortraitViewer={open,close};
})();
