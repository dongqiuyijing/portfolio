/* The camera stays in place. Each exhibit has its own pivot and hit geometry. */
(() => {
  'use strict';
  const T=window.THREE;
  if(!T)return;
  function disposeGroup(group){
    const geometries=new Set(),materials=new Set(),textures=new Set();
    group.traverse(obj=>{
      if(obj.isInstancedMesh)obj.dispose();
      if(obj.geometry)geometries.add(obj.geometry);
      if(obj.material)for(const m of [].concat(obj.material))materials.add(m);
    });
    for(const mat of materials){for(const v of Object.values(mat))if(v?.isTexture)textures.add(v);mat.dispose();}
    for(const tex of textures)tex.dispose();
    for(const geom of geometries)geom.dispose();
  }
  function create(host,world,onPick,onChange,onLoss,studio=false){
    let renderer;
    try{renderer=new T.WebGLRenderer({alpha:!world,antialias:true,powerPreference:'low-power'});}catch{return null;}
    const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,160);
    const canvas=renderer.domElement;
    canvas.className='model-canvas';canvas.setAttribute('aria-hidden','true');host.append(canvas);
    renderer.setClearColor(world?0xbcd6de:0xffffff,world?1:0);
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate=false;renderer.outputColorSpace=T.SRGBColorSpace;
    const fill=new T.HemisphereLight(0xfff9ea,0xc3bf9e,1.85);
    const sun=new T.DirectionalLight(0xffebd0,2.0);
    sun.position.set(-9,16,10);sun.castShadow=true;
    const reach=world?20:8;
    Object.assign(sun.shadow.camera,{left:-reach,right:reach,top:reach,bottom:-reach,near:.5,far:60});
    sun.shadow.mapSize.set(world?2048:1024,1024);sun.shadow.bias=-.0007;sun.shadow.normalBias=.018;
    scene.add(fill,sun,sun.target);
    const target=world?new T.Vector3(0,1.85,0):studio?new T.Vector3(0,2,-.15):new T.Vector3(0,1.9,0);
    camera.position.copy(target).add(world?new T.Vector3(2.8,10.4,25):studio?new T.Vector3(7,7.4,16):new T.Vector3(4.3,5.2,18));
    camera.lookAt(target);camera.updateMatrixWorld();
    const models=[], ray=new T.Raycaster(),ndc=new T.Vector2(),v=new T.Vector3();
    let frame=0,timer=0,dead=false,animation=null,overlay=null,spin=null,selected=null;
    function render(t){
      frame=0;if(dead || !host.clientWidth || !host.clientHeight)return;
      try {
        const playing=animation?.(t)===true;
        renderer.render(scene,camera);overlay?.(t);onChange?.(api);
        if(playing)timer=setTimeout(invalidate,24);
      } catch(error) {
        if(!world || !onLoss)throw error;
        console.error('Village render:',error);
        api.destroy();onLoss();
      }
    }
    function invalidate(){clearTimeout(timer);if(!dead&&!frame)frame=requestAnimationFrame(render);}
    function shadow(){renderer.shadowMap.needsUpdate=true;invalidate();}
    function size(){
      const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
      const aspect=w/h, height=world?Math.max(7.8,28.2/aspect):studio?Math.max(9.15,13.6/aspect):Math.max(6.85,11.9/aspect);
      Object.assign(camera,{left:-height*aspect/2,right:height*aspect/2,top:height/2,bottom:-height/2});
      camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.65));
      renderer.setSize(w,h,false);invalidate();
    }
    function findHit(e){
      if(!models.length)return null;
      const r=canvas.getBoundingClientRect();ndc.set((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height);
      ray.setFromCamera(ndc,camera);
      for(const hit of ray.intersectObjects(models.map(m=>m.group),true)){
        let obj=hit.object,model=null;
        while(obj&&obj.visible){model=model||models.find(m=>m.group===obj);obj=obj.parent;}
        if(!obj&&model)return model;
      }
      return null;
    }
    function select(record){
      if(!record?.rotatable)return;
      selected=record;
      host.dispatchEvent(new CustomEvent('model-select',{detail:record.id}));
    }
    function down(e){
      if(!e.isPrimary || e.button!==0)return;
      const hit=findHit(e);if(!hit)return;
      select(hit);spin={id:e.pointerId,hit,x:e.clientX,y:e.clientY,rotation:hit.group.rotation.y,moved:false};
      canvas.setPointerCapture(e.pointerId);
    }
    function move(e){
      if(!spin || spin.id!==e.pointerId)return;
      const dx=e.clientX-spin.x;
      if(Math.hypot(dx,e.clientY-spin.y)>5)spin.moved=true;
      if(!spin.moved||!spin.hit.rotatable)return;
      spin.hit.group.rotation.y=spin.rotation+dx*.015;shadow();
    }
    function up(e){
      if(!spin||spin.id!==e.pointerId)return;
      const press=spin;move(e);spin=null;
      if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
      if(!press.moved)onPick?.(press.hit.id);
    }
    function cancel(){spin=null;}
    canvas.onpointerdown=down;
    window.addEventListener('pointermove',move,true);window.addEventListener('pointerup',up,true);
    window.addEventListener('pointercancel',cancel);window.addEventListener('blur',cancel);
    const resize=new ResizeObserver(size);resize.observe(host);
    function lost(e){e.preventDefault();api.destroy();onLoss?.();}
    canvas.addEventListener('webglcontextlost',lost);
    const api={scene,camera,renderer,models,hit:findHit,render:invalidate,shadow,
      addModel(id,group,rotatable=true){
        const item={id,group,rotatable,home:group.rotation.y};models.push(item);
        if(!selected&&rotatable)selected=item;
      },
      clearModels(){models.length=0;selected=null;spin=null;},
      select(id){select(models.find(m=>m.id===id));},
      turn(angle){if(selected){selected.group.rotation.y+=angle;shadow();}},
      reset(){if(selected){selected.group.rotation.y=selected.home;shadow();}},
      project(point){v.copy(point).project(camera);return {x:(v.x+1)/2,y:(1-v.y)/2};},
      animate(callback,afterDraw=null){animation=callback;overlay=afterDraw;invalidate();},
      destroy(){
        if(dead)return;dead=true;resize.disconnect();cancelAnimationFrame(frame);clearTimeout(timer);
        canvas.removeEventListener('webglcontextlost',lost);canvas.remove();
        window.removeEventListener('pointermove',move,true);window.removeEventListener('pointerup',up,true);
        window.removeEventListener('pointercancel',cancel);window.removeEventListener('blur',cancel);
        disposeGroup(scene);sun.shadow.dispose();renderer.dispose();renderer.forceContextLoss();
      }
    };
    size();return api;
  }
  function village(host,onPick,onChange,onLoss){
    const view=create(host,true,onPick,onChange,onLoss);if(!view)return null;
    try{
      const ground=window.makeLandscape();
      ground.traverse(m=>{if(m.isMesh)m.receiveShadow=true;});
      view.scene.add(ground);view.scene.fog=new T.FogExp2(0xc2d8d8,.011);
      const buildings=[[-3.5,-.6,5.5],[3.8,-1.4,4.4],[10.3,-2.3,4.25]];
      const signPoints=[];
      buildings.forEach(([x,z,width],i)=>{
        const group=window.makeBuilding(i+1);
        const box=new T.Box3().setFromObject(group),s=width/(box.max.x-box.min.x);
        group.scale.setScalar(s);group.position.set(x,.03,z);
        group.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});
        view.scene.add(group);view.addModel(i+1,group,false);
        signPoints.push(new T.Vector3(x,box.max.y*s*.74,z+box.max.z*s*.75));
      });
      const performer=window.createTourTraveller(view.render,disposeGroup);
      const traveller=performer.group,pivot=new T.Group(),route=window.makeTourPath();
      traveller.scale.setScalar(.91);pivot.add(traveller);view.scene.add(pivot);view.addModel(0,traveller);
      let mode='dance',moving=false,paused=false,time=0,last=0,inView=true;
      // A soft contact shadow grounds the moving figure between the two wheels.
      const paint=document.createElement('canvas');paint.width=paint.height=64;
      const ctx=paint.getContext('2d'),g=ctx.createRadialGradient(32,32,2,32,32,31);
      g.addColorStop(0,'rgba(61,60,40,.38)');g.addColorStop(1,'rgba(61,60,40,0)');
      ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
      const base=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(paint),transparent:true,depthWrite:false}));
      base.rotation.x=-Math.PI/2;base.position.y=.023;pivot.add(base);
      function animate(now){
        const playing=!paused&&inView&&!document.hidden&&(mode==='dance'||moving);
        if(playing && last)time+=(now-last)/1000;
        last=playing?now:0;
        performer.update(mode,time);
        return playing;
      }
      const visible=new IntersectionObserver(([e])=>{inView=e.isIntersecting;view.render();});visible.observe(host);
      const stopPoints=[0,4,7,11].map(i=>i/(route.points.length-1));
      const riderAt=(from,to,fraction)=>{
        moving=from!==to && fraction<1;
        const t=T.MathUtils.lerp(stopPoints[from],stopPoints[to],fraction);
        route.getPoint(t,pivot.position);pivot.position.y+=.035;
        if(from===0)pivot.position.z-=.95*Math.max(0,1-fraction*5);
        const dir=route.getTangent(t);pivot.rotation.y=mode==='ride'?-Math.atan2(dir.z,dir.x):0;
        view.render();
      };
      view.setRider=riderAt;view.signPoints=signPoints;
      view.personPosition=()=>view.project(pivot.position);
      view.pose=next=>{if(mode!==next){mode=next;traveller.rotation.y=0;time=0;last=0;}
        performer.update(mode,time);base.scale.set(mode==='ride'?2.1:1.0,.62,1);view.render();};
      view.pause=value=>{paused=value;last=0;view.render();};
      const release=view.destroy;view.destroy=()=>{
        visible.disconnect();performer.dispose();release();
      };
      view.animate(animate);riderAt(0,0,0);view.shadow();return view;
    }catch(err){console.error('Village model:',err);view.destroy();return null;}
  }
  function room(host,index,floor,onPick,onLoss){
    const view=create(host,false,onPick,null,onLoss,index===1);if(!view)return null;
    let model=null;
    function setFloor(f){
      const next=window.makeRoomModel(index,f);
      view.clearModels();
      if(model){view.scene.remove(model);disposeGroup(model);}
      model=next;view.scene.add(model);
      model.traverse(m=>{
        if(Number.isInteger(m.userData.item))view.addModel(m.userData.item,m);
      });
      view.shadow();
    }
    try{
      setFloor(floor);
      if(index===1)window.setupCabinStudio(host,view,model,onLoss);
    }catch(err){console.error('Room model:',err);view.destroy();return null;}
    view.setFloor=setFloor;return view;
  }
  window.ModelStage={village,room};
})();
