/* The neutral three-view sheet defines all section widths, depths and heights.
   Profile coordinates use the original pixel scale of the cropped front/side views. */
(() => {
  'use strict';
  window.makeCabinCharacter=function makeCabinCharacter(T){
    const group=new T.Group();group.name='小屋向导';
    const body=new T.Group();group.add(body);body.visible=false;
    const unit=1.84/(775-5),px=128,pz=123;
    const V=(x,y,z)=>new T.Vector3(x,y,z);
    const P=(x,y,z)=>V((x-px)*unit,(775-y)*unit,(z-pz)*unit);
    const origin=V(0,0,0), clamp=T.MathUtils.clamp;
    const smooth=T.MathUtils.smoothstep, mix=T.MathUtils.lerp;
    const ownedGeometry=new Set(), ownedMaterials=new Set();
    let disposed=false,resolveReady;
    const ready=new Promise(resolve=>{resolveReady=resolve;});
    const texture=new T.TextureLoader().load('assets/cabin/character/surface.webp',()=>{
      if(disposed)return;
      body.visible=true;resolveReady(true);group.dispatchEvent({type:'character-ready'});
    },undefined,()=>{resolveReady(false);if(!disposed)group.dispatchEvent({type:'character-error'});});
    texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    const expressions={value:new T.Vector3()};
    const portrait=new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,toneMapped:false,fog:false});
    ownedMaterials.add(portrait);
    portrait.onBeforeCompile=shader=>{
      shader.uniforms.poseMix=expressions;
      shader.vertexShader=shader.vertexShader.replace('#include <common>',
        '#include <common>\nattribute vec4 altUV;attribute vec4 viewMix;varying vec4 vAlt;varying vec4 vMix;')
        .replace('#include <uv_vertex>','#include <uv_vertex>\nvAlt=altUV;vMix=viewMix;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',
        '#include <common>\nvarying vec4 vAlt;varying vec4 vMix;uniform vec3 poseMix;')
        .replace('#include <map_fragment>', `
          vec3 front=texture2D(map,vMapUv).rgb;
          if(vMix.w>.5){
            vec3 a=poseMix;
            front=front*(1.-a.x-a.y-a.z)
              +a.x*texture2D(map,vMapUv+vec2(.5,0.)).rgb
              +a.y*texture2D(map,vMapUv+vec2(2./3.,0.)).rgb
              +a.z*texture2D(map,vMapUv+vec2(5./6.,0.)).rgb;
          }
          diffuseColor.rgb*=front*vMix.x+texture2D(map,vAlt.xy).rgb*vMix.y+texture2D(map,vAlt.zw).rgb*vMix.z;
        `);
    };
    portrait.customProgramCacheKey=()=>'cabin-character-triplanar-v1';
    function node(parent,label,rest,parentRest=origin){
      const g=new T.Group();g.name=label;g.position.copy(rest).sub(parentRest);parent.add(g);return g;
    }
    function profile(label,parent,base,sections,opt={}){
      const pos=[],uv=[],alt=[],weights=[],idx=[],skinIds=[],skinWeights=[];
      const n=opt.radial||40,steps=3;
      function smoothSection(a,b,c,d,t){
        const t2=t*t,t3=t*t2;
        return (2*t3-3*t2+1)*b+(t3-2*t2+t)*(c-a)/2+(-2*t3+3*t2)*c+(t3-t2)*(d-b)/2;
      }
      const maxRow=(sections.length-1)*steps;
      for(let row=0;row<=maxRow;row++){
        const i=Math.min(sections.length-2,Math.floor(row/steps)),t=row/steps-i;
        const [y,left,right,rear,fore]=sections[i].map((b,j)=>smoothSection(
          sections[Math.max(0,i-1)][j],b,sections[i+1][j],sections[Math.min(sections.length-1,i+2)][j],t));
        const cx=(left+right)/2,cz=(fore+rear)/2,rx=Math.max(.2,(right-left)/2),rz=Math.max(.2,(fore-rear)/2);
        for(let j=0;j<=n;j++){
          const a=j/n*Math.PI*2,s=Math.sin(a),c=Math.cos(a);
          const x=cx+rx*s;
          let z=cz+rz*c;
          // The forehead and cheeks round back toward the temples; narrow the nose
          // projection at the sides rather than giving the entire face a pointed ridge.
          if(opt.face && c>0){
            const nose=Math.exp(-Math.pow((y-171)/10,2));
            z-=8*nose*c*(1-Math.exp(-Math.pow((x-132)/11,2)));
          }
          const p=P(x,y,z).sub(base);pos.push(p.x,p.y,p.z);
          const uFront=cx+rx*s*.983,uSide=cz+rz*c*.983;
          let uf=uFront,us=uSide,ub=253-uFront,v=y;
          if(opt.sample)[uf,us,ub,v]=opt.sample(uf,us,ub,y,s,c);
          const offset=opt.fabric?768:0;
          const useFront=smooth(c,opt.face?.34:.20,opt.face?.77:.78);
          const useBack=smooth(-c,.28,.78);
          const sy=opt.sleeve?556+v:v;
          uv.push((offset+clamp(uf,.5,254))/1536,1-clamp(sy,.5,1022)/1024);
          alt.push((offset+256+clamp(us,.5,240))/1536,1-clamp(sy,.5,1022)/1024,
                   (offset+512+clamp(ub,.5,250))/1536,1-clamp(sy,.5,1022)/1024);
          weights.push(useFront,1-useFront-useBack,useBack,opt.face?1:0);
          if(opt.joint){const amount=smooth(y,opt.joint[0],opt.joint[1]);skinIds.push(0,1,0,0);skinWeights.push(1-amount,amount,0,0);}
          if(j && row){const d=row*(n+1)+j,h=d-n-1;idx.push(h-1,h,d,h-1,d,d-1);}
        }
      }
      for(let j=1;j<n-1;j++){
        idx.push(0,j+1,j);const off=maxRow*(n+1);idx.push(off,off+j,off+j+1);
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geo.setAttribute('altUV',new T.Float32BufferAttribute(alt,4));geo.setAttribute('viewMix',new T.Float32BufferAttribute(weights,4));
      geo.setIndex(idx);geo.computeVertexNormals();ownedGeometry.add(geo);
      if(opt.joint){geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(skinIds,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(skinWeights,4));}
      const mesh=opt.joint?new T.SkinnedMesh(geo,portrait):new T.Mesh(geo,portrait);
      mesh.name=label;mesh.castShadow=true;mesh.frustumCulled=false;parent.add(mesh);return mesh;
    }
    const waist=P(129,395,125),chest=node(body,'上身',waist),neck=P(130,238,134),head=node(chest,'头部',neck,waist);
    profile('面部与发冠',head,neck,[
      [4,119,133,104,124],[8,101,153,88,137],[17,79,175,68,166],[30,63,193,51,195],
      [45,47,208,36,216],[70,32,220,22,232],[92,27,229,13,237],[116,21,230,7,232],
      [138,25,233,14,218],[150,27,230,14,214],[160,31,225,19,210],[171,35,220,23,226],
      [182,49,211,37,218],[193,60,202,48,218],[202,70,191,65,213],[211,86,178,89,209],
      [218,102,160,108,200],[222,119,147,120,179],[224,128,139,137,159]
    ],{face:true,radial:64});
    profile('颈部',chest,waist,[[211,112,150,121,161],[222,112,151,111,158],[238,109,154,110,154],
      [249,106,157,105,156],[259,99,160,101,161]],{sample:(f,s,b,v)=>[f,s,b,clamp(v,224,248)]});
    const braids=[];
    for(const side of [-1,1]){
      const source=[[196,72,87,65,85],[206,69,91,64,86],[218,60,91,55,92],
        [229,49,93,44,95],[241,46,91,43,93],[253,48,83,44,85],[262,56,71,51,76],[267,61,62,60,68]];
      const base=P(side<0?83:179,199,76),b=node(head,side<0?'右辫':'左辫',base,neck);
      const rows=side<0?source:source.map(([y,l,r,zb,zf])=>[y,262-r,262-l,zb,zf]);
      profile('束起的辫尾',b,base,rows,{radial:28});braids.push(b);
    }
    profile('奶白上衣',chest,waist,[[247,112,149,114,143],[252,91,165,104,153],[261,75,186,96,164],
      [276,73,188,94,173],[291,79,180,95,179],[311,81,177,96,183],[331,86,173,98,178],
      [344,88,171,101,178],[351,90,170,102,176],[354,95,167,106,173]],{fabric:true});
    profile('腰腹',chest,waist,[[344,94,165,109,169],[355,96,165,108,172],[368,92,169,104,172],
      [382,86,174,98,174],[395,79,184,91,180]],{sample:(f,s,b,v)=>[clamp(f,89,176),clamp(s,108,173),clamp(b,90,167),clamp(v,354,389)]});
    profile('裤腰',body,origin,[[385,80,178,92,172],[396,67,190,78,187],[410,54,202,70,195],
      [428,49,206,67,193],[452,44,210,66,187],[466,46,209,71,180]],{fabric:true});
    profile('绒带一周',body,origin,[[381,93,162,101,170],[386,77,178,83,180],[394,66,190,71,195],
      [404,59,198,65,200],[414,56,201,63,197],[422,65,190,70,193],[426,72,182,75,187]],
      {sample:(f,s,b,v)=>[clamp(f,65,194),clamp(s,76,200),clamp(b,63,189),v]});
    const tieBase=P(130,408,196),tie=node(body,'腰部绒带',tieBase);
    profile('绒带垂尾',tie,tieBase,[[398,126,137,188,195],[408,109,152,187,205],[427,100,164,191,213],
      [451,101,164,195,215],[478,102,162,193,217],[505,104,159,192,216],
      [537,105,154,189,214],[566,110,150,187,211],[590,117,146,181,204],[608,126,139,176,196],[617,131,133,178,184]],
      {sample:(f,s,b,v)=>[f,clamp(s,189,207),f,v]});
    const skeletons=[],legs=[],arms=[];
    const shinRows=[[412,60,124,75,174],[427,51,128,68,183],[450,44,132,65,184],[486,38,130,63,183],
      [523,34,129,60,181],[554,27,128,52,184],[580,24,129,46,182],[609,27,129,51,185],
      [632,23,128,44,183],[654,8,126,34,180],[678,3,131,32,173],[692,8,129,36,169],
      [704,20,130,47,174],[719,17,126,38,183],[732,20,122,39,178],[747,27,117,46,165],[759,38,113,54,153]];
    const shoeRows=[[729,73,102,91,151],[738,62,111,77,176],[748,52,118,67,198],
      [759,48,122,58,211],[769,48,122,57,210],[775,56,113,64,203]];
    const sleeveHigh=[[256,76,91,105,141],[266,67,94,98,146],[279,60,91,98,148],
      [300,56,88,101,146],[325,50,83,103,146],[347,45,80,106,147],[362,43,77,107,146],[368,45,74,110,144]];
    const sleeveLow=[[344,48,78,108,145],[357,44,77,106,149],[374,41,73,106,151],
      [392,35,69,105,152],[414,29,63,108,153],[434,26,55,112,154],[445,26,51,115,154],[450,25,51,116,154]];
    const skinMat=new T.MeshStandardMaterial({color:0xffd6be,roughness:.8});
    const nailMat=new T.MeshStandardMaterial({color:0xf4ccc0,roughness:.70});
    ownedMaterials.add(skinMat);ownedMaterials.add(nailMat);
    const sphere=new T.SphereGeometry(1,16,10);ownedGeometry.add(sphere);
    function oval(parent,point,scale,mat=skinMat){
      const mesh=new T.Mesh(sphere,mat);mesh.position.copy(point);mesh.scale.set(...scale);mesh.castShadow=true;parent.add(mesh);return mesh;
    }
    const mirrored=(rows,mirror,axis)=>!mirror?rows:rows.map(([y,l,r,b,f])=>[y,2*axis-r,2*axis-l,b,f]);
    for(const side of [-1,1]){
      const right=side===1;
      const hip=P(right?170:86,422,124),knee=P(right?179:77,561,126),ankle=P(right?177:83,745,116);
      const thigh=new T.Bone(),shin=new T.Bone();thigh.name='大腿';shin.name='小腿';
      thigh.position.copy(hip);shin.position.copy(knee);body.add(thigh,shin);
      const leg=profile('阔腿长裤',body,origin,mirrored(shinRows,right,128),{fabric:true,joint:[520,612]});
      body.updateWorldMatrix(true,true);
      const sk=new T.Skeleton([thigh,shin]);leg.bind(sk,new T.Matrix4());skeletons.push(sk);
      const shoe=node(body,'白球鞋',ankle);
      profile('鞋面与鞋底',shoe,ankle,mirrored(shoeRows,right,130),{sample:(f,s,b,v)=>[f,clamp(s,147,212),b,v]});
      legs.push({side,hip,knee,ankle,thigh,shin,shoe});
      const shoulder=P(right?183:76,266,123),elbow=P(right?198:59,354,126),wrist=P(right?221:38,451,135);
      const upper=node(chest,'上臂',shoulder,waist),lower=node(upper,'前臂',elbow,shoulder),hand=node(lower,'手',wrist,elbow);
      const wholeSleeve=sleeveHigh.slice(0,5).concat(sleeveLow);
      const sleeve=profile('针织衣袖',body,origin,mirrored(wholeSleeve,right,129.5),{sleeve:true,joint:[334,376]});
      body.updateWorldMatrix(true,true);
      const sleeveRig=new T.Skeleton([upper,lower]);sleeve.bind(sleeveRig,new T.Matrix4());skeletons.push(sleeveRig);
      oval(hand,V(0,-.030,.001),[.033,.047,.017]);
      const fingers=[];
      for(let f=0;f<4;f++){
        const finger=new T.Group();finger.position.set(side*(-.023+f*.0144),-.057,0);hand.add(finger);
        const len=[.053,.061,.053,.041][f];
        oval(finger,V(0,-len*.28,.002),[.0088,len*.38,.0082]);
        const tip=new T.Group();tip.position.set(0,-len*.52,.001);finger.add(tip);
        oval(tip,V(0,-len*.21,.002),[.0082,len*.32,.0077]);
        oval(tip,V(0,-len*.29,.008),[.0043,.006,.0015],nailMat);
        fingers.push({finger,tip});
      }
      const thumb=oval(hand,V(-side*.031,-.033,.007),[.011,.026,.011]);thumb.rotation.z=-side*.38;
      arms.push({side,shoulder,elbow,wrist,upper,lower,hand,thumb,fingers});
    }
    const shadowMap=document.createElement('canvas');shadowMap.width=shadowMap.height=64;
    const ctx=shadowMap.getContext('2d'),gradient=ctx.createRadialGradient(32,32,0,32,32,31);
    gradient.addColorStop(0,'rgba(66,52,40,.27)');gradient.addColorStop(1,'rgba(66,52,40,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
    const shadowTexture=new T.CanvasTexture(shadowMap);
    const shadowGeo=new T.PlaneGeometry(.65,.39),shadowMat=new T.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false});
    const shadow=new T.Mesh(shadowGeo,shadowMat);shadow.name='脚下软阴影';shadow.rotation.x=-Math.PI/2;shadow.position.y=.009;
    group.add(shadow);ownedGeometry.add(shadowGeo);ownedMaterials.add(shadowMat);
    const qEuler=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'));
    const rotate=(p,q)=>p.clone().applyQuaternion(q);
    function bend(start,goal,upper,lower,pole){
      const dir=goal.clone().sub(start),d=clamp(dir.length(),Math.abs(upper-lower)+.001,upper+lower-.0001);
      dir.normalize();const along=(upper*upper-lower*lower+d*d)/(2*d);
      const normal=pole.clone().addScaledVector(dir,-pole.dot(dir)).normalize();
      return start.clone().addScaledVector(dir,along).addScaledVector(normal,Math.sqrt(Math.max(0,upper*upper-along*along)));
    }
    function orient(a,b){return new T.Quaternion().setFromUnitVectors(a.clone().normalize(),b.clone().normalize());}
    function pose(state={}){
      const stride=state.stride||0,gait=state.gait||0;
      const proud=clamp(state.proud||0,0,1),peace=clamp(state.peace||0,0,1),cheer=clamp(state.cheer||0,0,1);
      const total=Math.max(1,proud+peace+cheer);const p=proud/total,v=peace/total,c=cheer/total;
      const grin=clamp(state.smile??cheer,0,1);
      const wink=clamp(state.wink??peace,0,1);
      expressions.value.set(Math.min(v,wink),p,Math.min(c,grin));
      body.position.y=(state.walkBob||0)+(state.hop||0);
      chest.rotation.set(-.038*stride-.025*p,.045*gait,-.023*gait+.034*v);
      head.rotation.set(.014-.21*p-.032*c,-.035*gait+.10*p,-.015+.085*v+.055*p+.033*(state.headTilt||0));
      tie.rotation.z=.075*gait+.018*v;
      for(let i=0;i<legs.length;i++){
        const l=legs[i],swing=l.side*gait;
        l.thigh.rotation.x=.265*swing;
        const kneeFlex=.235*Math.max(0,-swing);
        l.shin.position.copy(rotate(l.knee.clone().sub(l.hip),l.thigh.quaternion)).add(l.hip);
        l.shin.rotation.x=l.thigh.rotation.x+kneeFlex;
        l.shoe.position.copy(rotate(l.ankle.clone().sub(l.knee),l.shin.quaternion)).add(l.shin.position);
        l.shoe.rotation.x=-.065*swing;
        braids[i].rotation.z=.058*gait+l.side*(.039*c+.026*v);
      }
      for(const l of arms){
        const {side,shoulder,elbow,wrist}=l;
        const U=elbow.clone().sub(shoulder),L=wrist.clone().sub(elbow);
        const walkQ=qEuler(-.025+.25*gait*side,0,0),walkLower=qEuler(-.055+.21*gait*side,0,0);
        const baseE=shoulder.clone().add(rotate(U,walkQ)),baseW=baseE.clone().add(rotate(L,walkLower));
        const hips=P(side<0?58:202,383,199),Vsign=P(37,186,210);
        const victory=side<0?Vsign:hips;
        const cheering=shoulder.clone().add(rotate(U,qEuler(-.055,0,side*1.82))).add(rotate(L,qEuler(-.11,0,side*2.09)));
        const target=baseW.clone().multiplyScalar(1-p-v-c).addScaledVector(hips,p).addScaledVector(victory,v).addScaledVector(cheering,c);
        const lengthU=U.length(),lengthL=L.length(),reach=target.clone().sub(shoulder);
        if(reach.length()>=lengthU+lengthL)target.copy(shoulder).add(reach.setLength(lengthU+lengthL-.00001));
        const e=bend(shoulder,target,lengthU,lengthL,V(side,-.66,-.48));
        // Smoothly move from the original straight sleeve to the solved elbow.
        e.lerp(baseE,1-clamp((p+v+c)*4,0,1));
        const aQ=orient(U,e.clone().sub(shoulder)),bQ=orient(L,target.clone().sub(e));
        l.upper.quaternion.copy(aQ);l.lower.quaternion.copy(aQ).invert().multiply(bQ);
        const handZ=-side*1.20*p+(side<0?2.54:-1.20)*v+side*2.06*c;
        const palmQ=qEuler((-.08+.10*gait*side)*(1-p-v-c)-.18*p-.15*v,side*(-.09-.18*p),handZ+(side<0?.052*(state.wave||0)*v:0));
        l.hand.quaternion.copy(bQ).invert().multiply(palmQ);
        const peaceHand=side<0?v:0;
        for(let f=0;f<4;f++){
          const {finger,tip}=l.fingers[f];
          finger.scale.y=1+(f<2?.22:0)*peaceHand;
          finger.rotation.z=side*((f-1.5)*.034 + (f===0?-.32:f===1?.24:0)*peaceHand);
          const curled=f>=2?peaceHand:0;
          finger.rotation.x=-.10-.91*curled-.22*p;tip.rotation.x=-.15-1.05*curled-.21*p;
        }
        l.thumb.rotation.z=-side*(.38+.21*v);
      }
    }
    pose();
    return {group,pose,ready,dispose(){
      if(disposed)return;disposed=true;resolveReady(false);group.removeFromParent();
      for(const sk of skeletons)sk.dispose();
      for(const geometry of ownedGeometry)geometry.dispose();
      for(const material of ownedMaterials)material.dispose();
      texture.dispose();shadowTexture.dispose();
    }};
  };
})();
