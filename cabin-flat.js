/* A baked view of the same studio for devices without a WebGL context.
   A colour-ID image provides the same three project targets as the mesh picker. */
(() => {
  'use strict';
  window.makeFlatCabin=function makeFlatCabin(canvas,openProject,onLayout){
    const dir='assets/cabin/',ctx=canvas.getContext('2d');
    const abort=new AbortController(),events={signal:abort.signal};
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let layout,room,rims,atlas,mask,visitor,interest=null;
    let paused=false,dead=false,frame=0,timer=0,last=0,press=null;
    const tile=document.createElement('canvas');tile.width=160;tile.height=208;
    const blend=tile.getContext('2d');
    function image(file){
      return new Promise((resolve,reject)=>{
        const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error(file));img.src=dir+file;
      });
    }
    function refresh(){
      clearTimeout(timer);
      if(!frame&&!dead&&room)frame=requestAnimationFrame(paint);
    }
    function drawVisitor(x,y,heightScale){
      const state=visitor.state;
      const clamp=value=>Math.max(0,Math.min(1,value));
      // Rows 0..7 are camera views of the walk; the last three are the
      // articulated exhibit gestures, sampled from neutral to their full pose.
      blend.clearRect(0,0,tile.width,tile.height);
      blend.globalCompositeOperation='lighter';
      function sample(row,col,weight){
        if(weight<=.001)return;
        const lo=Math.floor(col),fraction=col-lo;
        function add(i,w){
          if(w<=.001)return;
          blend.globalAlpha=clamp(w);
          blend.drawImage(atlas,i*tile.width,row*tile.height,tile.width,tile.height,0,0,tile.width,tile.height);
        }
        add(lo,weight*(1-fraction));
        if(lo<8)add(lo+1,weight*fraction);
      }
      const reactions=[state.proud,state.cheer,state.peace];
      const total=reactions.reduce((a,b)=>a+b,0);
      const approach=1-clamp(state.stride);
      const reactionMix=clamp(total*5)*approach*approach;
      const heading=(state.yaw/(Math.PI*2)*8%8+8)%8,dir=Math.floor(heading);
      const swing=4+4*Math.max(-1,Math.min(1,state.gait));
      sample(dir,swing,(1-reactionMix)*(1-heading+dir));
      sample((dir+1)%8,swing,(1-reactionMix)*(heading-dir));
      if(total>.001){
        reactions.forEach((v,id)=>sample(8+id,clamp(v)*8,reactionMix*v/total));
      }
      const height=heightScale*2.28,width=height*tile.width/tile.height;
      const lift=(state.walkBob+state.hop)*Math.abs(layout.projection.y[1])*canvas.height;
      ctx.drawImage(tile,x-width*.5,y-height*.88-lift,width,height);
    }
    function paint(now){
      frame=0;if(dead||!layout||!visitor)return;
      const advancing=!paused&&!document.hidden,dt=advancing&&last?Math.min(.1,(now-last)/1000):0;
      last=advancing?now:0;
      const moving=visitor.update(dt),pos=visitor.group.position;
      const p=layout.projection,w=canvas.width,h=canvas.height;
      const x=(p.origin[0]+p.x[0]*pos.x+p.y[0]*pos.y+p.z[0]*pos.z)*w;
      const y=(p.origin[1]+p.x[1]*pos.x+p.y[1]*pos.y+p.z[1]*pos.z)*h;
      ctx.clearRect(0,0,w,h);ctx.drawImage(room,0,0,w,h);
      ctx.save();ctx.globalAlpha=reduced.matches?.85:.74+.20*Math.sin(now*.00245);ctx.drawImage(rims,0,0,w,h);ctx.restore();
      drawVisitor(x,y,h/9.15);
      if(advancing&&(moving||!reduced.matches))timer=setTimeout(refresh,35);
    }
    function hovered(id){
      if(interest===id)return;interest=id;
      if(id===null)visitor?.clearInterest();else visitor?.approach(id);
      refresh();
    }
    function uv(e){
      const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height];
    }
    function itemAt(u,v){
      if(!mask||u<0||u>=1||v<0||v>=1)return null;
      const i=(Math.floor(v*mask.height)*mask.width+Math.floor(u*mask.width))*4;
      for(let id=0;id<3;id++)if(mask.data[i+id]>100)return id;
      return null;
    }
    function follow(e){
      if(!visitor||paused)return null;
      const [u,v]=uv(e),id=itemAt(u,v);hovered(id);
      canvas.style.cursor=id===null?'default':'pointer';
      if(id===null){
        const p=layout.projection,a=u-p.origin[0],b=v-p.origin[1],det=p.x[0]*p.z[1]-p.x[1]*p.z[0];
        visitor.moveTo((a*p.z[1]-b*p.z[0])/det,(b*p.x[0]-a*p.x[1])/det);
        refresh();
      }
      return id;
    }
    canvas.addEventListener('pointermove',follow,events);
    canvas.addEventListener('pointerleave',()=>hovered(null),events);
    canvas.addEventListener('pointercancel',()=>{press=null;},events);
    canvas.addEventListener('pointerdown',e=>{
      if(e.isPrimary&&e.button===0)press={x:e.clientX,y:e.clientY,id:follow(e)};
    },events);
    canvas.addEventListener('pointerup',e=>{
      const old=press;press=null;
      if(old&&old.id!==null&&Math.hypot(e.clientX-old.x,e.clientY-old.y)<6&&itemAt(...uv(e))===old.id)openProject(old.id);
    },events);
    reduced.addEventListener('change',refresh,events);
    document.addEventListener('visibilitychange',()=>{last=0;refresh();},events);
    async function load(){
      const response=await fetch(dir+'studio.json',{signal:abort.signal});
      if(!response.ok)throw new Error('小屋场景加载失败');
      const meta=await response.json();
      const [background,outline,guide,ids]=await Promise.all(['studio.webp','rims.webp','character-motion.webp','pick.png'].map(image));
      if(dead)return;
      const hit=document.createElement('canvas');hit.width=ids.width;hit.height=ids.height;
      const hc=hit.getContext('2d');hc.drawImage(ids,0,0);mask=hc.getImageData(0,0,hit.width,hit.height);
      visitor=window.makeCabinVisitor({userData:{navigation:meta.navigation}},{visual:false});
      layout=meta;room=background;rims=outline;atlas=guide;
      canvas.width=room.width;canvas.height=room.height;
      if(interest!==null)visitor.approach(interest);
      onLayout();refresh();
    }
    load().catch(err=>{if(!dead)console.warn('小屋插画加载失败',err);});
    return {
      markerPosition(id){const p=layout?.anchors[id];return p?{x:p[0],y:p[1]}:null;},
      highlight:hovered,
      pauseRoom(value){paused=value;last=0;refresh();},
      destroy(){dead=true;abort.abort();clearTimeout(timer);cancelAnimationFrame(frame);visitor?.dispose();}
    };
  };
})();
