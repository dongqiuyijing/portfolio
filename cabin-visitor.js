/* Cabin visitor navigation and gestures, shared by the 3D and canvas views. */
(() => {
  'use strict';
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

  function floorPlanner(navigation) {
    const [xmin,xmax,zmin,zmax]=navigation.bounds;
    const clearance=.27,epsilon=.00001;
    const blocks=navigation.blocked.map(([a,b,c,d])=>[a-clearance,b+clearance,c-clearance,d+clearance]);
    const within=p=>p[0]>=xmin && p[0]<=xmax && p[1]>=zmin && p[1]<=zmax;
    const free=p=>within(p)&&!blocks.some(([a,b,c,d])=>
      p[0]>a+epsilon && p[0]<b-epsilon && p[1]>c+epsilon && p[1]<d-epsilon);
    const confine=p=>[clamp(p[0],xmin,xmax),clamp(p[1],zmin,zmax)];
    // Segment versus the open interior of an expanded furniture footprint. Its
    // boundary is traversable and already includes room for the moving feet.
    function visible(p,q) {
      return !blocks.some(r=>{
        let enter=0,exit=1;
        for(let dim=0;dim<2;dim++){
          const v=q[dim]-p[dim],low=r[dim*2]+epsilon,high=r[dim*2+1]-epsilon;
          if(Math.abs(v)<epsilon){
            if(p[dim]<=low || p[dim]>=high)return false;
          }else{
            const u=(low-p[dim])/v,w=(high-p[dim])/v;
            enter=Math.max(enter,Math.min(u,w));exit=Math.min(exit,Math.max(u,w));
            if(enter>=exit)return false;
          }
        }
        return enter<exit;
      });
    }
    const corners=[];
    function corner(x,z){
      const p=[x,z];
      if(free(p)&&!corners.some(q=>distance(p,q)<epsilon))corners.push(p);
    }
    const rectangles=[...blocks,[xmin,xmax,zmin,zmax]];
    for(const [a,b,c,d] of rectangles){
      for(const x of [a,b])for(const z of [c,d])corner(x,z);
      // Where footprints overlap, their exposed edge intersection can be the
      // closest accessible spot to a cursor inside the furniture.
      for(const [left,right,back,front] of rectangles){
        for(const x of [a,b])for(const z of [back,front]){
          if(x>=left && x<=right && z>=c && z<=d)corner(x,z);
        }
      }
    }
    const edges=corners.map(()=>[]);
    for(let i=0;i<corners.length;i++)for(let j=0;j<i;j++){
      if(!visible(corners[i],corners[j]))continue;
      const cost=distance(corners[i],corners[j]);edges[i].push([j,cost]);edges[j].push([i,cost]);
    }
    return function route(start,requested) {
      const target=confine(requested);
      if(free(target)&&visible(start,target))return [target];
      const costs=corners.map(p=>visible(start,p)?distance(start,p):Infinity);
      const previous=corners.map(()=>-1),done=corners.map(()=>false);
      // The shortest polygonal path can bend only at visible obstacle corners.
      for(let k=0;k<corners.length;k++){
        let best=Infinity,i=-1;
        for(let j=0;j<corners.length;j++)if(!done[j]&&costs[j]<best){best=costs[j];i=j;}
        if(i===-1)break;
        done[i]=true;
        for(const [j,length] of edges[i]){
          if(best+length<costs[j]){costs[j]=best+length;previous[j]=i;}
        }
      }
      const goals=[target,...corners,start];
      for(const [a,b,c,d] of blocks){
        for(const x of [a,b])goals.push(confine([x,clamp(target[1],c,d)]));
        for(const z of [c,d])goals.push(confine([clamp(target[0],a,b),z]));
      }
      goals.sort((a,b)=>distance(a,target)-distance(b,target));
      for(const goal of goals){
        if(!free(goal))continue;
        let shortest=visible(start,goal)?distance(start,goal):Infinity,last=-1;
        for(let j=0;j<corners.length;j++){
          const len=costs[j]+distance(corners[j],goal);
          if(len<shortest && visible(corners[j],goal)){shortest=len;last=j;}
        }
        if(!Number.isFinite(shortest))continue;
        const path=[goal];
        while(last!==-1){path.push(corners[last]);last=previous[last];}
        return path.reverse();
      }
      return [];
    };
  }

  const wrapped=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const ease=t=>{const u=clamp(t,0,1);return u*u*(3-2*u);};

  window.makeCabinVisitor=function makeCabinVisitor(roomModel,{visual=true,onReady}={}){
    const nav=roomModel.userData.navigation;
    if(!nav)throw new Error('Cabin navigation geometry is missing');
    const plan=floorPlanner(nav);
    const doll=visual?window.makeCabinCharacter(window.THREE):null;
    const group=doll?doll.group:new window.THREE.Group();
    if(onReady&&doll)group.addEventListener('character-ready',onReady);
    const media=window.matchMedia('(prefers-reduced-motion: reduce)');
    const pos=()=>[group.position.x,group.position.z];
    const maxSpeed=2.10,braking=5.8;
    const state={
      yaw:Math.PI,interest:-1,moving:false,reduced:media.matches,
      stride:0,phase:0,gait:0,walkBob:0,hop:0,
      proud:0,cheer:0,peace:0,smile:0,wink:0,wave:0,headTilt:0
    };
    group.userData.poseState=state;
    let entering=!media.matches,alive=true;
    let goal=null,path=[],distanceLeft=0,speed=0,aim=Math.PI;
    group.position.set(nav.entry[0],.028,nav.entry[1]+(entering?.94:0));
    group.rotation.y=aim;
    // Retarget from the pose currently on screen, including in mid-air or halfway
    // through another greeting. Freeze the outgoing snapshot, not the new action clock.
    const mixKeys=['proud','cheer','peace','smile','wink','hop','wave','headTilt'];
    const startPose={},targetPose={};
    let switchAge=.32,interestAge=0,arrivalAge=-1;
    function setInterest(id){
      if(id===state.interest)return false;
      for(const key of mixKeys)startPose[key]=state[key];
      state.interest=id;switchAge=0;interestAge=0;arrivalAge=-1;return true;
    }
    function travel(x,z){
      if(!Number.isFinite(x)||!Number.isFinite(z))return;
      const requested=[x,z];
      if(goal&&distance(requested,goal)<.035)return;
      goal=requested;
      path=entering?[nav.entry,...plan(nav.entry,requested)]:plan(pos(),requested);
      distanceLeft=0;
      let point=pos();
      for(const next of path){distanceLeft+=distance(point,next);point=next;}
    }
    function clearInterest(){setInterest(-1);}
    function moveTo(x,z){clearInterest();travel(x,z);}
    function approach(id){
      if(!Number.isInteger(id)||!nav.stops[id]||!setInterest(id))return;
      travel(...nav.stops[id]);
    }
    function walk(dt,reduced){
      // Accelerate out of a stop and brake according to distance remaining on
      // the whole collision-free polyline, rather than stopping at every corner.
      const oldSpeed=speed;
      const next=path.find(point=>Math.hypot(point[0]-group.position.x,point[1]-group.position.z)>.006);
      const heading=next?Math.atan2(next[0]-group.position.x,next[1]-group.position.z):aim;
      const turnSpeed=.36+.64*(1+Math.cos(heading-group.rotation.y))*.5;
      const desired=Math.min(maxSpeed*turnSpeed,Math.sqrt(2*braking*distanceLeft));
      speed+=clamp(desired-speed,-braking*dt,7.5*dt);
      let budget=reduced?Infinity:(oldSpeed+speed)*.5*dt,moved=0;
      while(path.length){
        const [x,z]=path[0],dx=x-group.position.x,dz=z-group.position.z,len=Math.hypot(dx,dz);
        if(budget<=0 && len>.00001)break;
        if(len>.00001)aim=Math.atan2(dx,dz);
        const step=Math.min(len,budget);
        if(step>=len || len<=.00001){
          group.position.x=x;group.position.z=z;
          if(path.shift()===nav.entry)entering=false;
          moved+=len;budget-=step;
        }else{
          group.position.x+=dx*step/len;group.position.z+=dz*step/len;
          moved+=step;break;
        }
      }
      distanceLeft=path.length?Math.max(0,distanceLeft-moved):0;
      state.moving=path.length>0;
      if(!state.moving) speed=0;
      const sill=entering?clamp((group.position.z-nav.entry[1]-.14)/.58,0,1):0;
      group.position.y=.028-.25*ease(sill);

      const id=state.interest,front=id===0?.30:id===2?.37:.03;
      if(!state.moving)aim=front;
      else if(id>=0&&distanceLeft<.32)aim+=wrapped(front-aim)*ease(1-distanceLeft/.32);
      group.rotation.y+=wrapped(aim-group.rotation.y)*(reduced?1:1-Math.exp(-10.5*dt));
      state.yaw=group.rotation.y;
      state.stride=reduced?0:state.stride+(speed/maxSpeed-state.stride)*(1-Math.exp(-13*dt));
      if(!state.moving&&state.stride<.003)state.stride=0;
      if(!reduced)state.phase=(state.phase+moved*9.5)%(Math.PI*2);
      // Shorten steps alongside desks and chairs, including during a turn.
      let gap=Infinity;
      for(const [left,right,back,frontEdge] of nav.blocked){
        const dx=Math.max(left-group.position.x,group.position.x-right,0);
        const dz=Math.max(back-group.position.z,group.position.z-frontEdge,0);
        gap=Math.min(gap,Math.hypot(dx,dz));
      }
      state.gait=Math.sin(state.phase)*state.stride*clamp((gap-.235)/.13,.20,1);
      state.walkBob=Math.abs(Math.cos(state.phase))*.024*state.stride;
    }
    function greet(dt,reduced){
      const id=state.interest;
      if(id>=0){
        interestAge+=dt;
        if(!state.moving)arrivalAge=reduced?1.65:Math.min(1.65,Math.max(0,arrivalAge)+dt);
      }
      const arrived=id>=0&&arrivalAge>=0;
      // The carer keeps its original double-arm flourish, 1.65-second envelope
      // and grounded series of small hops; the reference poses hold after arrival.
      const celebrate=arrived?Math.sin(Math.PI*clamp(arrivalAge/1.65,0,1))**.7:0;
      const hello=.22+.40*Math.max(0,1-interestAge/.75);
      const display=arrived?ease(arrivalAge/.49):0;
      const readyPose=reduced?1:.30+.70*display;
      targetPose.proud=id===0?readyPose:0;
      targetPose.cheer=id===1?(reduced?.48:Math.max(hello,celebrate)):0;
      targetPose.peace=id===2?readyPose:0;
      targetPose.smile=id<0?0:id===0?.53:.80+.20*display;
      targetPose.wink=id===2?(reduced?1:.16+.84*display):0;
      targetPose.hop=id===1&&arrived&&!reduced?.082*Math.abs(Math.sin(arrivalAge*7))*celebrate:0;
      targetPose.wave=id===2&&arrived&&!reduced?.40*Math.sin(arrivalAge*13)*(1-ease(arrivalAge/.84)):0;
      targetPose.headTilt=id<0?0:id===0?.25:.72;

      switchAge=reduced?.32:Math.min(.32,switchAge+dt);
      const blend=Math.sin(Math.PI*.5*switchAge/.32);
      for(const key of mixKeys){
        state[key]=switchAge>=.32?targetPose[key]:startPose[key]+(targetPose[key]-startPose[key])*blend;
      }
    }
    function update(dt){
      if(!alive)return false;
      dt=clamp(Number.isFinite(dt)?dt:0,0,.10);
      state.reduced=media.matches;
      walk(dt,state.reduced);greet(dt,state.reduced);
      if(doll)doll.pose(state);
      return state.moving||state.stride>0||Math.abs(wrapped(aim-group.rotation.y))>.008||
        switchAge<.32||(arrivalAge>=0&&arrivalAge<1.65);
    }
    travel(...nav.arrival);update(0);
    return {group,state,moveTo,approach,clearInterest,update,dispose(){
      if(!alive)return;
      alive=false;
      if(onReady&&doll)group.removeEventListener('character-ready',onReady);
      group.removeFromParent();doll?.dispose();
    }};
  };
})();
