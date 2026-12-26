/* Pointer positions are resolved on the cabin floor, in the visitor's navigation space. */
(() => {
  'use strict';
  window.setupCabinStudio=function setupCabinStudio(host,view,model,onLoss){
    const T=window.THREE,canvas=view.renderer.domElement;
    const visitor=window.makeCabinVisitor(model,{onReady:view.render});
    visitor.group.addEventListener('character-error',onLoss);
    // Furniture shadows are baked until an exhibit is turned. The moving guide
    // has its own soft contact shadow attached to its feet.
    visitor.group.traverse(object=>{if(object.isMesh)object.castShadow=false;});
    view.scene.add(visitor.group);
    const outlines=window.makeCabinOutline(view.renderer,view.scene,view.camera,view.models);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const ray=new T.Raycaster(),ndc=new T.Vector2(),point=new T.Vector3();
    const floor=new T.Plane(new T.Vector3(0,1,0),-.06);
    const anchors=view.models.map(({group})=>{
      const box=new T.Box3().setFromObject(group),anchor=box.getCenter(new T.Vector3());
      anchor.y=box.max.y+.09;return anchor;
    });
    let interest=null,last=0,pending=null,paused=false,dragging=false;
    function hover(id){
      if(id===interest)return;
      interest=id;
      if(id===null)visitor.clearInterest();else visitor.approach(id);
      host.dataset.interest=id===null?'':String(id);view.render();
    }
    function target(e){
      const hit=view.hit(e);
      if(hit){hover(hit.id);canvas.style.cursor='pointer';return;}
      hover(null);canvas.style.cursor='default';
      const rect=canvas.getBoundingClientRect();
      ndc.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height);
      ray.setFromCamera(ndc,view.camera);
      if(ray.ray.intersectPlane(floor,point))visitor.moveTo(point.x,point.z);
    }
    function move(e){
      if(!paused&&!dragging&&e.isPrimary){pending=e;view.render();}
    }
    function press(e){
      if(paused||!e.isPrimary||e.button!==0)return;
      pending=null;target(e);dragging=interest!==null;view.render();
    }
    function release(){dragging=false;}
    function leave(){pending=null;if(!dragging)hover(null);}
    function wake(){last=0;view.render();}
    const events=new AbortController(),options={signal:events.signal};
    canvas.addEventListener('pointermove',move,options);
    canvas.addEventListener('pointerdown',press,options);
    canvas.addEventListener('pointerleave',leave,options);
    window.addEventListener('pointerup',release,options);
    window.addEventListener('pointercancel',release,options);
    document.addEventListener('visibilitychange',wake,options);
    reduced.addEventListener('change',wake,options);
    const resize=new ResizeObserver(()=>{
      host.dispatchEvent(new Event('cabin-layout'));
    });resize.observe(host);
    view.markerPosition=id=>view.project(anchors[id]);
    view.highlight=id=>{pending=null;hover(id);};
    view.pauseRoom=value=>{paused=value;pending=null;dragging=false;wake();};
    view.animate(now=>{
      if(paused||document.hidden){last=0;return false;}
      if(pending){const e=pending;pending=null;target(e);}
      const dt=last?Math.min(.1,(now-last)/1000):0;last=now;
      return visitor.update(dt)||!reduced.matches;
    },now=>outlines.render(now/1000,interest));
    const close=view.destroy;
    view.destroy=()=>{
      events.abort();resize.disconnect();outlines.dispose();
      visitor.group.removeEventListener('character-error',onLoss);
      visitor.group.removeFromParent();visitor.dispose();close();
    };
  };
})();
