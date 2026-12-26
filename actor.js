/* Geometry of the sage bicycle used on the village route. */
(() => {
  'use strict';
  const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
  const add = (a,b) => a.map((x,i)=>x+b[i]);
  const sub = (a,b) => a.map((x,i)=>x-b[i]);
  const mul = (a,s) => a.map(x=>x*s);
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const norm = a => mul(a,1/(Math.hypot(...a)||1));
  const mix = (a,b,k) => add(a,mul(sub(b,a),k));
  const I=[[1,0,0],[0,1,0],[0,0,1]];
  const C={rim:'#d8d8cb',tire:'#484641',green:'#a9b799',steel:'#c7ccbf',leather:'#80614b'};
  function gridMesh(rows,cols,get) {
    const verts = [], indices = [];
    for (let i=0;i<=rows;i++) for(let j=0;j<=cols;j++) verts.push(...get(i/rows,j/cols));
    for (let i=0;i<rows;i++) for (let j=0;j<cols;j++) {
      const a = i*(cols+1)+j,b=a+cols+1;
      indices.push(a,b,a+1,a+1,b,b+1);
    }
    return {v:new Float32Array(verts),i:new Uint16Array(indices)};
  }
  const sphere = gridMesh(16,24,(i,j)=>{
    const p=[sin(i*Math.PI)*cos(j*TAU),cos(i*Math.PI),sin(i*Math.PI)*sin(j*TAU)];
    return [...p,...p];
  });
  const tubeMesh = gridMesh(1,16,(i,j)=>{
    const x=cos(j*TAU), z=sin(j*TAU);
    return [x,2*i-1,z,x,0,z];
  });
  const ring = gridMesh(12,48,(i,j)=>{
    const r=1+.078*cos(i*TAU);
    return [r*cos(j*TAU),r*sin(j*TAU),.078*sin(i*TAU),cos(i*TAU)*cos(j*TAU),cos(i*TAU)*sin(j*TAU),sin(i*TAU)];
  });
  const sources={sphere,tube:tubeMesh,ring};
  function bikeParts(pedal) {
    const items=[];
    const part=(kind,position,size,material,axes=I)=>items.push({kind,position,size,material,axes});
    const oval=(p,s,c,b=I)=>part('sphere',p,s,c,b);
    function link(a,b,r,c,rounded=true) {
      const axis=norm(sub(b,a)),perp=norm(cross(Math.abs(axis[0])<.85?I[0]:I[2],axis));
      const length=Math.hypot(...sub(b,a))/2;
      const kind=rounded?'sphere':'tube';
      part(kind,mix(a,b,.5),[r,length+(rounded===true?r*.4:0),r],c,[cross(axis,perp),axis,perp]);
    }
    function line(a,b,r,c){link(a,b,r,c,false);}
    function bend(points,r,c){for(let i=1;i<points.length;i++)line(points[i-1],points[i],r,c);for(const p of points.slice(1,-1))oval(p,[r,r,r],c);}
    const wheelY=.484,back=-.78,front=.78,R=.445;
    for(const x of [back,front]){
      const h=[x,wheelY,0];
      part('ring',h,[R,R,R*1.15],C.tire);
      part('ring',h,[R*.88,R*.88,R*.41],C.rim);
      for(let i=0;i<12;i++){
        const a=i*Math.PI/12+pedal*1.8, dx=R*.84*cos(a),dy=R*.84*sin(a);
        line([x-dx,wheelY-dy,0],[x+dx,wheelY+dy,0],.0045,C.steel);
      }
      oval(h,[.048,.048,.08],C.steel);
    }
    const crank=[-.121,.46,0],seat=[-.30,1.095,0],steer=[.572,1.058,0];
    for(const side of [-1,1]){
      const hub=[back,wheelY,side*.055];
      line(hub,add(crank,[0,0,side*.045]),.022,C.green);
      line(hub,seat,.024,C.green); line(steer,[front,wheelY,side*.048],.026,C.green);
    }
    bend([crank,[.105,.519,0],[.309,.625,0],[.425,.77,0],steer],.044,C.green);
    line(crank,seat,.036,C.green);
    line(seat,[-.322,1.18,0],.026,C.steel);
    oval([-.31,1.18,.00],[.151,.046,.086],C.leather);
    bend([steer,[.541,1.24,0],[.48,1.31,0]],.024,C.steel);
    for(const side of [-1,1]){
      bend([[.48,1.31,0],[.47,1.31,side*.15],[.40,1.31,side*.208]],.017,C.steel);
      link([.399,1.31,side*.198],[.354,1.31,side*.249],.03,C.leather);
      const a=pedal+(side>0?0:Math.PI);
      const pivot=add(crank,[0,0,.088*side]);
      const ped=[crank[0]+.17*cos(a),crank[1]+.17*sin(a),side*.13];
      line(pivot,ped,.018,C.steel);
      oval(ped,[.074,.019,.059],C.tire);
    }
    // The reference is a step-through city bicycle with full mudguards and a rear carrier.
    for(const x of [back,front]){
      const guard=[];
      for(let j=0;j<=14;j++){
        const angle=(x===back?-.14:.48)+(x===back?3.63:2.84)*j/14;
        guard.push([x+.482*cos(angle),wheelY+.482*sin(angle),0]);
      }
      bend(guard,.022,C.green);
    }
    for(const side of [-1,1]){
      const z=.095*side;
      bend([[back,.484,z],[-1.05,.997,z],[-.50,1.004,z],[-.36,1.04,z]],.011,C.steel);
      line([back,.484,z],[-.56,1.00,z],.010,C.steel);
    }
    for(const x of [-1.05,-.88,-.71,-.54])line([x,1.002,-.095],[x,1.002,.095],.011,C.steel);
    oval([-.458,.479,.068],[.388,.052,.031],C.green);
    oval([crank[0],crank[1],.075],[.113,.113,.042],C.green);
    return items;
  }
  window.makeTourBicycle=function makeTourBicycle(){
    const T=window.THREE, group=new T.Group();
    const material=new T.MeshStandardMaterial({roughness:.86});
    const batches=new Map(), matrix=new T.Matrix4(), color=new T.Color();
    for(const kind of Object.keys(sources)){
      const source=sources[kind], geom=new T.BufferGeometry();
      const buffer=new T.InterleavedBuffer(source.v,6);
      geom.setAttribute('position',new T.InterleavedBufferAttribute(buffer,3,0));
      geom.setAttribute('normal',new T.InterleavedBufferAttribute(buffer,3,3));
      const indices=Array.from(source.i);
      const p=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),normal=new T.Vector3();
      for(let i=0;i<indices.length;i+=3){
        const k=indices[i]*6;
        p.fromArray(source.v,k);a.fromArray(source.v,indices[i+1]*6).sub(p);
        b.fromArray(source.v,indices[i+2]*6).sub(p);normal.fromArray(source.v,k+3);
        if(a.cross(b).dot(normal)<0)[indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]];
      }
      geom.setIndex(indices);
      const size=bikeParts(0).filter(p=>p.kind===kind).length;
      const mesh=new T.InstancedMesh(geom,material,size);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.count=0;mesh.frustumCulled=false;
      group.add(mesh);batches.set(kind,mesh);
    }
    let initialized=false;
    function update(time){
      for(const mesh of batches.values())mesh.count=0;
      for(const p of bikeParts(-time*3.1)){
        const m=batches.get(p.kind), i=m.count++, axes=p.axes;
        matrix.set(
          axes[0][0]*p.size[0],axes[1][0]*p.size[1],axes[2][0]*p.size[2],p.position[0],
          axes[0][1]*p.size[0],axes[1][1]*p.size[1],axes[2][1]*p.size[2],p.position[1],
          axes[0][2]*p.size[0],axes[1][2]*p.size[1],axes[2][2]*p.size[2],p.position[2],0,0,0,1
        );
        m.setMatrixAt(i,matrix);
        if(!initialized)m.setColorAt(i,color.set(p.material));
      }
      for(const m of batches.values()){
        m.instanceMatrix.needsUpdate=true;
        if(!initialized && m.instanceColor)m.instanceColor.needsUpdate=true;
        if(!initialized)m.computeBoundingSphere();
      }
      initialized=true;
    }
    group.name='Tour bicycle';
    group.userData.updatePedals=update;
    update(0);
    return group;
  };
})();
