(() => {
  'use strict';
  window.modelControls = function modelControls(viewer,names,host,hint){
    const bar=document.createElement('div');bar.className='model-controls';
    const instructions=document.createElement('span');instructions.textContent=hint;bar.append(instructions);
    const tools=document.createElement('div');tools.className='turn-tools';bar.append(tools);
    const rotatable=viewer.models.filter(model=>model.rotatable);
    if(rotatable.length>1){
      const select=document.createElement('select');select.setAttribute('aria-label','选择要转动的模型');
      for(const {id} of rotatable){
        const option=document.createElement('option');option.value=String(id);option.textContent=names[id];select.append(option);
      }
      select.onchange=()=>viewer.select(+select.value);
      host.addEventListener('model-select',e=>{select.value=String(e.detail);});
      tools.append(select);
    }

    const arc='<path d="M6 8a7.5 7.5 0 1 1-1 8M6 3v5H1"/>';
    for(const [shape,action] of [
      [arc,()=>viewer.turn(-Math.PI/8)],
      ['<g transform="translate(24 0) scale(-1 1)">'+arc+'</g>',()=>viewer.turn(Math.PI/8)],
      ['<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>',()=>viewer.reset()]
    ]){
      const b=document.createElement('button');b.type='button';
      b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+shape+'</svg>';b.onclick=action;tools.append(b);
    }
    bar.localize=(labels,hint)=>{
      const {text:t}=window.PortfolioLocale;
      instructions.textContent=hint;
      const select=tools.querySelector('select');
      if(select){
        select.setAttribute('aria-label',t('选择要转动的模型','Choose a model to rotate'));
        for(const option of select.options)option.textContent=labels[option.value];
      }
      const target=rotatable.length===1?labels[rotatable[0].id]:t('模型','model');
      const titles=[
        t('向左转动'+target,'Turn '+target+' left'),
        t('向右转动'+target,'Turn '+target+' right'),
        t('恢复'+target+'朝向','Reset '+target+' orientation')
      ];
      tools.querySelectorAll('button').forEach((b,i)=>{
        b.title=titles[i];b.setAttribute('aria-label',titles[i]);
      });
    };
    bar.localize(names,hint);
    return bar;
  };
})();
