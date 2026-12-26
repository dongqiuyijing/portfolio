/* The source clip contains 240 frames at 24 fps. Each sheet holds one second. */
(() => {
  'use strict';
  window.makeDanceFrames=function makeDanceFrames(canvas,changed){
    const width=252,height=406;
    canvas.width=width;canvas.height=height;
    const context=canvas.getContext('2d');
    const sheets=new Map();
    let desired=0,shown=-1,disposed=false;
    const poster=new Image();
    poster.onload=()=>{
      if(!disposed&&shown<0){context.drawImage(poster,0,0);changed?.();}
    };
    poster.src='assets/avatar/front.webp';
    function load(index){
      if(sheets.has(index))return sheets.get(index);
      const img=new Image();
      img.decoding='async';sheets.set(index,img);
      img.onload=()=>{if(!disposed && Math.floor(desired/24)===index)paint(desired/24);};
      img.src='assets/dance/dance-'+String(index).padStart(2,'0')+'.webp';
      return img;
    }
    function paint(time){
      if(disposed)return;
      desired=Math.floor(Math.max(0,time)*24+.000001)%240;
      const index=Math.floor(desired/24),next=(index+1)%10;
      for(const [key,img] of sheets){
        if(key!==index&&key!==next){img.onload=null;sheets.delete(key);}
      }
      const img=load(index);
      if(!img.complete||!img.naturalWidth)return;
      load(next);
      if(shown===desired)return;
      const frame=desired%24;
      context.clearRect(0,0,width,height);
      context.drawImage(img,(frame%6)*width,Math.floor(frame/6)*height,width,height,0,0,width,height);
      shown=desired;changed?.();
    }
    function dispose(){
      disposed=true;poster.onload=null;for(const img of sheets.values())img.onload=null;sheets.clear();
    }
    return {paint,dispose};
  };
})();
