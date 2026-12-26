(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const locale=window.PortfolioLocale, {text:t}=locale;
  const stops = [
    {slug:'meadow',get title(){return t('Jazz 草地','Jazz Meadow');}},
    {slug:'project',title:'Project Cabin'},
    {slug:'gallery',title:'Research Gallery'},
    {slug:'tower',title:'Career Tower'}
  ];
  // Route points follow the bends visible in the panorama.
  const paths = [
    [[.145,.8],[.183,.925],[.244,.924],[.315,.876],[.395,.843],[.465,.82]],
    [[.465,.82],[.530,.806],[.59,.774],[.63,.738],[.639,.703],[.627,.677],[.648,.651],[.703,.627]],
    [[.703,.627],[.78,.613],[.855,.577],[.90,.552],[.907,.53],[.884,.506]]
  ];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let actor = null;
  let current = 0, paused = reduced.matches, inRoom = false, riding = false;
  let destination = 0, animation = 0, pos = paths[0][0], soundOn = false;
  let mapView = null, inspecting = false;
  const mapLabels = Array.from(document.querySelectorAll('.marker'));
  let audio, audioGain, audioTimer, beat = 0;
  const setIcon = (el,name) => el.querySelector('use').setAttribute('href','#i-'+name);
  const announce = text => { $('announcement').textContent = text; };
  const num = n => String(n).padStart(2,'0');
  const icon = name=>'<svg aria-hidden="true"><use href="#i-'+name+'"/></svg>';
  const captions = [
    ['Jazz Meadow','Starting point'],['项目与比赛','Projects & competitions'],
    ['研究论文','Research papers'],['实习与工作','Work & internships']
  ];
  const mapHint=()=>t('拖动人物可转身，轻点建筑进入','Drag the character to turn. Select a building to enter.');
  function renderStops(){
    $('stops').replaceChildren();
    stops.forEach((s,i)=>{
      const button = document.createElement('button');
      button.className='stop'; button.dataset.stop=i;
      button.innerHTML='<img class="stamp" alt="" src="assets/stamp-'+i+'.png"><span class="stop-text"><span class="stop-no">STOP '+num(i)+'</span><strong>'+s.title+'</strong><small>'+t(...captions[i])+'</small></span>';
      $('stops').append(button);
    });
  }
  function navState(id){
    for(const name of ['home','featured','guide']){
      $(name).classList.toggle('chosen',name===id);
      if(name===id)$(name).setAttribute('aria-current','page');
      else $(name).removeAttribute('aria-current');
    }
  }
  function showDirectory(featured){
    const dialog=$('handbook'),list=$('guideList');
    const menu=window.portfolioDirectory();
    const id=featured?'featured':'guide';
    navState(id);
    $('directoryTitle').querySelector('use').setAttribute('href',featured?'#i-robot':'#i-book');
    $('directoryTitle').querySelector('span').textContent=$(id).textContent;
    list.replaceChildren();
    function entry(container,record){
      const {room,item,title,image,caption}=record;
      const b=document.createElement('button');
      b.type='button';
      b.dataset.room=room;b.dataset.item=item;
      b.setAttribute('aria-haspopup','dialog');
      if(featured){
        b.className='feature';
        b.innerHTML='<img alt="" src="'+image+'"><span><small>'+stops[room].title+'</small><strong>'+title+'</strong>'+caption+'</span>';
      }else{
        b.className='guide-entry';
        b.innerHTML='<span>'+(room===3?(item+1)+'F &nbsp; ':'')+title+'</span>'+icon('door');
      }
      container.append(b);
    }
    if(featured){
      menu.featured.forEach(record=>entry(list,record));
    }else{
      for(const group of menu.groups){
        const room=group[0].room;
        const section=document.createElement('section');
        section.innerHTML='<button type="button" class="category" data-room="'+room+'"><img alt="" src="assets/stamp-'+room+'.png">'+stops[room].title+'</button><div class="guide-entries"></div>';
        group.forEach(record=>entry(section.lastElementChild,record));
        list.append(section);
      }
    }
    dialog.showModal();list.scrollTop=0;updateActor();
  }
  function updateActor() {
    const stopped=paused || inRoom || inspecting || document.hidden || $('handbook').open;
    actor?.setPaused(stopped);mapView?.pause(stopped);
    setIcon($('pause'),paused?'play':'pause');
    $('pause').setAttribute('aria-pressed',String(paused));
    $('pause').title = paused?t('播放人物动画','Play animation'):t('暂停人物动画','Pause animation');
    $('pause').setAttribute('aria-label',$('pause').title);
  }
  function pose(ride) {
    $('actor').classList.toggle('riding',ride);
    const mode=ride?'ride':'dance';
    actor?.setMode(mode);mapView?.pose(mode);
    $('avatar').setAttribute('aria-label',ride?t('骑着自行车的女孩','Girl riding a bicycle'):t('在草地上跳 Jazz 的女孩','Girl dancing on the meadow'));
  }
  function inspectDancer() {
    if(inspecting || current!==0 || riding || inRoom || $('handbook').open)return;
    inspecting=window.PortraitViewer.open({
      trigger:$('inspectDancer'),
      onClose(){inspecting=false;updateActor();}
    });
    updateActor();
  }
  function followActor(follow) {
    const x=mapView?mapView.personPosition().x:pos[0];
    if(follow && $('terrain').offsetWidth>$('pan').clientWidth)
      $('pan').scrollLeft=x*$('terrain').offsetWidth-$('pan').clientWidth*.42;
  }
  function position(p,follow) {
    pos=p;
    $('actor').style.left=(p[0]*100)+'%';
    $('actor').style.top=(p[1]*100)+'%';
    followActor(follow);
  }
  function placeMapObjects(viewer) {
    if(!viewer.signPoints)return;
    mapLabels.forEach((label,i)=>{
      const spot=viewer.project(viewer.signPoints[i]);
      label.style.left=(spot.x*100)+'%';label.style.top=(spot.y*100)+'%';
    });
    if(!$('inspectDancer').hidden){
      const ground=viewer.personPosition();
      $('inspectDancer').style.left=(ground.x*100)+'%';$('inspectDancer').style.top=(ground.y*100)+'%';
    }
  }
  function initMap() {
    const world=$('world');
    let removeTrackListeners;
    function afterMapFrame(viewer){
      placeMapObjects(viewer);
      if(viewer===mapView && world.getAttribute('aria-busy')==='true'){
        world.setAttribute('aria-busy','false');
      }
    }
    function fallback(){
      removeTrackListeners?.();
      mapView=null;
      world.setAttribute('aria-busy','true');
      world.classList.remove('has-models');
      $('worldCamera').replaceChildren();
      const land=$('fallbackLand').content.firstElementChild.cloneNode(true);
      land.alt=t('草地上的小路连着三座建筑','A winding path links three buildings in a meadow');
      $('terrain').prepend(land);
      const reveal=()=>world.setAttribute('aria-busy','false');
      land.decode().then(reveal,reveal);
      for(const label of mapLabels){label.style.removeProperty('left');label.style.removeProperty('top');}
      $('inspectDancer').style.removeProperty('left');$('inspectDancer').style.removeProperty('top');
      actor??=window.makeActor($('avatar'));
      pose(riding || current>0);updateActor();followActor(true);
    }
    mapView=window.ModelStage?.village($('village'),index=>{if(index===0)inspectDancer();else enter(index);},afterMapFrame,fallback);
    if(mapView){
      $('world').classList.add('has-models');
      $('worldCamera').replaceChildren(window.modelControls(mapView,[t('人物','character')],$('village'),mapHint()));
      const track=document.createElement('label');
      track.className='map-track';
      track.innerHTML='<span>'+t('沿路平移','Pan along the path')+'</span><input type="range" min="0" max="100" step="0.1" value="0">';
      const slider=track.querySelector('input'),pan=$('pan');
      function syncTrack(){
        const travelWidth=pan.scrollWidth-pan.clientWidth;
        track.hidden=travelWidth<2;
        slider.value=travelWidth>0?pan.scrollLeft/travelWidth*100:0;
      }
      slider.oninput=()=>{pan.scrollLeft=(pan.scrollWidth-pan.clientWidth)*slider.value/100;};
      $('worldCamera').append(track);
      pan.addEventListener('scroll',syncTrack,{passive:true});
      // The translated hint may wrap to an extra line on a narrow screen.
      const resizeTrack=new ResizeObserver(()=>{
        syncTrack();
        world.style.setProperty('--camera-height',$('worldCamera').offsetHeight+'px');
      });
      resizeTrack.observe(pan);
      resizeTrack.observe($('worldCamera'));
      removeTrackListeners=()=>{
        resizeTrack.disconnect();pan.removeEventListener('scroll',syncTrack);
      };
      syncTrack();
      followActor(true);
    }else fallback();
  }
  function render() {
    $('inspectDancer').hidden=current!==0 || riding || inRoom;
    $('stops').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-current',String(i===current)));
    $('counter').innerHTML=num(current+1)+' <i>/</i> 04';
    $('placeName').textContent=riding?t('骑行中 · ','Riding to ')+stops[destination].title:current?stops[current].title:t('草地起点','Meadow Start');
    $('journey').disabled=riding;
    $('journey').querySelector('span').textContent=riding?t('骑行中…','Riding…'):current?t('进入 ','Enter ')+stops[current].title:t('与我同行！','Ride with me');
  }
  function setAddress(index,inside,replace=false) {
    const hash='#'+stops[index].slug+(inside?'/inside':'');
    if(location.hash!==hash) history[replace?'replaceState':'pushState'](null,'',hash);
  }
  function finishRide(index,follow=true) {
    cancelAnimationFrame(animation); riding=false;current=index;destination=index;
    pose(index>0);mapView?.setRider(index,index,0);
    position(index?paths[index-1].at(-1):paths[0][0],follow);
    render();updateActor();
  }
  function expand(value) {
    $('world').classList.toggle('expanded',value);
    document.body.classList.toggle('map-open',value);
    $('expand').setAttribute('aria-pressed',String(value));
    $('expand').title=value?t('收起地图','Collapse map'):t('展开地图','Expand map');
    $('expand').setAttribute('aria-label',$('expand').title);
    position(pos,true);
  }
  function leaveRoom() {
    inRoom=false;
    setAddress(current,false,true);
    render();updateActor();
  }
  function enter(index,updateAddress=true,item) {
    if($('world').classList.contains('expanded')) expand(false);
    if(!index){finishRide(0);if(updateAddress)setAddress(0,false);return;}
    finishRide(index);
    if(updateAddress)setAddress(index,true);
    inRoom=true;updateActor();
    window.Rooms.open(index,leaveRoom,()=>{
      leaveRoom();
      if(index<3) travel(index+1);
    },item);
  }
  function travel(index) {
    if(index===current || index!==current+1 || riding){enter(index);return;}
    let start;
    const points=paths[current], lengths=[0];
    for(let i=1;i<points.length;i++){
      const dx=(points[i][0]-points[i-1][0])*$('terrain').offsetWidth;
      const dy=(points[i][1]-points[i-1][1])*$('terrain').offsetHeight;
      lengths.push(lengths[i-1]+Math.hypot(dx,dy));
    }
    destination=index; riding=true;pose(true);render();
    const arrive=()=>{finishRide(index);setAddress(index,false);announce(t('抵达'+stops[index].title+'，点击建筑标签即可进入。','Arrived at '+stops[index].title+'. Select the building to enter.'));};
    if(reduced.matches || paused){arrive();return;}
    function frame(t) {
      if(!riding)return;
      if(start===undefined)start=t;
      const u=Math.min((t-start)/2500,1);
      if(u===1 || paused || reduced.matches){arrive();return;}
      const dist=u*u*(3-2*u)*lengths.at(-1);
      mapView?.setRider(current,index,u*u*(3-2*u));
      const j=Math.max(1,lengths.findIndex(d=>d>=dist));
      const k=(dist-lengths[j-1])/(lengths[j]-lengths[j-1]);
      position(points[j-1].map((v,n)=>v+(points[j][n]-v)*k),true);
      animation=requestAnimationFrame(frame);
    }
    animation=requestAnimationFrame(frame);
  }
  function syncAddress() {
    if(inspecting)window.PortraitViewer.close();
    if(inRoom){window.Rooms.close();inRoom=false;}
    if($('handbook').open)$('handbook').close();
    const [slug,inside]=location.hash.slice(1).split('/');
    const index=Math.max(0,stops.findIndex(s=>s.slug===slug));
    finishRide(index);
    if(inside==='inside' && index)enter(index,false);
  }
  $('journey').onclick=()=>current?enter(current):travel(1);
  $('inspectDancer').onclick=inspectDancer;
  // The illustrated-map fallback also accepts direct taps on the dancer.
  let dancerPress=null;
  $('actor').onpointerdown=e=>{
    if(e.isPrimary&&e.button===0)dancerPress={id:e.pointerId,x:e.clientX,y:e.clientY};
  };
  $('actor').onpointermove=e=>{
    if(dancerPress?.id===e.pointerId&&Math.hypot(e.clientX-dancerPress.x,e.clientY-dancerPress.y)>5)dancerPress=null;
  };
  $('actor').onpointerup=e=>{
    const pressed=dancerPress;dancerPress=null;
    if(pressed?.id===e.pointerId&&Math.hypot(e.clientX-pressed.x,e.clientY-pressed.y)<=5)inspectDancer();
  };
  $('actor').onpointercancel=$('actor').onpointerleave=()=>{dancerPress=null;};
  document.querySelectorAll('[data-door]').forEach(button=>{
    let press=null;
    button.onpointerdown=e=>{press={x:e.clientX,y:e.clientY,moved:false};};
    button.onpointermove=button.onpointerup=e=>{
      if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>5)press.moved=true;
    };
    button.onpointerleave=e=>{if(press&&e.buttons)press.moved=true;};
    button.onpointercancel=()=>{if(press)press.moved=true;};
    button.onclick=e=>{
      if(e.detail===0||!press?.moved)enter(Number(button.dataset.door));
      press=null;
    };
  });
  $('stops').onclick=e=>{const b=e.target.closest('[data-stop]');if(b)enter(Number(b.dataset.stop));};
  $('guideList').onclick=e=>{
    const b=e.target.closest('button[data-room]'); if(!b)return;
    $('handbook').close();
    enter(Number(b.dataset.room),true,b.hasAttribute('data-item')?Number(b.dataset.item):undefined);
  };
  $('guide').onclick=()=>showDirectory(false);
  $('featured').onclick=()=>showDirectory(true);
  $('closeGuide').onclick=()=>$('handbook').close();
  $('handbook').addEventListener('close',()=>{navState('home');updateActor();});
  $('handbook').addEventListener('click',e=>{
    if(e.target!==$('handbook'))return;
    const r=e.target.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();
  });
  function home(){enter(0);window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});}
  $('home').onclick=home;
  $('pause').onclick=()=>{paused=!paused;updateActor();};
  reduced.addEventListener('change',e=>{paused=e.matches;updateActor();});
  $('expand').onclick=()=>expand(!$('world').classList.contains('expanded'));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!inspecting&&document.body.classList.contains('map-open'))expand(false);});
  document.addEventListener('visibilitychange',updateActor);
  window.addEventListener('hashchange',syncAddress);
  // A quiet, original four-bar jazz waltz, synthesized only after opt-in.
  function note(pitch,time,duration,volume) {
    const osc=audio.createOscillator(),env=audio.createGain();
    osc.type='triangle';osc.frequency.value=440*2**((pitch-69)/12);
    env.gain.setValueAtTime(.0001,time);env.gain.exponentialRampToValueAtTime(volume,time+.025);
    env.gain.exponentialRampToValueAtTime(.0001,time+duration);
    osc.connect(env);env.connect(audioGain);osc.start(time);osc.stop(time+duration+.02);
  }
  function playBeat() {
    if(!soundOn || document.hidden)return;
    const chords=[[53,57,60,64],[50,53,57,60],[55,59,62,65],[48,55,59,64]];
    const chord=chords[Math.floor(beat/3)%4],t=audio.currentTime+.02;
    if(beat%3===0)note(chord[0]-12,t,.75,.22);
    else chord.slice(1).forEach((n,i)=>note(n,t+i*.022,.5,.08));
    beat++;
  }
  $('sound').onclick=async()=>{
    if(!soundOn){
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio){announce(t('当前浏览器无法播放声音。','Audio is unavailable in this browser.'));return;}
      audio??=new Audio();
      if(!audioGain){audioGain=audio.createGain();audioGain.gain.value=.24;audioGain.connect(audio.destination);}
      await audio.resume();soundOn=true;playBeat();audioTimer=setInterval(playBeat,515);
    }else{soundOn=false;clearInterval(audioTimer);await audio.suspend();}
    refreshSound();
  };
  function refreshSound(){
    setIcon($('sound'),soundOn?'sound':'mute');
    $('sound').querySelector('span').textContent=soundOn?t('声音开','Sound on'):t('声音关','Sound off');
    $('sound').setAttribute('aria-label',soundOn?t('关闭声音','Mute sound'):t('开启声音','Enable sound'));
    $('sound').setAttribute('aria-pressed',String(soundOn));
  }
  function localize(){
    document.title=t('世界漫游 · 周宜静','My Little World · Yijing Zhou');
    document.querySelector('meta[name="description"]').content=t('从草地出发，骑车探索周宜静的机器人项目、研究论文与工作经历。','Explore Yijing Zhou’s robotics projects, research and work on a ride through a miniature world.');
    $('resume').download=t('周宜静-机器人研发简历.pdf','Yijing-Zhou-CV.pdf');
    $('resume').title=t('下载中文简历（PDF）','Download CV (PDF in Chinese)');
    $('announcement').textContent='';
    $('worldCamera').querySelector('.model-controls')?.localize?.([t('人物','character')],mapHint());
    const panLabel=$('worldCamera').querySelector('.map-track span');
    if(panLabel)panLabel.textContent=t('沿路平移','Pan along the path');
    const land=$('terrain').querySelector('.land');
    if(land)land.alt=t('草地上的小路连着三座建筑','A winding path links three buildings in a meadow');
    const big=$('world').classList.contains('expanded');
    $('expand').title=big?t('收起地图','Collapse map'):t('展开地图','Expand map');
    $('expand').setAttribute('aria-label',$('expand').title);
    $('avatar').setAttribute('aria-label',riding||current?t('骑着自行车的女孩','Girl riding a bicycle'):t('在草地上跳 Jazz 的女孩','Girl dancing on the meadow'));
    renderStops();refreshSound();render();updateActor();
  }
  document.addEventListener('portfolio-language',localize);
  localize();initMap();syncAddress();
})();
