(() => {
  'use strict';
  const key='little-world-language';
  const requested=new URL(location.href).searchParams.get('lang');
  let language='zh';
  try { if(localStorage.getItem(key)==='en')language='en'; } catch {}
  if(requested==='zh'||requested==='en')language=requested;
  const text=(zh,en)=>language==='en'?en:zh;

  function control(){
    const group=document.createElement('div');
    group.className='language-switch';
    group.setAttribute('role','group');
    group.setAttribute('aria-label',text('选择语言','Language'));
    for(const lang of ['zh','en']){
      const button=document.createElement('button');
      button.type='button';
      button.dataset.language=lang;
      button.lang=lang==='zh'?'zh-CN':'en';
      button.textContent=lang==='zh'?'中文':'EN';
      button.setAttribute('aria-label',lang==='zh'?'中文':'English');
      button.setAttribute('aria-pressed',String(language===lang));
      button.addEventListener('click',()=>setLanguage(lang));
      group.append(button);
    }
    return group;
  }
  function update(){
    document.documentElement.lang=text('zh-CN','en');
    document.querySelectorAll('.language-switch').forEach(group=>{
      group.setAttribute('aria-label',text('选择语言','Language'));
      for(const b of group.children)b.setAttribute('aria-pressed',String(b.dataset.language===language));
    });
    document.querySelectorAll('[data-en]').forEach(el=>{
      el.dataset.zh??=el.textContent;
      el.textContent=text(el.dataset.zh,el.dataset.en);
    });
    document.querySelectorAll('[data-en-label]').forEach(el=>{
      el.dataset.zhLabel??=el.getAttribute('aria-label');
      el.setAttribute('aria-label',text(el.dataset.zhLabel,el.dataset.enLabel));
    });
  }
  function syncQuery(){
    const url=new URL(location.href);
    if(url.searchParams.has('lang') && url.searchParams.get('lang')!==language){
      url.searchParams.set('lang',language);
      history.replaceState(history.state,'',url);
    }
  }
  window.addEventListener('popstate',syncQuery);
  function setLanguage(next){
    if(language===next)return;
    language=next;
    try { localStorage.setItem(key,language); } catch {}
    syncQuery();
    update();
    document.dispatchEvent(new Event('portfolio-language'));
  }
  window.PortfolioLocale={text,control,get english(){return language==='en';}};
  document.querySelector('.world-actions').prepend(control());
  update();
})();
