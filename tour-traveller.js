(() => {
  'use strict';
  window.createTourTraveller=function createTourTraveller(render,disposeGroup){
    const T=window.THREE,group=new T.Group(),abort=new AbortController();
    group.name='草地旅人';
    let disposed=false;
    let rider=null,riderReady=false,riderPhoto=null;
    let rig=null,body=null,track=null,loading=false,retryAfter=0;
    const bike=window.makeTourBicycle();
    const frame=document.createElement('canvas');
    const danceTexture=new T.CanvasTexture(frame);danceTexture.colorSpace=T.SRGBColorSpace;
    danceTexture.generateMipmaps=false;danceTexture.minFilter=T.LinearFilter;
    const recording=window.makeDanceFrames(frame,()=>{
      danceTexture.needsUpdate=true;render();
    });
    const card=new T.Sprite(new T.SpriteMaterial({map:danceTexture,transparent:true,depthWrite:false,toneMapped:false,fog:false}));
    card.center.set(.5,0);group.add(card,bike);bike.visible=false;

    // The front view plays the source frames. Viewed from the side, the rig
    // follows landmarks measured from those same frames at the same timestamp.
    function loadDancer(){
      if(loading||rig||performance.now()<retryAfter)return;
      loading=true;
      (async()=>{
        const response=await fetch('assets/dance/pose.json',{signal:abort.signal});
        if(!response.ok)throw new Error('舞步轨迹未能加载');
        const points=await response.json();
        const mesh=await window.loadRaisedArmModel(abort.signal);
        if(disposed){disposeGroup(mesh);return;}
        try{rig=window.prepareAvatarPose(mesh);}catch(err){disposeGroup(mesh);throw err;}
        body=mesh;track=points;body.visible=false;group.add(body);render();
      })().catch(err=>{
        retryAfter=performance.now()+30000;
        if(!disposed)console.warn('使用原舞蹈影像',err);
      }).finally(()=>{loading=false;});
    }
    function loadRider(){
      if(rider)return;
      riderPhoto=new T.TextureLoader().load('assets/avatar/riding.webp',render);
      riderPhoto.colorSpace=T.SRGBColorSpace;
      rider=window.makeCyclingRider(()=>{
        if(disposed)return;
        riderReady=true;render();
      },()=>{if(!disposed)render();});
      rider.visible=false;group.add(rider);
    }
    function update(mode,time){
      const riding=mode==='ride';
      if(riding)loadRider();
      const turned=Math.cos(group.rotation.y)<.982;
      if(!riding&&turned)loadDancer();
      const skinnedDance=!riding&&turned&&!!rig;
      if(body)body.visible=skinnedDance;
      if(skinnedDance)rig.update('dance',time,track);
      if(rider)rider.visible=riding&&riderReady;
      bike.visible=riding&&riderReady;
      if(bike.visible){
        rider.userData.updatePedals(time);
        bike.userData.updatePedals(time);
      }
      card.visible=riding?!riderReady:!skinnedDance;
      if(!card.visible)return;
      if(riding){
        card.material.map=riderPhoto;
        const photo=riderPhoto.image;
        card.visible=!!photo;
        if(photo)card.scale.set(2.62*photo.width/photo.height,2.62,1);
        card.position.y=0;
      }else{
        card.material.map=danceTexture;
        recording.paint(time);
        card.scale.set(2.57*252/406,2.57,1);card.position.y=-.015;
      }
    }
    function dispose(){
      if(disposed)return;
      disposed=true;abort.abort();recording.dispose();rig?.dispose();rider?.userData.dispose();
      card.material.map=null;danceTexture.dispose();riderPhoto?.dispose();
    }
    return {group,update,dispose};
  };
})();
