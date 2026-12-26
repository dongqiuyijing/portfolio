(() => {
  'use strict';

  // The floor number follows the order of the experiences, from 1F to 3F.
  const careers = [
    {
      id: 'guojiang', label: '国匠实习', title: '犬类表情识别自平衡机器人',
      role: '国匠 · 研发实习', period: '2025 年 3–5 月',
      summary: '我在树莓派上部署犬类表情识别模型，调试两轮底盘的平衡控制，让小车能跟随目标、避开障碍。',
      photo: 'prototype.webp', alt: '国匠实习期间的两轮自平衡小车原型'
    },
    {
      id: 'xingxin', label: '行信医疗实习', title: '血管三维扫描机械臂',
      role: '行信医疗 · 运动控制实习', period: '2025 年 7–10 月',
      summary: '我用深度相机采集手臂轮廓，规划平滑的扫描轨迹，再把标定、机械臂控制和碰撞检测集成到桌面软件里。',
      photo: 'arm.webp', alt: '机械臂沿手臂血管扫描的示意图'
    },
    {
      id: 'mantis', label: '双臂质检', title: 'Mantis 双臂质检',
      role: '当前工作', period: '机械臂运动控制',
      summary: '我让两条机械臂轮流夹持零件，各向相机展示三个面。换手后，原本被夹爪挡住的部分也能拍清楚。',
      photo: 'o6-cover.webp', alt: '两条机械臂在环形灯下交接零件'
    }
  ];
  const locale=window.PortfolioLocale,{text:t}=locale;
  const careersEN=[
    {
      label:'Guojiang',title:'Two-wheel balancing robot',
      role:'Guojiang · R&D internship',period:'Mar–May 2025',
      summary:'I deployed a model that recognizes canine expressions and tuned the robot’s balance controller so it could follow a target and avoid obstacles.',
      alt:'A two-wheeled, self-balancing robot prototype built at Guojiang'
    },
    {
      label:'Xingxin Medical',title:'Robotic vascular scanning',
      role:'Xingxin Medical · Motion control internship',period:'Jul–Oct 2025',
      summary:'I used depth data to plan a smooth scanning path, then integrated calibration, robot control and collision checks into a desktop app.',
      alt:'A robotic arm scanning blood vessels in a forearm model'
    },
    {
      label:'Mantis QC',title:'Mantis dual-arm inspection',
      role:'Current work',period:'Robot motion control',
      summary:'I programmed two arms to pass a part between them. Each presents three faces to the camera, revealing the surfaces hidden by the other gripper.',
      alt:'Two robot arms passing a part under a ring light'
    }
  ];
  function careerEntry(i){
    return locale.english?{...careers[i],...careersEN[i]}:careers[i];
  }
  function roomInfo(index){
    if(index===1)return {
      title:'Project Cabin',
      hint:matchMedia('(pointer: coarse)').matches
        ?t('点点地板带我走走，轻点发光的物件查看项目。','Tap the floor to walk. Tap a glowing object to view a project.')
        :t('移动鼠标带我逛逛，轻点发光的物件查看项目。','Move your cursor to walk around. Select a glowing object to view a project.'),
      items:window.cabinProjects.map(project=>t(project.title,project.en))
    };
    if(index===2)return {
      title:'Research Gallery',
      hint:matchMedia('(hover: none)').matches
        ?t('按住画和我一起看，轻点画可以读论文。','Hold a painting to look at it with me. Tap to read the paper.')
        :t('把鼠标移到画上，我会跟着看。点画可以读论文。','Hover over a painting and I’ll look that way. Select it to read the paper.'),
      items:[t('医学图像分割','Medical imaging'),t('机器人操作','Robot manipulation')]
    };
    if(index===3)return {
      title:'Career Tower',
      hint:t('选一层，走进一段经历。','Choose a floor to explore my work and internships.'),
      items:careers.map((entry,i)=>careerEntry(i).label)
    };
  }
  let active = null;

  const icons = {
    map:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Zm6-2v16m6-14v16"/>',
    ride:'<circle cx="5.5" cy="16.5" r="4"/><circle cx="18.5" cy="16.5" r="4"/><path d="m6 16 4-9 5 9H6m3-9h4m2-4h3l2 13"/>',
    plus:'<path d="M12 5v14m-7-7h14"/>',
    door:'<path d="M3 21h18M6 21V4l10-1v18m0-15h3v15m-7-8h.1"/>'
  };
  const icon=(name)=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>';
  function appendText(parent,tag,text,className) {
    const el=document.createElement(tag);
    el.textContent=text;
    if(className)el.className=className;
    parent.append(el);
    return el;
  }
  function close() { if(active)active.close(); }
  function open(index,onExit,onNext,initialItem) {
    let info=roomInfo(index); if(!info)return; close();
    const original=document.activeElement, root=document.createElement('dialog');
    root.className='lw-room lw-room-'+index;
    root.setAttribute('aria-labelledby','lw-room-title');
    root.innerHTML='<div class="lw-layout"><header class="lw-header"><button type="button" class="lw-quiet" data-exit>'+icon('map')+'<span></span></button></header>'+
      '<main class="lw-main"><h2 id="lw-room-title">'+info.title+'</h2><p class="lw-hint">'+info.hint+'</p><div class="lw-scene"><div class="lw-model"><canvas class="lw-source" aria-hidden="true"></canvas><div class="lw-object-host" role="group" aria-label="'+info.title+'立体视图"></div></div><div class="lw-markers"></div></div>'+
      '<div class="lw-actions"></div></main></div>';
    root.querySelector('.lw-header').append(locale.control());
    document.body.append(root); root.showModal();
    // Regular visits start on 1F. Direct notebook links retain their own floor.
    let floor=index===3 && careers[initialItem] ? initialItem : 0;
    let timer=0,detail=null,detailTrigger=null,projectPage=null;
    const scene=root.querySelector('.lw-scene'), markers=root.querySelector('.lw-markers'), actions=root.querySelector('.lw-actions');
    const model=scene.querySelector('.lw-model'), canvas=model.querySelector('.lw-source'), host=model.querySelector('.lw-object-host');
    let viewer=null, tools=null, unavailable=false, flatCabin=null, closing=false;
    let musician=null;
    function positionTargets(){
      const studio=viewer||flatCabin;
      if(!studio?.markerPosition)return;
      for(const [i,b] of Array.from(markers.children).entries()){
        const uv=studio.markerPosition(i);
        if(!uv)continue;
        b.style.setProperty('--x',uv.x*100+'%');b.style.setProperty('--y',uv.y*100+'%');
      }
    }
    host.addEventListener('cabin-layout',positionTargets);
    function useCanvas() {
      if(unavailable)return;
      unavailable=true;
      const focusWasOnControls=tools?.contains(document.activeElement);
      root.classList.remove('lw-room-interactive');
      tools?.remove();
      host.hidden=true;
      const previous=viewer;
      viewer=null;
      previous?.destroy();
      if(index===1&&!closing){
        flatCabin=window.makeFlatCabin(canvas,i=>showDetails(i,markers.children[i]),positionTargets);
        flatCabin.pauseRoom(!!detail);
      }
      if(focusWasOnControls)root.querySelector('[data-exit]').focus();
    }
    function teardown() {
      closing=true;window.removeEventListener('message',onPageMessage);document.removeEventListener('portfolio-language',localize);clearTimeout(timer);musician?.destroy();musician=null;useCanvas();flatCabin?.destroy();root.close();root.remove();active=null;
      if(original?.isConnected)original.focus({preventScroll:true});
    }
    active={close:teardown};
    const leave=(callback)=>{teardown();if(typeof callback==='function')callback();};
    root.querySelector('[data-exit]').onclick=()=>leave(onExit);
    function onPageMessage(event) {
      const expected=[null,'return-to-project-cabin','return-to-research-gallery','return-to-career-tower'][index];
      if(projectPage && event.source===projectPage.contentWindow && event.origin===location.origin && event.data===expected)hideDetails();
    }
    window.addEventListener('message',onPageMessage);
    function hideDetails() {
      if(!detail || detail.classList.contains('lw-leaving'))return;
      const panel=detail;
      function finish() {
        if(closing || detail!==panel)return;
        panel.close();panel.remove();detail=null;projectPage=null;
        (viewer||flatCabin)?.pauseRoom?.(false);musician?.pause(false);
        if(detailTrigger?.isConnected)detailTrigger.focus({preventScroll:true});
      }
      if(projectPage && !matchMedia('(prefers-reduced-motion: reduce)').matches){
        panel.classList.add('lw-leaving');
        const exit=panel.animate([{opacity:getComputedStyle(panel).opacity,transform:getComputedStyle(panel).transform},
          {opacity:0,transform:'translateY(10px)'}],{duration:160,easing:'ease-in',fill:'forwards'});
        exit.finished.then(finish,finish);
      }else finish();
    }
    let detailIndex;
    function renderDetails(){
      const i=detailIndex;
      const career=index===3, paper=index===2;
      const label=paper?t(window.galleryPapers[i].title,window.galleryPapers[i].en):info.items[i];
      const title=career?(i+1)+'F · '+label:label;
      const back=career?t('返回本层','Back to floor'):paper?t('返回画廊','Back to gallery'):t('返回小屋','Back to cabin');
      // Research notebooks have their own bilingual controls. Switch in place
      // so a reader can keep the same experiment, video and reading position.
      if(paper && projectPage){
        detail.querySelector('#lw-detail-title').textContent=title;
        detail.querySelector('.lw-quiet span').textContent=back;
        projectPage.title=title;
        syncPaperLanguage();
        return;
      }
      const wasOpen=detail.open;
      const oldDoc=projectPage?.contentDocument?.scrollingElement;
      const readerFraction=oldDoc?oldDoc.scrollTop/Math.max(1,oldDoc.scrollHeight-oldDoc.clientHeight):0;
      detail.replaceChildren();
      const bar=document.createElement('header');bar.className='lw-project-bar';
      const closeButton=appendText(bar,'button','','lw-quiet');
      closeButton.type='button';closeButton.autofocus=true;
      closeButton.innerHTML=icon('door');
      appendText(closeButton,'span',back);
      closeButton.onclick=hideDetails;
      appendText(bar,'span',title).id='lw-detail-title';
      bar.append(locale.control());
      const frame=document.createElement('iframe');
      projectPage=frame;
      frame.title=title;
      frame.allowFullscreen=true;
      if(paper){
        frame.src='research/'+window.galleryPapers[i].id+'/index.html?lang='+t('zh','en');
        frame.addEventListener('load',syncPaperLanguage);
      }else{
        const page=career?'career/'+careers[i].id+'/index.html':window.cabinProjects[i].page;
        frame.src=career && careers[i].id!=='mantis'
          ?page+'?lang='+t('zh','en')
          :page.replace('index.html',t('index.html','index.en.html'));
      }
      if(readerFraction>0)frame.addEventListener('load',()=>{
        const doc=frame.contentDocument?.scrollingElement;
        if(doc)doc.scrollTop=readerFraction*(doc.scrollHeight-doc.clientHeight);
      },{once:true});
      detail.append(bar,frame);
      if(wasOpen)bar.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
    }
    function syncPaperLanguage(){
      projectPage?.contentWindow?.postMessage({type:'gallery-language',language:t('zh','en')},location.origin);
    }
    function showDetails(i,trigger) {
      if(detail || !info.items[i])return;
      detailIndex=i;
      detailTrigger=trigger;
      detail=document.createElement('dialog');detail.className='lw-detail lw-project-page';
      detail.setAttribute('aria-labelledby','lw-detail-title');
      renderDetails();
      root.append(detail);detail.showModal();
      (viewer||flatCabin)?.pauseRoom?.(true);
      musician?.pause(true);
      detail.oncancel=e=>{e.preventDefault();hideDetails();};
      detail.onclick=e=>{
        if(e.target!==detail)return;
        const r=detail.getBoundingClientRect();
        if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)hideDetails();
      };
    }
    let syncFloor;
    if(index===3){
      // A single illustrated sheet keeps all floors at the same scale.
      // Positions are the three 1024 x 512 viewports in the approved artwork.
      const exhibit=document.createElement('button');
      exhibit.type='button';exhibit.className='lw-workcell';
      exhibit.setAttribute('aria-haspopup','dialog');
      const studio=document.createElement('img');
      studio.fetchPriority='high';studio.src='assets/career-floors.webp';studio.draggable=false;studio.alt='';
      studio.width=1024;studio.height=1536;
      exhibit.append(studio);model.replaceChildren(exhibit);
      markers.className='lw-floor-controls';
      markers.setAttribute('role','group');
      actions.innerHTML='<div class="lw-floor-caption" aria-live="polite" aria-atomic="true"></div>'+
        '<button type="button" class="lw-primary lw-enter" aria-haspopup="dialog">'+icon('door')+'<span></span></button>';
      const caption=actions.querySelector('.lw-floor-caption');
      // Distinct image elements prevent the previous floor's photo from
      // remaining visible during a slow response or a quick sequence of taps.
      const photos=careers.map((entry,i)=>{
        const photo=new Image();
        photo.className='lw-career-photo';
        photo.hidden=i!==floor;
        photo.fetchPriority=i===floor?'high':'low';
        photo.decoding='async';
        photo.src='career/'+entry.id+'/assets/'+entry.photo;
        return photo;
      });
      actions.prepend(...photos);
      const enter=actions.querySelector('.lw-enter');
      syncFloor=()=>{
        markers.setAttribute('aria-label',t('选择电梯楼层','Choose a floor'));
        for(const b of markers.children){
          const i=Number(b.dataset.floor);
          b.lastElementChild.textContent=info.items[i];
          b.setAttribute('aria-pressed',String(i===floor));
          b.setAttribute('aria-label',t((i+1)+'楼，','Floor '+(i+1)+', ')+info.items[i]);
        }
        const entry=careerEntry(floor);
        studio.style.objectPosition='center '+([1018,515,4][floor]/1024*100)+'%';
        exhibit.setAttribute('aria-label',t('查看经历，','View details for ')+entry.title);
        photos.forEach((photo,i)=>{
          photo.hidden=i!==floor;
          photo.fetchPriority=photo.hidden?'low':'high';
        });
        photos[floor].alt=entry.alt;
        caption.replaceChildren();
        appendText(caption,'div',entry.role+(floor===2?' · ':'  /  ')+entry.period,'lw-career-meta');
        appendText(caption,'h3',entry.title);
        appendText(caption,'p',entry.summary);
        enter.querySelector('span').textContent=t('查看经历','View details');
        enter.setAttribute('aria-label',t('查看经历，','View details for ')+entry.label);
      };
      info.items.forEach((name,i)=>{
        const b=document.createElement('button');b.type='button';b.dataset.floor=i;
        appendText(b,'b',(i+1)+'F');
        appendText(b,'span',name);
        markers.append(b);
        b.onclick=()=>{
          if(floor===i)return;
          clearTimeout(timer);floor=i;syncFloor();
          scene.classList.remove('lw-lift-change');void scene.offsetWidth;scene.classList.add('lw-lift-change');
          timer=setTimeout(()=>scene.classList.remove('lw-lift-change'),480);
        };
      });
      exhibit.onclick=()=>showDetails(floor,exhibit);
      enter.onclick=()=>showDetails(floor,enter);
    } else {
      const positions=index===1?[[35,27],[54,48],[76,50]]:[[32,52],[68,52]];
      info.items.forEach((name,i)=>{
        const b=document.createElement('button'); b.type='button';b.className='lw-marker';
        b.style.setProperty('--x',positions[i][0]+'%');b.style.setProperty('--y',positions[i][1]+'%');
        if(index===1){
          b.className='lw-exhibit-arrow';b.setAttribute('aria-label','查看'+name);b.setAttribute('aria-haspopup','dialog');
          b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m5 9 7 7 7-7"/></svg>';
          const pointAt=()=>{(viewer||flatCabin)?.highlight?.(i);};
          const leaveItem=()=>{(viewer||flatCabin)?.highlight?.(null);};
          b.onfocus=pointAt;b.onblur=leaveItem;b.onpointerenter=pointAt;b.onpointerleave=leaveItem;
          b.onkeydown=e=>{
            if(viewer&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
              e.preventDefault();viewer.select(i);viewer.turn(e.key==='ArrowLeft'?-Math.PI/8:Math.PI/8);
            }
          };
        }else{
          b.innerHTML='<span>'+icon('plus')+name+'</span>';
        }
        b.onclick=()=>showDetails(i,b);
        markers.append(b);
      });
      actions.innerHTML='<button class="lw-primary">'+icon('ride')+'<span></span></button>';
      actions.querySelector('button').onclick=()=>leave(onNext||onExit);
    }
    root.addEventListener('cancel',e=>{if(e.target===root){e.preventDefault();leave(onExit);}});
    if(index===2) {
      canvas.remove();host.remove();
      const interior=document.createElement('img');
      interior.className='studio-interior';
      interior.src='assets/gallery-studio/interior.webp';
      interior.alt='阳光穿过白纱窗帘，左侧画架旁摆着画材，右侧墙上挂着机械臂画作。';
      interior.width=1672;interior.height=941;interior.draggable=false;
      model.append(interior);
      viewer=window.mountStudioPictures(model,showDetails);
      root.classList.add('lw-room-interactive');
      tools=window.modelControls(viewer,info.items,model,'拖动画作可以转动');
      tools.classList.add('lw-view-controls');actions.before(tools);
      musician=window.mountGalleryMusician(model,markers);
    } else if(index===1 && window.ModelStage?.room) {
      try {
        viewer=window.ModelStage.room(host,index,floor,id=>showDetails(id,markers.children[id]),useCanvas);
        if(viewer && !unavailable) {
          root.classList.add('lw-room-interactive');
          positionTargets();
        } else if(unavailable) {
          viewer?.destroy();viewer=null;
        } else {
          useCanvas();
        }
      } catch { useCanvas(); }
    } else if(index===1) {
      useCanvas();
    }
    function localize(){
      info=roomInfo(index);
      root.querySelector('[data-exit] span').textContent=t('返回小路','Back to map');
      root.querySelector('.lw-hint').textContent=info.hint;
      if(index===3)syncFloor();
      else{
        if(index===1){
          host.setAttribute('aria-label',t('Project Cabin 立体视图','3D view of Project Cabin'));
          Array.from(markers.children).forEach((b,i)=>b.setAttribute('aria-label',t('查看','View ')+info.items[i]));
        }else{
          model.querySelector('.studio-interior').alt=t('阳光穿过白纱窗帘，左侧画架旁摆着画材，右侧墙上挂着机械臂画作。','A sunlit studio with medical scans on the left and a robot arm painting on the right.');
          model.querySelector('.gallery-musician').setAttribute('aria-label',t('坐在两幅研究画作之间弹吉他的我','I’m playing guitar between two research exhibits'));
          model.querySelectorAll('.studio-picture').forEach((b,i)=>b.setAttribute('aria-label',t(window.galleryPapers[i].title,window.galleryPapers[i].en)));
          Array.from(markers.children).forEach((b,i)=>b.querySelector('span').lastChild.textContent=info.items[i]);
          tools.localize(t(info.items,['STAR','AEM']),t('拖动画作可以转动','Drag a painting to rotate it'));
        }
        actions.querySelector('button span').textContent=t('继续骑行','Keep riding');
      }
      if(detail&&!detail.classList.contains('lw-leaving'))renderDetails();
    }
    document.addEventListener('portfolio-language',localize);
    localize();
    if(Number.isInteger(initialItem) && info.items[initialItem]){
      showDetails(initialItem,index===3?actions.querySelector('.lw-enter'):markers.children[initialItem]);
    }
  }
  window.Rooms={open,close};
})();
