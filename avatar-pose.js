/* Local proxy skeleton for the supplied eight-view, raised-arm GLB.
   Coordinates are anatomical landmarks in its original Y-up, front-facing (+Z) mesh. */
(() => {
  'use strict';
  const smooth=(lo,hi,x)=>{
    const t=Math.max(0,Math.min(1,(x-lo)/(hi-lo)));
    return t*t*(3-2*t);
  };
  window.prepareAvatarPose=function prepareAvatarPose(group) {
    const T=window.THREE,V=(x,y,z)=>new T.Vector3(x,y,z);
    const hip=V(.025,.84,-.026),neck=V(.052,1.194,.003);
    const limbs=[
      {side:-1,hip:V(-.086,.837,-.026),knee:V(-.195,.469,-.027),ankle:V(-.346,.072,-.055),
       shoulder:V(-.025,1.163,-.019),elbow:V(-.197,1.356,-.039),palm:V(-.383,1.554,-.019)},
      {side:1,hip:V(.129,.836,-.026),knee:V(.206,.467,-.021),ankle:V(.370,.072,-.035),
       shoulder:V(.147,1.17,-.036),elbow:V(.19,1.459,-.106),palm:V(-.07,1.362,-.136)}
    ];
    const bones=[],origins=[];
    function joint(label,rest) {
      const bone=new T.Bone();
      bone.name='Traveller '+label;bone.position.copy(rest);
      group.add(bone);bones.push(bone);origins.push(rest.clone());
      return bones.length-1;
    }
    const pelvis=joint('pelvis',hip),spine=joint('torso',hip),head=joint('head',neck);
    const sash=joint('waist tie',V(.044,.85,.11));
    for(const l of limbs) {
      const tag=l.side<0?'near':'far';
      l.thigh=joint(tag+' thigh',l.hip);l.shin=joint(tag+' shin',l.knee);l.shoe=joint(tag+' shoe',l.ankle);
      l.upper=joint(tag+' sleeve',l.shoulder);l.forearm=joint(tag+' forearm',l.elbow);
    }
    const meshes=[];
    group.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh)meshes.push(o);});
    const near=limbs[0],far=limbs[1];
    const mirror=p=>V(far.shoulder.x-(p.x-near.shoulder.x),far.shoulder.y+p.y-near.shoulder.y,far.shoulder.z+p.z-near.shoulder.z);
    const farElbow=mirror(near.elbow),farPalm=mirror(near.palm);
    const freeSleeve=joint('free far sleeve',far.shoulder),freeForearm=joint('free far forearm',farElbow);
    group.updateWorldMatrix(true,true);
    const skeleton=new T.Skeleton(bones);
    const weights=new Float32Array(bones.length);
    function paintSkin(geometry) {
      const vertices=geometry.getAttribute('position'),n=vertices.count;
      const ids=new Uint16Array(n*4),values=new Float32Array(n*4);
      for(let i=0;i<n;i++) {
        const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i);
        weights.fill(0);
        if(y<.94) {
          const body=smooth(.765,.91,y);
          const scarf=(1-body)*smooth(.372,.423,y)*(1-smooth(.039,.077,Math.abs(x-.055)))*smooth(-.015,.085,z);
          const l=limbs[x<.041?0:1],leg=1-body-scarf;
          const upper=smooth(.37,.556,y),foot=1-smooth(.042,.121,y);
          weights[l.thigh]=leg*upper;
          weights[l.shin]=leg*(1-upper)*(1-foot);
          weights[l.shoe]=leg*(1-upper)*foot;
          weights[sash]=scarf;
          const chest=smooth(.829,.985,y);
          weights[spine]=body*chest;weights[pelvis]=body*(1-chest);
        } else {
          const leftEdge=-.020-.70*(y-1.20);
          const feather=.032*(1-smooth(1.22,1.285,y))+.001;
          const armL=smooth(1.04,1.21,y)*(1-smooth(leftEdge-feather,leftEdge+feather,x));
          const farEdge=.124+.012*Math.cos((y-1.22)*8);
          const armR=smooth(1.105,1.245,y)*smooth(farEdge-.012,farEdge+.032,x);
          const body=Math.max(0,1-armL-armR),face=smooth(1.177,1.255,y);
          weights[head]=body*face;
          weights[spine]=body*(1-face);
          const leftFore=smooth(1.306,1.404,y);
          weights[limbs[0].upper]=armL*(1-leftFore);
          weights[limbs[0].forearm]=armL*leftFore;
          // The far forearm lies behind the head in the captured pose. Keep the
          // facial/hair surface rigid, only moving its visible sleeve.
          const farFore=smooth(1.375,1.465,y)*(1-smooth(.133,.199,x))*smooth(.058,.152,-z);
          weights[limbs[1].upper]=armR*(1-farFore);
          weights[limbs[1].forearm]=armR*farFore;
        }
        const k=i*4;let count=0,total=0;
        for(let j=0;j<weights.length;j++){
          if(weights[j]<=.00001)continue;
          if(count<4){ids[k+count]=j;values[k+count]=weights[j];count++;}
          else{
            let least=0;
            for(let s=1;s<4;s++)if(values[k+s]<values[k+least])least=s;
            if(weights[j]>values[k+least]){ids[k+least]=j;values[k+least]=weights[j];}
          }
        }
        for(let s=0;s<count;s++)total+=values[k+s];
        for(let s=0;s<count;s++)values[k+s]/=total;
      }
      geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));
      geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(values,4));
    }
    const cuts=[],replacementArms=[];
    function frontColors(){
      const image=meshes[0]?.material?.map?.image;
      if(!image)return null;
      const canvas=document.createElement('canvas');canvas.width=512;canvas.height=640;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(image,0,0,512,640);return ctx.getImageData(0,0,512,640).data;
    }
    const pixels=frontColors();
    function obscuredSleeve(x,y){
      if(y<1.18-.55*(x-.14))return false;
      if(x<-.054&&x>-.121&&y>1.315&&y<1.39)return true;
      if(x<.103)return false;
      if(x>.157 || y>1.492)return true;
      if(!pixels)return x>.134;
      const px=T.MathUtils.clamp(Math.floor((x+.683851)*512/1.393789),0,511);
      const py=T.MathUtils.clamp(Math.floor((1.677640-y)*640/1.741615),0,639);
      const i=4*(py*512+px);
      return (pixels[i]+pixels[i+1]+pixels[i+2])/3>105;
    }
    function sleeveContact(geometry) {
      // The fingers held behind the head touch the opposite sleeve in the original
      // photograph. Its reconstructed surface bridges that tiny point of contact.
      // Separate those faces when the captured dance moves the arms apart.
      const verts=geometry.getAttribute('position'),original=geometry.index;
      if(!original)return;
      const code=new Uint8Array(verts.count),remove=new Uint8Array(verts.count);
      const sourceArm=new Uint8Array(verts.count);
      const originalSkin=geometry.getAttribute('skinIndex');
      const trackedSkin=originalSkin.clone();
      for(let i=0;i<code.length;i++){
        const x=verts.getX(i),y=verts.getY(i),edge=-.020-.70*(y-1.20);
        remove[i]=obscuredSleeve(x,y)?1:0;
        sourceArm[i]=y>1.11 && x<edge && (y-near.shoulder.y)-(x-near.shoulder.x)>-.037?1:0;
        for(let c=0;c<4;c++){
          const j=4*i+c,val=originalSkin.array[j];
          if(val===far.upper||val===far.forearm)trackedSkin.array[j]=y>1.205?head:spine;
        }
        if(y<1.279 || y>1.423)continue;
        code[i]=x<edge?1:2;
      }
      const src=original.array,free=new src.constructor(src.length),donor=[];
      let nfree=0;
      for(let i=0;i<src.length;i+=3){
        const a=src[i],b=src[i+1],c=src[i+2];
        if((code[a]|code[b]|code[c])===3)continue;
        if(!remove[a]&&!remove[b]&&!remove[c]){free[nfree++]=a;free[nfree++]=b;free[nfree++]=c;}
        if(sourceArm[a]&&sourceArm[b]&&sourceArm[c])donor.push(a,c,b);
      }
      cuts.push({geometry,original,originalSkin,trackedSkin,tracked:new T.BufferAttribute(free.slice(0,nfree),1)});
      return donor;
    }
    function mirroredSleeve(source,indices){
      // The arm folded behind the photographed head has no independent forearm
      // surface. Reuse its opposite sleeve and hand when both arms leave the head.
      const geom=new T.BufferGeometry(),pos=[],norm=[],tex=[],ids=[],weights=[],tris=[];
      const geo=source.geometry,p=geo.getAttribute('position'),n=geo.getAttribute('normal'),uv=geo.getAttribute('uv');
      const points=new Map();
      for(const old of indices){
        let next=points.get(old);
        if(next===undefined){
          next=points.size;points.set(old,next);
          const y=p.getY(old);
          pos.push(far.shoulder.x+near.shoulder.x-p.getX(old),y+far.shoulder.y-near.shoulder.y,p.getZ(old)+far.shoulder.z-near.shoulder.z);
          norm.push(-n.getX(old),n.getY(old),n.getZ(old));tex.push(uv.getX(old),uv.getY(old));
          const fore=smooth(1.306,1.404,y);
          ids.push(freeSleeve,freeForearm,0,0);weights.push(1-fore,fore,0,0);
        }
        tris.push(next);
      }
      geom.setIndex(tris);
      geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geom.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
      geom.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
      geom.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));
      geom.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
      const sleeve=new T.SkinnedMesh(geom,source.material);sleeve.frustumCulled=false;
      sleeve.castShadow=source.castShadow;sleeve.receiveShadow=source.receiveShadow;
      sleeve.boundingSphere=new T.Sphere(V(0,1.22,0),1.3);
      sleeve.visible=false;source.parent.add(sleeve);sleeve.bind(skeleton,source.matrixWorld);
      replacementArms.push(sleeve);
    }
    for(const mesh of meshes) {
      paintSkin(mesh.geometry);
      const donor=sleeveContact(mesh.geometry);
      if(donor?.length)mirroredSleeve(mesh,donor);
      const skin=new T.SkinnedMesh(mesh.geometry,mesh.material);
      skin.name=mesh.name;skin.userData=mesh.userData;
      skin.position.copy(mesh.position);skin.quaternion.copy(mesh.quaternion);skin.scale.copy(mesh.scale);
      skin.renderOrder=mesh.renderOrder;skin.castShadow=mesh.castShadow;skin.receiveShadow=mesh.receiveShadow;
      skin.frustumCulled=false;
      const parent=mesh.parent;parent.add(skin);parent.remove(mesh);
      skin.bind(skeleton,mesh.matrixWorld);
      // Allow room for outstretched limbs as the dancer turns.
      skin.boundingSphere=new T.Sphere(V(0,.82,.08),1.28);
    }
    function closeSocket(label,bone,center,radii,texturePoint) {
      // Removing the photographed sleeve exposes a small opening in the
      // reconstructed head/shoulder shell. Line it with the source texture.
      const geo=new T.SphereGeometry(1,24,18);
      const pos=geo.getAttribute('position'),uv=geo.getAttribute('uv');
      for(let i=0;i<pos.count;i++){
        const point=V(pos.getX(i),pos.getY(i),pos.getZ(i));
        const [x,y]=texturePoint(point);
        uv.setXY(i,(x+.683851)/1.393789,(1.677640-y)/1.741615);
      }
      const patch=new T.Mesh(geo,meshes[0].material);
      patch.name=label;patch.position.copy(center).sub(origins[bone]);patch.scale.copy(radii);
      patch.visible=false;bones[bone].add(patch);replacementArms.push(patch);
    }
    if(meshes.length){
      closeSocket('Occluded hair',head,V(.044,1.354,-.047),V(.111,.139,.107),p=>{
        const f=smooth(-.03,.80,p.z);
        const x=T.MathUtils.lerp(.034+p.x*.036,.037+p.x*.058,f);
        const y=T.MathUtils.lerp(1.432+p.y*.023,1.351+p.y*.104,f);
        return [x,y];
      });
      closeSocket('Sleeve socket',spine,far.shoulder,V(.060,.066,.057),
        p=>[.098+.022*p.x,1.114+.046*p.y]);
    }
    function setJoint(id,position,q) {
      bones[id].position.copy(position);bones[id].quaternion.copy(q);
    }
    function mapPoint(p,from,to,q){return p.clone().sub(from).applyQuaternion(q).add(to);}
    function orient(id,from,to,start,end,bodyRotation) {
      const restDirection=to.clone().sub(from).normalize();
      restDirection.applyQuaternion(bodyRotation);
      const q=new T.Quaternion().setFromUnitVectors(restDirection,end.clone().sub(start).normalize());
      q.multiply(bodyRotation);
      setJoint(id,start,q);
    }
    const identity=new T.Quaternion();
    function bodyRotation(across,up){
      const x=across.normalize(),z=x.clone().cross(up).normalize();
      const y=z.clone().cross(x).normalize();
      return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
    }
    function trackedDance(time,track){
      const frames=track.frames,fps=track.fps||24;
      const t=((time*fps)%frames.length+frames.length)%frames.length;
      const i=Math.floor(t),a=frames[i],b=frames[Math.min(i+1,frames.length-1)];
      const k=t-i;
      function number(n,c){return a[n][c]+(b[n][c]-a[n][c])*k;}
      function world(n){return V(number(n,3),-number(n,4),-number(n,5));}
      const hipWorld=world(23).lerp(world(24),.5),shoulders=world(11).lerp(world(12),.5);
      const up=shoulders.clone().sub(hipWorld).normalize();
      const hips=bodyRotation(world(23).sub(world(24)),up);
      const chest=bodyRotation(world(11).sub(world(12)),up);
      const ears=world(7).lerp(world(8),.5);
      const face=bodyRotation(world(7).sub(world(8)),ears.sub(shoulders).normalize());
      const gaze=chest.clone().slerp(face,.78);
      // The camera sees 720x1280. Calibrate image travel against the body in its
      // first source frame; use hip-relative world coordinates for depth.
      const first=frames[0],stand=Math.max(first[27][1],first[28][1]);
      const sy=T.MathUtils.clamp(1.236/(stand-first[0][1]),1.65,2.14),sx=sy*720/1280;
      const hipX=(number(23,0)+number(24,0))*.5,hipY=(number(23,1)+number(24,1))*.5;
      const restHipY=(first[23][1]+first[24][1])*.5;
      const center=V((hipX-.5)*sx,hip.y+(restHipY-hipY)*sy,0);
      setJoint(pelvis,center,hips);setJoint(spine,center,chest);
      setJoint(head,mapPoint(neck,hip,center,chest),gaze);
      setJoint(sash,mapPoint(origins[sash],hip,center,hips),hips);
      function direction(from,to){
        const d=world(to).sub(world(from));
        d.x=T.MathUtils.lerp(d.x,(number(to,0)-number(from,0))*sx,.57);
        d.y=T.MathUtils.lerp(d.y,(number(from,1)-number(to,1))*sy,.57);
        return d.normalize();
      }
      let floor=Infinity;
      for(const l of limbs){
        const n=l.side<0?1:0;
        const upperHip=mapPoint(l.hip,hip,center,hips);
        const hipId=23+n,kneeId=25+n,ankleId=27+n;
        const knee=upperHip.clone().addScaledVector(direction(hipId,kneeId),l.hip.distanceTo(l.knee));
        const ankle=knee.clone().addScaledVector(direction(kneeId,ankleId),l.knee.distanceTo(l.ankle));
        orient(l.thigh,l.hip,l.knee,upperHip,knee,hips);
        orient(l.shin,l.knee,l.ankle,knee,ankle,hips);
        const forward=direction(29+n,31+n);
        const footAngle=new T.Quaternion().setFromEuler(new T.Euler(
          T.MathUtils.clamp(-forward.y,-.35,.42),Math.atan2(forward.x,forward.z),0,'YXZ'));
        setJoint(l.shoe,ankle,footAngle);
        const trackedHeight=Math.max(0,(stand-number(ankleId,1))*sy);
        floor=Math.min(floor,ankle.y-l.ankle.y-trackedHeight);
        const shoulder=mapPoint(l.shoulder,hip,center,chest);
        const end=l===far?farElbow:l.elbow,tip=l===far?farPalm:l.palm;
        const elbow=shoulder.clone().addScaledVector(direction(11+n,13+n),l.shoulder.distanceTo(end));
        const hand=elbow.clone().addScaledVector(direction(13+n,15+n),end.distanceTo(tip));
        orient(l===far?freeSleeve:l.upper,l.shoulder,end,shoulder,elbow,chest);
        orient(l===far?freeForearm:l.forearm,end,tip,elbow,hand,chest);
      }
      for(let j=0;j<bones.length;j++){
        if(j!==far.upper && j!==far.forearm)bones[j].position.y-=floor;
      }
    }
    let previous;
    function update(mode,time,track) {
      const tracked=mode==='dance'&&!!track?.frames?.length;
      if(tracked!==previous){
        for(const cut of cuts){
          cut.geometry.setIndex(tracked?cut.tracked:cut.original);
          cut.geometry.setAttribute('skinIndex',tracked?cut.trackedSkin:cut.originalSkin);
        }
        for(const sleeve of replacementArms)sleeve.visible=tracked;
        previous=tracked;
      }
      if(tracked)trackedDance(time,track);
      else for(let j=0;j<bones.length;j++)setJoint(j,origins[j],identity);
    }
    group.scale.setScalar(1.50);
    update('dance',0);
    return {update,dispose:()=>skeleton.dispose()};
  };
})();
