/* Model-space ground and vegetation for the ride. The tour uses the same spline as the sand path. */
(() => {
  'use strict';

  const stops = [
    [-10, 2.4], [-9, 3.4], [-7.5, 3.6], [-5.6, 3.35], [-3.5, 3.28], [0, 2.2],
    [1.5, 2.65], [3.8, 1.75], [5.8, 1.0], [7.4, 1.36], [8.9, 1.05], [10.3, 1.05]
  ];
  function curve(points) {
    return new THREE.CatmullRomCurve3(points.map(([x,z]) => new THREE.Vector3(x,.03,z)),false,'centripetal');
  }
  window.makeTourPath = () => curve(stops);
  window.makeLandscape = () => {
    const T = THREE, tau = Math.PI*2;
    const group = new T.Group();
    group.name = 'Meadow, sand path and gardens';
    let seed = 31889;
    function random(){seed = (Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
    const between = (a,b) => a+(b-a)*random();
    const pick = arr => arr[Math.floor(random()*arr.length)];
    const clamp = (x,a,b) => Math.max(a,Math.min(b,x));

    // Many small leaves, petals, rocks and trunks share one draw per kind of geometry.
    const shapes = {
      stone:new T.IcosahedronGeometry(1,0),
      crown:new T.IcosahedronGeometry(1,2),
      hill:new T.SphereGeometry(1,32,10,0,tau,0,Math.PI/2),
      oval:new T.SphereGeometry(1,10,7),
      petal:new T.SphereGeometry(1,7,4),
      cone:new T.ConeGeometry(1,1,9),
      pole:new T.CylinderGeometry(1,1,1,7),
      stick:new T.CylinderGeometry(.78,1,1,7),
      beam:new T.BoxGeometry(1,1,1)
    };
    const collections = new Map(), scratch = new T.Object3D(), color = new T.Color();
    function add(type,c,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0) {
      scratch.position.set(x,y,z);scratch.rotation.set(rx,ry,rz);scratch.scale.set(sx,sy,sz);
      scratch.updateMatrix();
      if(!collections.has(type)) collections.set(type,[]);
      collections.get(type).push({matrix:scratch.matrix.clone(),color:c});
    }
    const from=new T.Vector3(),to=new T.Vector3(),along=new T.Vector3(),up=new T.Vector3(0,1,0);
    function segment(type,c,a,b,r,depth=r) {
      from.set(...a);to.set(...b);along.subVectors(to,from);
      scratch.position.copy(from).lerp(to,.5);
      scratch.scale.set(r,along.length(),depth);scratch.quaternion.setFromUnitVectors(up,along.normalize());scratch.updateMatrix();
      if(!collections.has(type))collections.set(type,[]);
      collections.get(type).push({matrix:scratch.matrix.clone(),color:c});
    }
    function indexed(name,positions,colors,indices) {
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
      const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color:0xffffff,roughness:.98,vertexColors:true,side:T.DoubleSide}));
      mesh.name=name;mesh.receiveShadow=true;group.add(mesh);return mesh;
    }
    function pushColor(array,c){color.set(c);array.push(color.r,color.g,color.b);}
    const A=17.1,B=6.95;
    function rim(angle){
      const s=Math.sin(angle),c=Math.cos(angle);
      const perturb=1+.017*Math.sin(angle*5+.8)+.012*Math.cos(angle*7);
      return [A*Math.sign(c)*Math.pow(Math.abs(c),.73)*perturb,B*Math.sign(s)*Math.pow(Math.abs(s),.73)*perturb];
    }
    const allRoad = [
      curve([[-16.8,1.4],[-14.8,1.0],[-12.6,1.22],stops[0]]),
      window.makeTourPath(),
      curve([stops.at(-1),[11.8,.5],[13.2,-.05],[15.2,-.9],[16.7,-1.3]])
    ];
    const route = allRoad.flatMap((c,i)=>c.getSpacedPoints([30,136,32][i]).slice(i?1:0));
    const distanceToPath=(x,z)=>Math.min(...route.map(p=>Math.hypot(p.x-x,p.z-z)));
    const houses=[[-3.5,-.6,2.5,2.15],[3.8,-1.4,2.1,2.1],[10.3,-2.3,1.85,2.0]];
    function baseHeight(x,z){
      // The route and building foundations stay flat. Soft swells only affect unused land.
      if(houses.some(([hx,hz,rx,rz])=> Math.abs(x-hx)<rx&&Math.abs(z-hz)<rz))return -.028;
      const clearance=clamp((distanceToPath(x,z)-.65)/1.8,0,1);
      const pondClear=clamp((Math.hypot((x-8.15)/1.35,z-4.45)-1.48)/1.3,0,1);
      return -.028+clearance*pondClear*(.075+.045*Math.sin(x*.72+z*.6)+.035*Math.cos(x*.91-z*1.35));
    }
    // Hand-shaped island with layered soil around its perimeter.
    {
      const positions=[0,baseHeight(0,0),0],col=[],faces=[];
      const meadow=new T.Color('#bdca94'),sage=new T.Color('#97af86'),sun=new T.Color('#d1cc96');
      pushColor(col,'#b4c594');
      const count=96,radial=16;
      for(let ring=1;ring<=radial;ring++){
        for(let i=0;i<count;i++){
          const r=ring/radial,[px,pz]=rim(i/count*tau),x=px*r,z=pz*r;
          const y=baseHeight(x,z)-Math.pow(r,12)*.055;
          positions.push(x,y,z);
          color.copy(meadow).lerp(sage,.19+.17*Math.sin(x*.43-z*.32)).lerp(sun,.23+.19*Math.cos(z*.7+x*.21));
          col.push(color.r,color.g,color.b);
          const a=1+(ring-1)*count+i,b=1+(ring-1)*count+(i+1)%count;
          if(ring===1)faces.push(0,b,a);
          else faces.push(a-count,b,a,b-count,b,a-count);
        }
      }
      for(const [factor,y,c] of [[1.001,-.14,'#a4b37f'],[1,-.25,'#c4b27f'],[.991,-.56,'#c7a67d'],[.971,-.79,'#aa916f']]){
        const first=positions.length/3;
        for(let i=0;i<count;i++){
          const [x,z]=rim(i/count*tau);positions.push(x*factor,y+.04*Math.sin(i/count*tau*5),z*factor);
          pushColor(col,c);const a=first+i,b=first+(i+1)%count;
          faces.push(a-count,b,a,b-count,b,a-count);
        }
      }
      indexed('Grassy island and clay banks',positions,col,faces);
    }
    // A gently irregular soft-gravel ribbon, wide enough to cycle along.
    {
      const positions=[],col=[],faces=[],bands=[-1,-.94,-.65,0,.66,.95,1];
      route.forEach((pt,i)=>{
        const a=route[Math.max(i-1,0)],b=route[Math.min(i+1,route.length-1)];
        const t=Math.atan2(b.z-a.z,b.x-a.x),nx=-Math.sin(t),nz=Math.cos(t);
        const half=.65+.045*Math.sin(i*.115)+.02*Math.cos(i*.36);
        bands.forEach((v,j)=>{
          positions.push(pt.x+nx*v*half,.013-.017*Math.abs(v)**5,pt.z+nz*v*half);
          pushColor(col,['#cec29b','#e7d9b5','#f0e3c5','#f0e1bf','#f0e2c3','#e6d7b3','#cdbf99'][j]);
          if(i&&j){const k=i*bands.length+j;faces.push(k-bands.length-1,k,k-1,k-bands.length-1,k-bands.length,k);}
        });
      });
      indexed('Cycling path',positions,col,faces);
      for(let i=0;i<250;i++){
        const pt=pick(route),dx=between(-.2,.2),dz=between(-.53,.53),r=between(.011,.045);
        add('stone',pick(['#cfbb95','#dccba8','#f8ecd2']),pt.x+dx,.015,pt.z+dz,r,between(.002,.006),r*.6,0,between(0,tau));
      }
    }
    function broadTree(x,z,h,shade) {
      const y=baseHeight(x,z),lean=between(-.15,.14),phi=between(0,tau);
      const colors=shade===1?['#b5c38d','#aab888','#bec999']:shade===2?['#899e85','#9db091','#a5b796']:['#99b595','#adc29a','#b7cba2'];
      segment('stick','#957654',[x,y,z],[x+lean,y+h*.64,z+.035],.048*h);
      for(const [j,rad] of [[0,.16],[1,.19],[2,.13]]){
        const ang=phi+j*2.22,dx=h*rad*Math.cos(ang),dz=h*rad*Math.sin(ang);
        segment('stick','#977b59',[x+lean*.5,y+h*.33,z],[x+dx,y+h*.67,z+dz],h*.026);
        add('crown',colors[j],x+dx+lean*.55,y+h*(.68+j*.055),z+dz,h*(.208+.014*j),h*(.28+.018*j),h*(.20+.013*j),.08*j,ang,.13*Math.cos(ang));
      }
      add('crown',colors[1],x+lean,y+h*.83,z,h*.225,h*.29,h*.215,0,phi,.10);
    }
    function fir(x,z,h) {
      const y=baseHeight(x,z);
      add('stick','#977d5b',x,y+h*.20,z,.09*h,h*.4,.09*h);
      const tint=pick([['#77977f','#88a68a','#a5b393'],['#859979','#92a383','#a6b38b']]);
      for(let i=0;i<3;i++){
        const r=(.27-.052*i)*h;add('cone',tint[i],x,y+h*(.42+i*.195),z,r,h*(.56-.075*i),r,.022*i,i*.45,.022*i);
      }
    }
    [
      [-15,-2,2.72,0],[-12.4,-3.1,2.9,1],[-10.8,-4.6,1.9,2],[-8.3,-3.15,2.68,1],
      [-6.35,-2.5,2.77,0],[-4.8,-4.5,1.9,2],[-2.1,-4.95,2.6,1],[.2,-3.7,2.1,0],
      [1.4,-4.5,2.7,2],[6.7,-4.4,2.6,0],[8,-5.0,1.78,2],[12.8,-3.5,2.25,1],
      [14.8,-2.5,2.85,0],[15.1,.5,1.6,2],[-15.2,3.0,1.85,2]
    ].forEach(a=>broadTree(...a));
    [[-14.5,-4.2,2.47],[-12.7,-5.0,1.76],[-7.2,-4.55,2.0],[-.9,-4.5,2.65],[6.0,-4.2,2.3],[13.6,-4.5,2.7]].forEach(a=>fir(...a));
    function fence(x,z,count,spacing,angle){
      const dx=Math.cos(angle),dz=Math.sin(angle);
      for(let i=0;i<count;i++){
        const px=x+i*dx*spacing,pz=z+i*dz*spacing,y=baseHeight(px,pz);
        add('beam','#bd9c73',px,y+.26,pz,.12,.52,.13,0,-angle);
        add('cone','#c4a17b',px,y+.545,pz,.087,.062,.087,0,Math.PI*.25-angle);
        if(i+1<count)for(const level of [.18,.38]) {
          const nx=px+spacing*dx,nz=pz+spacing*dz;segment('beam','#d5b88d',[px,y+level,pz],[nx,baseHeight(nx,nz)+level,nz],.067,.1);
        }
      }
    }
    fence(-13.8,-1.08,6,.74,-.12);
    fence(-6.5,1.45,4,.71,-.25);
    fence(-1.5,.56,4,.68,.10);
    fence(5.2,-2.58,3,.73,-.31);
    fence(12.65,-.98,4,.59,-.24);

    // Dimensional pressed-clay flowers. Small tilted heads face both the sky and visitor.
    const greens=['#829768','#90a276','#a2ac78'];
    function blossom(x,z,h,kind){
      const y=baseHeight(x,z),dx=between(-.13,.13)*h,lean=between(.45,.96),cy=y+h;
      const n=kind===2?5:kind===1?5:7,angle=between(0,tau);
      const r=h*(kind===0?.44:.38);
      segment('stick','#829165',[x,y,z],[x+dx,cy,z],.014);
      add('petal',pick(greens),x-.045,y+h*.4,z,.026*h/.25,.11*h/.25,.017,-.22,angle,.68);
      add('petal',pick(greens),x+.043,y+h*.55,z,.023*h/.25,.074*h/.25,.016,.1,angle,-.73);
      const petalColor=kind===0?pick(['#f8eed0','#ffefd4','#f8f1dd']):kind===1?pick(['#dea58b','#e7b49b','#e5a990']):pick(['#b59eb7','#c3abc0','#bcabb9']);
      for(let i=0;i<n;i++){
        const a=angle+tau*i/n,c=Math.cos(a),s=Math.sin(a);
        const ex=x+dx+r*c*.55,ey=cy-r*s*Math.sin(lean)*.55,ez=z+r*s*Math.cos(lean)*.55;
        add('petal',petalColor,ex,ey,ez,r*.56,r*.20,r*.31,lean,-a,0);
      }
      add('petal','#d7ac58',x+dx,cy+.013,z+.015,r*.31,r*.23,r*.31,lean);
    }
    for(const [cx,cz,total,spread] of [
      [-13.6,2.65,15,1.0],[-11.3,.6,17,1.15],[-9.3,4.67,22,1.4],[-6.78,5.0,27,1.55],
      [-6.4,.1,13,.7],[-3.5,4.45,19,1.18],[-.55,3.82,21,.9],[.3,.3,12,.8],[2.60,4.8,18,1.22],
      [4.9,3.45,18,1.08],[6.43,2.65,10,.7],[10.9,4.25,21,.95],[12.7,2.9,14,.86],[14.5,1.3,12,.7]
    ]){
      for(let i=0;i<total;i++){
        const a=between(0,tau),r=Math.sqrt(random())*spread,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r*.60;
        if(distanceToPath(x,z)<.78||houses.some(([hx,hz,rx,rz])=>Math.abs(x-hx)<rx&&Math.abs(z-hz)<rz))continue;
        blossom(x,z,between(.14,.35),pick([0,0,0,1,1,2]));
      }
    }
    // Small clumps help give an impression of grass without a carpet of geometry.
    for(let i=0;i<170;i++){
      const x=between(-15.5,15.4),z=between(-4.65,5.1);
      if(distanceToPath(x,z)<.85||Math.hypot((x-8.15)/1.8,(z-4.45)/1.0)<1.22)continue;
      const y=baseHeight(x,z),c=pick(greens);
      for(let j=0;j<3;j++)add('cone',c,x+j*.034,y+.062,z+random()*.052,.038,between(.10,.20),.036,between(-.33,.33),random(),(j-1)*-.36);
    }
    const stones=['#abab9b','#a6a599','#bdbaaa','#b4b9a5'];
    for(const [cx,cz,r] of [[-13.8,-.4,.34],[-7.5,2.0,.22],[-6.4,-.55,.4],[-.3,-.7,.29],[6.5,-1.7,.36],[12.7,1.2,.26],[-8.8,5.4,.33],[3.6,4.6,.18]]) {
      for(let i=0;i<3;i++){
        const x=cx+i*r*.8,z=cz+between(-.4,.4)*r,size=r/(i*.54+1);
        add('stone',pick(stones),x,baseHeight(x,z)+size*.28,z,size,size*.8,size*.86,random()*.3,random()*tau);
      }
    }

    // An irregular pool rim, reeds and low stepping stones, all modeled in the same space.
    {
      const cx=8.15,cz=4.45,k=60;
      const pos=[cx,.034,cz],col=[],idx=[];
      pushColor(col,'#a0bdaf');
      for(const [scale,y,tint] of [[.52,.034,'#a9c7b9'],[.98,.034,'#b4cbbc'],[1.02,.055,'#d0cfaa'],[1.07,.042,'#bdc199'],[1.13,-.03,'#b2bf8e']]){
        const start=pos.length/3;
        for(let i=0;i<k;i++){
          const a=tau*i/k,r=(1+.07*Math.sin(a*3)+.06*Math.cos(a*5))*scale;
          pos.push(cx+Math.cos(a)*1.78*r,y,cz+Math.sin(a)*.87*r);pushColor(col,tint);
          const n=start+i,m=start+(i+1)%k;
          if(start===1)idx.push(0,m,n);else idx.push(n-k,m,n,m-k,m,n-k);
        }
      }
      indexed('Water garden',pos,col,idx);
      for(const [dx,dz,r] of [[-.82,.65,.18],[-1.11,.5,.24],[-1.43,.39,.16],[1.22,-.51,.19],[1.45,-.37,.21]]){
        add('stone',pick(stones),cx+dx,.055,cz+dz,r,r*.65,r*.78,0,random()*tau);
      }
      for(let i=0;i<19;i++){
        const x=cx+between(-.4,.4)+(i<10?-1.34:1.35),z=cz+between(-.2,.2)+(i<10?.48:-.48),h=between(.24,.48);
        const t=between(-.28,.28);
        segment('stick','#899368',[x,.02,z],[x+t*h,h,z+.018],.014);
        add('petal','#a58965',x+t*h,h-.014,z+.018,.024,.063,.024,0,0,-t);
      }
      for(let i=0;i<6;i++){
        const x=cx+between(-1,1),z=cz+between(-.47,.43);
        add('petal','#d1ddc8',x,.039,z,between(.10,.22),.003,.022,0,between(-.3,.3));
      }
    }
    // Distant low silhouettes frame the route, with open sky above the houses.
    for(const [x,z,w,h,d,c] of [
      [-22,-16,8.2,2.4,3.2,'#aabfb0'],[-11,-18,9.1,2.1,3.7,'#afc3b4'],[-2,-20,10,2.9,4,'#b6c9b8'],
      [9,-18,10,2.8,3.7,'#b7c6b5'],[21,-16.5,9.3,2.4,3.5,'#abbfae'],
      [-17,-9.5,7.2,1.9,2.5,'#a8b998'],[-6.8,-11.3,7.5,1.4,2.55,'#acbd9a'],[2,-11.3,6.4,1.33,2.8,'#b8c4a5'],[14,-11.45,7,1.72,2.9,'#a7b99d']
    ]){
      const crest=(z < -14 ? 4.4 : 3.25) + z*.416 + .30*Math.sin(x*.32);
      add('hill',c,x,crest-h,z,w,h,d,0,between(-.12,.12));
    }
    for(const [x,y,z,s] of [[-11.2,2.03,-9.5,.72],[.5,-.6,-16,.85],[11.7,-.05,-14,.67]]){
      for(const [dx,dy,rx,ry] of [[-.89,-.10,.70,.32],[-.37,.03,.70,.47],[.14,.30,.64,.58],[.80,.055,.63,.35],[1.13,-.11,.40,.22]]){
        add('oval','#f6efdb',x+dx*s,y+dy*s,z,rx*s,ry*s,.42*s);
      }
    }

    const clay=new T.MeshStandardMaterial({color:0xffffff,roughness:.94});
    for(const [type,items] of collections){
      const mesh=new T.InstancedMesh(shapes[type],clay,items.length);
      mesh.name='Landscape '+type;
      items.forEach((item,i)=>{mesh.setMatrixAt(i,item.matrix);mesh.setColorAt(i,color.set(item.color));});
      mesh.castShadow=type!=='petal';mesh.receiveShadow=true;
      mesh.computeBoundingSphere();group.add(mesh);
    }
    return group;
  };
})();
