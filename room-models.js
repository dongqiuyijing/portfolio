(() => {
  'use strict';
  // World units are shared between all stops. The front of the dollhouses faces +Z.
  window.makeRoomModel = function makeRoomModel(index, floor = 0) {
    const T = window.THREE;
    const root = new T.Group();
    const colors = {
      ivory: 0xeee5d0, oak: 0xb48a64, honey: 0xc7a475, dark: 0x47584c,
      sage: 0x98ac94, rose: 0xc28b73, brass: 0xbc9a5e, green: 0x729078
    };
    const mats = new Map();
    const sphereGeometry = new T.SphereGeometry(1, 24, 16);
    const vector = (coords) => new T.Vector3(...coords);
    const boxGeometry = new T.BoxGeometry(1, 1, 1);
    const yAxis = new T.Vector3(0, 1, 0);

    function material(color) {
      if (!mats.has(color)) mats.set(color, new T.MeshStandardMaterial({color, roughness: .83}));
      return mats.get(color);
    }
    function group(parent, name, x, y, z) {
      const node = new T.Group();
      node.name = name; node.position.set(x, y, z); parent.add(node);
      return node;
    }
    function mesh(parent, geometry, mat, x, y, z) {
      const node = new T.Mesh(geometry, typeof mat==='number' ? material(mat) : mat);
      node.position.set(x, y, z);
      node.castShadow = node.receiveShadow = true; parent.add(node);
      return node;
    }
    function box(parent,x,y,z,w,h,d,color) {
      const node=mesh(parent,boxGeometry,color,x,y,z);
      node.scale.set(w,h,d);return node;
    }
    function softBox(parent,x,y,z,w,h,d,color,radius=.035) {
      const bevel=Math.min(radius*.6,d*.35,h*.18,w*.18);
      const halfW=w/2-bevel, halfH=h/2-bevel;
      const r=Math.min(radius,halfW,halfH);
      const s=new T.Shape();
      s.moveTo(-halfW+r,-halfH);s.lineTo(halfW-r,-halfH);
      s.quadraticCurveTo(halfW,-halfH,halfW,-halfH+r);s.lineTo(halfW,halfH-r);
      s.quadraticCurveTo(halfW,halfH,halfW-r,halfH);s.lineTo(-halfW+r,halfH);
      s.quadraticCurveTo(-halfW,halfH,-halfW,halfH-r);s.lineTo(-halfW,-halfH+r);
      s.quadraticCurveTo(-halfW,-halfH,-halfW+r,-halfH);
      const geo=new T.ExtrudeGeometry(s,{depth:d-2*bevel,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:4});
      geo.center();return mesh(parent,geo,color,x,y,z);
    }
    function oval(parent,x,y,z,rx,ry,rz,color) {
      const node=mesh(parent,sphereGeometry,color,x,y,z);node.scale.set(rx,ry,rz);return node;
    }
    function cylinder(parent,x,y,z,top,bottom,h,color,sides=32) {
      return mesh(parent,new T.CylinderGeometry(top,bottom,h,sides),color,x,y,z);
    }
    function link(parent,a,b,r,color,taper=r) {
      const start=vector(a), end=vector(b), delta=end.clone().sub(start);
      const mid=start.clone().lerp(end,.5);
      const rod=cylinder(parent,mid.x,mid.y,mid.z,taper,r,delta.length(),color,16);
      rod.quaternion.setFromUnitVectors(yAxis,delta.normalize());return rod;
    }
    function pipe(parent,points,r,color) {
      const path=new T.CatmullRomCurve3(points.map(vector));
      return mesh(parent,new T.TubeGeometry(path,Math.max(10,points.length*3),r,8,false),color,0,0,0);
    }
    function canvasTexture(w,h,draw) {
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
      draw(canvas.getContext('2d'),w,h);
      const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
      return texture;
    }
    function face(parent,x,y,z,w,h,texture,cutout=false) {
      const mat=new T.MeshStandardMaterial({map:texture,roughness:.9,transparent:cutout,depthWrite:!cutout,side:T.DoubleSide});
      const obj=mesh(parent,new T.PlaneGeometry(w,h),mat,x,y,z);
      obj.castShadow=false;return obj;
    }
    const shadeMap=canvasTexture(64,64,(ctx)=>{
      const g=ctx.createRadialGradient(32,32,0,32,32,32);
      g.addColorStop(0,'rgba(83,64,50,.32)');g.addColorStop(.48,'rgba(83,64,50,.16)');g.addColorStop(1,'rgba(83,64,50,0)');
      ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
    });
    const shadeMat=new T.MeshBasicMaterial({map:shadeMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
    function contact(parent,x,y,z,w,d) {
      const node=mesh(parent,new T.PlaneGeometry(w,d),shadeMat,x,y+.007,z);
      node.rotation.x=-Math.PI/2;node.castShadow=node.receiveShadow=false;return node;
    }
    function plant(parent,x,z,scale) {
      const g=group(parent,'盆栽',x,.025,z);g.scale.setScalar(scale);
      cylinder(g,0,.26,0,.30,.22,.52,0xc8967d);
      cylinder(g,0,.51,0,.32,.31,.095,0xd0a188);
      cylinder(g,0,.56,0,.275,.275,.015,0x8d7256);
      for(let i=0;i<9;i++) {
        const angle=i*2.399, h=.91+(i%4)*.16;
        const x1=Math.cos(angle)*(.23+(i%3)*.08),z1=Math.sin(angle)*(.23+(i%3)*.08);
        const a=[0,.54,0],b=[x1,h,z1],tip=[x1*1.65,h+.20,z1*1.6];
        link(g,a,b,.021,0x6f865e);
        const leaf=oval(g,x1,h,z1,.13,.28,.077,[0x849a75,0x668b78,0x98a67f][i%3]);
        leaf.quaternion.setFromUnitVectors(yAxis,vector(tip).sub(vector(a)).normalize());
      }
    }
    function table(parent,x,z,w,d,h,color=colors.oak) {
      const g=group(parent,'木桌',x,0,z);
      for(const xx of [-1,1])for(const zz of [-1,1]){
        const cx=xx*(w/2-.13), cz=zz*(d/2-.13);
        link(g,[cx*1.06,.03,cz*1.12],[cx,h-.08,cz],.055,0xa78666,.079);
      }
      softBox(g,0,h-.075,0,w,.15,d,color,.05);
      return g;
    }
    function rug(parent,x,z,w,d,color) {
      box(parent,x,.031,z,w,.045,d,color);
      const trim=0xe2d3b1;
      for(const k of [-1,1]) {
        box(parent,x,.056,z+k*(d/2-.085),w-.13,.006,.024,trim);
        box(parent,x+k*(w/2-.07),.056,z,.024,.006,d-.15,trim);
      }
    }
    function scenicWindow(x,y,w,h) {
      const g=group(root,'窗户',x,y,-1.958);
      const landscape=canvasTexture(256,180,(ctx,cw,ch)=>{
        const grad=ctx.createLinearGradient(0,0,0,ch);grad.addColorStop(0,'#a9c9cf');grad.addColorStop(1,'#ece2c8');
        ctx.fillStyle=grad;ctx.fillRect(0,0,cw,ch);
        ctx.fillStyle='#f5e6b9';ctx.beginPath();ctx.arc(194,45,18,0,Math.PI*2);ctx.fill();
        for(let i=0;i<5;i++){
          ctx.fillStyle=['#b9c7a5','#a7baa3','#9eb49e','#acb998','#91a88f'][i];
          ctx.beginPath();ctx.ellipse(i*60,ch+9,90,42+(i%3)*13,0,0,Math.PI*2);ctx.fill();
        }
      });
      softBox(g,0,0,.025,w+.24,h+.24,.11,0xac9070);
      face(g,0,0,.09,w,h,landscape);
      for(const p of [-1,0,1]) {
        box(g,p*w/2,0,.13,.045,h+.06,.05,colors.ivory);
        box(g,0,p*h/2,.13,w+.06,.05,.05,colors.ivory);
      }
      softBox(g,0,-h/2-.09,.17,w+.35,.115,.35,0xd3bb93);
    }
    function shell() {
      softBox(root,0,-.125,0,10.6,.25,4.8,0xbbab90,.075);
      box(root,0,-.01,0,10.2,.045,4.42,0xb59b79);
      const woodTones=[0xd5bb98,0xd6c3a8,0xd1b898,0xdac5a5];
      for(let row=0;row<8;row++){
        const widths=row%2?[1.9,4.0,4.27]:[3.48,3.57,3.12];let x=-5.085;
        for(let i=0;i<3;i++){
          const w=widths[i];box(root,x+w/2,.004,-1.91+row*.543,w-.012,.04,.535,woodTones[(row+i)%4]);x+=w;
        }
      }
      const wall=index===2?0xccb59d:[0xcbd5c2,0xc3d1d0,0xd9c3b2][floor];
      softBox(root,0,2.015,-2.12,10.17,4.04,.20,wall,.025);
      box(root,-5.00,2.02,0,.17,4.03,4.31,wall);
      box(root,0,.115,-1.986,10.02,.18,.07,0xc9b79b);
      box(root,-4.9,.115,0,.07,.18,4.21,0xc9b79b);
      if(index===2){
        // Use one instanced mesh for the running-bond courses on both walls.
        const placements=[];
        for(let row=0;row<12;row++){
          const addCourse=(length,leftWall)=>{
            for(let offset=(row%2?-.38:0);offset<length;offset+=.76){
              const a=Math.max(0,offset),b=Math.min(length,offset+.76);
              if(b-a<.04)continue;
              const u=(a+b)*.5, y=.175+row*.335;
              placements.push([leftWall?-4.897:-5.04+u,y,leftWall?-2.06+u:-1.999,leftWall?.032:b-a-.023,.313,leftWall?b-a-.023:.032]);
            }
          };
          addCourse(10.08,false);addCourse(4.19,true);
        }
        const bricks=new T.InstancedMesh(boxGeometry,material(0xffffff),placements.length);
        const m=new T.Matrix4();const col=new T.Color();
        const tones=[0xbe9781,0xc6a28a,0xc19b83,0xc69e84,0xb99380];
        placements.forEach(([x,y,z,w,h,d],i)=>{
          m.makeScale(w,h,d);m.setPosition(x,y,z);bricks.setMatrixAt(i,m);
          bricks.setColorAt(i,col.setHex(tones[(i*7+Math.floor(i/3))%tones.length]));
        });
        bricks.receiveShadow=true;bricks.name='砖墙';root.add(bricks);
        box(root,0,4.01,-2.03,10.22,.11,.30,0xd8c2a2);box(root,-4.98,4.01,0,.24,.11,4.32,0xd8c2a2);
      }
    }
    function arm(parent) {
      const g=group(parent,'机械臂',-3.72,1.18,-2.36);g.userData.item=0;
      cylinder(g,0,.06,0,.38,.40,.12,colors.dark);
      cylinder(g,0,.16,0,.36,.38,.13,colors.sage);
      cylinder(g,0,.25,0,.245,.29,.075,colors.brass);
      const shoulder=[0,.48,0], elbow=[.30,1.43,-.04], wrist=[1.08,1.08,.05];
      link(g,[0,.27,0],shoulder,.165,colors.rose);
      function joint(p,r) {
        const [x,y,z]=p;
        for(const [dz,radius,h,color] of [[0,r,.29,colors.rose],[.16,r*.65,.04,colors.honey],[.19,r*.29,.032,colors.ivory]]){
          const axle=cylinder(g,x,y,z+dz,radius,radius,h,color);axle.rotation.x=Math.PI/2;
        }
      }
      link(g,shoulder,elbow,.135,colors.sage,.14);
      link(g,[.08,.57,.13],[.31,1.27,.08],.042,colors.ivory);
      link(g,elbow,wrist,.126,colors.brass,.10);
      link(g,[.38,1.38,.07],[.96,1.12,.13],.032,colors.ivory);
      joint(shoulder,.21);joint(elbow,.21);joint(wrist,.14);
      link(g,wrist,[1.08,.85,.07],.085,colors.dark);
      softBox(g,1.08,.85,.08,.26,.075,.15,colors.ivory,.02);
      for(const s of [-1,1]){
        const a=[1.08+s*.095,.85,.08],b=[1.08+s*.17,.70,.09],tip=[1.08+s*.105,.59,.105];
        link(g,a,b,.038,colors.dark);link(g,b,tip,.038,colors.dark,.03);
        oval(g,...b,.055,.055,.055,colors.brass);
      }
      return g;
    }
    function carer(parent) {
      const g=group(parent,'睿抗机器人',.89,.045,.40);g.userData.item=1;
      for(const side of [-1,1]){
        oval(g,side*.27,.145,.045,.225,.15,.27,0x78847b);
        cylinder(g,side*.27,.31,0,.12,.12,.20,0xb4b7a4);
      }
      oval(g,0,.85,0,.51,.57,.39,colors.ivory);
      for(const side of [-1,1]){
        const a=oval(g,side*.53,.88,.012,.14,.31,.15,0xcacbb4);a.rotation.z=side*.31;
      }
      softBox(g,0,.88,.379,.34,.14,.045,colors.sage,.055);
      cylinder(g,0,1.37,0,.22,.245,.16,colors.green);
      oval(g,0,1.72,0,.67,.51,.47,colors.ivory);
      softBox(g,0,1.76,.462,.95,.38,.105,0x334a43,.16);
      for(const side of [-1,1])oval(g,side*.215,1.78,.524,.046,.074,.018,0xb8dbbe);
      pipe(g,[[-.075,1.69,.518],[0,1.67,.522],[.075,1.69,.518]],.012,0xb4c9b7);
      link(g,[.11,2.19,0],[.11,2.37,0],.027,0xa5ad96);
      oval(g,.11,2.40,0,.085,.085,.085,colors.rose);
    }
    function recyclingBin(parent) {
      const g=group(parent,'智能垃圾桶',3.68,.025,-1.0);g.userData.item=2;
      // The sides widen toward an open rim, drawn from four rounded horizontal profiles.
      const ring=(w,d,r,y)=>{
        const pts=[];
        for(let i=0;i<4;i++){
          const cx=(i===0||i===3?1:-1)*(w/2-r),cz=(i<2?1:-1)*(d/2-r);
          for(let j=0;j<=4;j++){
            const a=(i+j/4)*Math.PI/2;pts.push([cx+r*Math.cos(a),y,cz+r*Math.sin(a)]);
          }
        }
        return pts;
      };
      const rings=[ring(.92,.76,.085,0),ring(.98,.80,.10,.055),ring(1.27,.98,.12,1.42),ring(1.26,.97,.12,1.48)];
      const vertices=[],idx=[],n=rings[0].length;
      rings.forEach(r=>r.forEach(p=>vertices.push(...p)));
      for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){
        const a=j*n+i,b=j*n+(i+1)%n;
        idx.push(a,a+n,b,b,a+n,b+n);
      }
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(idx);geo.computeVertexNormals();
      mesh(g,geo,0xaab9a5,0,0,0);
      // The dark recess sits below the chunky rim; separate folded sheets project out of it.
      softBox(g,0,1.46,0,1.12,.035,.86,0x526658,.025);
      for(const s of [-1,1]){
        softBox(g,0,1.51,s*.445,1.33,.13,.12,0xd4d6bf,.036);
        softBox(g,s*.600,1.51,0,.14,.13,.86,0xc7ceb9,.036);
      }
      const paper=softBox(g,-.25,1.71,-.13,.48,.52,.034,0xf7eed7,.012);
      paper.rotation.set(-.27,.15,-.12);
      const fold=softBox(g,.17,1.64,-.02,.40,.36,.035,0xe8dfca,.01);
      fold.rotation.set(.28,-.4,.31);
      const flap=softBox(g,.30,1.65,.10,.24,.30,.028,0xf1e7ce,.01);
      flap.rotation.set(.15,.53,.26);
      for(const s of [-1,1]){
        const x=s*.17;
        oval(g,x,1.47,.506,.177,.237,.094,colors.dark);
        oval(g,x,1.47,.555,.151,.210,.088,0xf7f2df);
        oval(g,x+.025,1.48,.631,.078,.123,.026,0x6d905e);
        oval(g,x+.041,1.528,.654,.022,.035,.012,0xc3d6a5);
      }
      const smile=new T.Shape();smile.moveTo(-.22,.09);smile.quadraticCurveTo(0,-.025,.225,.10);
      smile.quadraticCurveTo(.18,-.145,.04,-.148);smile.quadraticCurveTo(-.09,-.16,-.22,.09);
      const mouth=mesh(g,new T.ShapeGeometry(smile),colors.dark,0,1.055,.493);mouth.rotation.x=-.07;
      oval(g,.04,.946,.499,.069,.032,.011,0xd99a91);
      const recycleMap=canvasTexture(180,180,ctx=>{
        ctx.translate(90,90);ctx.fillStyle='#627f59';
        for(let i=0;i<3;i++){
          ctx.beginPath();ctx.moveTo(-48,-31);ctx.quadraticCurveTo(-28,-85,-4,-60);
          ctx.lineTo(15,-31);ctx.lineTo(26,-39);ctx.lineTo(21,-7);
          ctx.lineTo(-13,-17);ctx.lineTo(-4,-24);ctx.lineTo(-17,-45);
          ctx.quadraticCurveTo(-23,-52,-38,-24);ctx.closePath();ctx.fill();ctx.rotate(2*Math.PI/3);
        }
      });
      const emblem=face(g,0,.50,.440,.54,.54,recycleMap,true);emblem.rotation.x=.066;
      function mitten(side,raised){
        const hand=group(g,'手套',side*(raised?1.04:1.08),raised?1.94:.74,.10);
        hand.rotation.z=raised?-.30:-.48;
        oval(hand,0,0,0,.205,.20,.145,0xf0e7d0);
        for(let j=0;j<3;j++){
          const f=oval(hand,-.12+j*.105,.088-(j%2)*.02,.035,.085,.145,.105,0xf5ecd6);
          f.rotation.z=-.12;
        }
        const thumb=oval(hand,-.17,-.015,.065,.105,.135,.11,0xece1c8);thumb.rotation.z=-.5;
        const start=[side*.54,1.10,.075],elbow=[side*.90,raised?1.31:1.03,.03];
        pipe(g,[start,elbow,[hand.position.x,hand.position.y-.085,.09]],.06,0x9cae99);
        oval(g,hand.position.x,hand.position.y-.12,.09,.113,.091,.11,0xc6ceba);
      }
      mitten(-1,false);mitten(1,true);
    }
    function woodFloor() {
      // A single oak floor surface keeps the grain and staggered joints continuous.
      const boards=canvasTexture(1200,800,(c,w,h)=>{
        c.fillStyle='#c8b69e';c.fillRect(0,0,w,h);
        const shades=['#e3d4b9','#ebddc4','#e7d8bd','#e4d4bb','#efe1c9'];
        const rowH=h/13;
        for(let r=0;r<13;r++){
          const shift=(r%3)*101;
          for(let j=-1;j<5;j++){
            const x=j*300+shift,y=r*rowH;
            c.fillStyle=shades[(r*3+j+6)%shades.length];c.fillRect(x+1,y+.8,298.6,rowH-1.2);
            c.strokeStyle='rgba(165,130,95,.15)';c.lineWidth=1;
            for(let k=0;k<4;k++){
              const start=x+16+((r*19+j*13+k*47+700)%95),py=y+10+k*11;
              c.beginPath();c.moveTo(start,py);
              c.bezierCurveTo(start+38,py-3,start+68,py+1,start+105+k*9,py-1);c.stroke();
            }
          }
        }
      });
      softBox(root,0,-.15,0,10.88,.30,7.43,0xbda787,.075);
      softBox(root,0,-.045,0,10.82,.12,7.37,0xdfcbab,.035);
      const parquet=face(root,0,.022,0,10.71,7.27,boards);
      parquet.rotation.x=-Math.PI/2;parquet.receiveShadow=true;
    }
    function cabinWindow() {
      const g=group(root,'窗台与罗马帘',-5.10,2.43,.11);g.rotation.y=Math.PI/2;
      const landscape=canvasTexture(512,345,(c,w,h)=>{
        const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#add1d0');sky.addColorStop(1,'#f4e9cd');
        c.fillStyle=sky;c.fillRect(0,0,w,h);
        c.fillStyle='#fff0cc';c.beginPath();c.arc(350,76,28,0,2*Math.PI);c.fill();
        for(let i=0;i<4;i++){
          const y=181+i*31;c.fillStyle=['#c2d2bc','#afc5b1','#a9b598','#8fa78e'][i];
          c.beginPath();c.moveTo(0,y+4);c.bezierCurveTo(120,y-45+i*11,145,y+41,246,y+3);
          c.bezierCurveTo(350,y-31,427,y-19,512,y+14);c.lineTo(w,h);c.lineTo(0,h);c.fill();
        }
        c.strokeStyle='#e3d7b5';c.lineWidth=8;c.beginPath();c.moveTo(392,345);
        c.bezierCurveTo(275,312,368,296,298,278);c.stroke();
      });
      face(g,0,0,-.07,2.73,1.82,landscape);
      const frame=0xece3cb;
      for(const s of [-1,1]){
        softBox(g,s*1.43,0,.035,.115,2.04,.17,frame,.022);
        softBox(g,0,s*.96,.035,2.96,.125,.17,frame,.022);
      }
      box(g,0,0,.05,.060,1.83,.10,frame);box(g,0,.06,.05,2.74,.055,.10,frame);
      softBox(g,0,-1.04,.095,3.18,.14,.45,0xd1b393);
      for(let i=0;i<3;i++)softBox(g,0,.99-i*.085,.10+i*.023,3.05,.16,.10,0xb1bba5,.025);
      cylinder(g,-.91,-.86,.15,.115,.09,.19,colors.rose);
      for(const s of [-1,0,1]){
        const leaf=oval(g,-.91+s*.067,-.665,.15,.057,.115,.045,colors.green);leaf.rotation.z=-s*.50;
      }
    }
    function studioShell(){
      woodFloor();
      const backZ=-3.52, left=-5.22, cream=0xf0ebdc, mint=0xdde4d6;
      box(root,0,2.13,backZ,10.64,4.26,.18,cream);
      // Four plaster sections leave a real recessed opening around the left window.
      box(root,left,.75,0,.18,1.50,7.16,mint);
      box(root,left,3.815,0,.18,.89,7.16,mint);
      box(root,left,2.435,-2.414,.18,1.87,2.33,mint);
      box(root,left,2.435,2.54,.18,1.87,2.08,mint);
      box(root,0,.125,-3.397,10.55,.19,.072,0xd2c5ad);
      box(root,-5.095,.125,0,.073,.19,7.17,0xc9bfaa);
      softBox(root,0,4.25,backZ,10.73,.16,.24,0xe4d2b6,.027);
      softBox(root,left,4.25,0,.23,.16,7.21,0xe4d2b6,.027);
      box(root,-5.22,2.10,3.555,.195,4.18,.085,0xd9c6a5);
      cabinWindow();
      const wire=0x877d66,glow=new T.MeshBasicMaterial({color:0xffe4a7});
      function strand(a,b,count,sag){
        function sample(t){return [T.MathUtils.lerp(a[0],b[0],t),T.MathUtils.lerp(a[1],b[1],t)-4*sag*t*(1-t),T.MathUtils.lerp(a[2],b[2],t)];}
        pipe(root,[0,.25,.5,.75,1].map(sample),.015,wire);
        for(let j=0;j<count;j++){
          const [x,y,z]=sample((j+.55)/count);
          cylinder(root,x,y-.044,z,.027,.028,.09,wire,8);
          const bulb=oval(root,x,y-.115,z,.055,.071,.055,glow);bulb.castShadow=false;
        }
      }
      strand([-5.06,3.93,3.35],[-5.06,4.05,-3.33],9,.31);
      strand([-5.06,4.05,-3.33],[.25,4.12,-3.32],8,.34);
      strand([.25,4.12,-3.32],[5.15,3.99,-3.32],7,.34);
    }
    function cabinArt(kind){
      return canvasTexture(320,390,(c,w,h)=>{
        c.fillStyle=kind==='leaf'?'#e4e3d0':'#f6ebd5';c.fillRect(0,0,w,h);
        if(kind==='leaf'){
          c.fillStyle='#c8a58d';c.beginPath();c.arc(235,99,47,0,Math.PI*2);c.fill();
          c.strokeStyle='#536e60';c.lineWidth=6;c.beginPath();c.moveTo(90,335);c.quadraticCurveTo(171,242,191,75);c.stroke();
          for(let i=0;i<7;i++){
            const x=111+i*12,y=296-i*30,s=i%2?1:-1;
            c.fillStyle=['#789083','#95a58c','#668475'][i%3];c.beginPath();
            c.ellipse(x+s*25,y-14,41-i*2,13,s>0?-.56:.65,0,Math.PI*2);c.fill();
          }
        }else{
          c.fillStyle='#d69f83';c.beginPath();c.arc(211,123,47,0,Math.PI*2);c.fill();
          for(let i=0;i<3;i++){
            const y=170+i*55;c.fillStyle=['#bfc4a5','#9bae91','#778c7d'][i];
            c.beginPath();c.moveTo(0,y+27);c.bezierCurveTo(124,y-72,178,y+48,w,y-19);c.lineTo(w,h);c.lineTo(0,h);c.fill();
          }
        }
      });
    }
    function frameArt(parent,x,y,z,w,h,kind){
      softBox(parent,x,y,z,w+.14,h+.14,.07,0xb59879,.016);
      box(parent,x,y,z+.042,w+.06,h+.06,.02,0xfcf3df);
      face(parent,x,y,z+.057,w-.08,h-.08,cabinArt(kind));
    }
    function handmadeBoard(){
      const board=group(root,'灵感板',-2.14,3.00,-3.365);
      softBox(board,0,0,0,2.63,1.15,.09,0xc0a17e,.026);
      box(board,0,0,.053,2.51,1.04,.024,0xd7bea0);
      const cards=[[-.80,.04,.43,.52,-.08],[-.22,-.10,.53,.53,.07],[.39,.12,.44,.42,-.04],[.89,-.14,.34,.34,.09]];
      cards.forEach(([x,y,w,h,r],i)=>{
        const card=group(board,'手绘草图',x,y,.071+i*.004);card.rotation.z=r;
        box(card,0,0,0,w,h,.01,[0xf0e5ca,0xe5e5d3,0xd9e0cf,0xe3c6ae][i]);
        if(i===0){
          const sky=cabinArt('hills');face(card,0,.025,.008,w*.87,h*.72,sky);
        }else if(i===1){
          for(const [a,b] of [
            [[-.15,-.16,.012],[-.10,.02,.012]],[[-.10,.02,.012],[.02,.13,.012]],[[.02,.13,.012],[.14,.05,.012]]
          ])link(card,a,b,.009,0x71887a);
        }else{
          for(let k=0;k<3;k++)box(card,-.027,-.065+k*.052,.009,w*(.48+.10*(k%2)),.012,.005,0xa79983);
        }
        oval(card,0,h/2-.035,.025,.026,.026,.016,[colors.rose,colors.brass,colors.green,colors.rose][i]);
      });
      frameArt(root,2.72,2.90,-3.37,1.09,1.41,'leaf');
      frameArt(root,4.02,2.55,-3.37,.83,.97,'hills');
    }
    function studioFurniture(){
      const wood=0xccae87, paper=0xeae5d4, enamel=0xe1e4d6;
      // The arm and electronics share a deep worktop, leaving the front walkway open.
      softBox(root,-1.64,1.108,-2.36,6.52,.144,1.51,wood,.050);
      box(root,-1.64,1.021,-2.36,6.28,.075,1.32,0xaf9270);
      softBox(root,-3.90,.53,-2.39,1.44,.98,1.30,enamel,.055);
      for(let i=0;i<3;i++){
        const y=.23+.299*i;softBox(root,-3.90,y,-1.72,1.29,.266,.055,paper,.025);
        softBox(root,-3.90,y+.035,-1.68,.39,.039,.046,0x86958a,.011);
      }
      for(const z of [-2.95,-1.78])box(root,1.39,.53,z,.09,.99,.09,0x7d8b80);
      box(root,1.39,.10,-2.365,.09,.09,1.25,0x7d8b80);

      const screen=group(root,'显示器',-.73,1.18,-2.63);
      softBox(screen,0,.045,.10,.68,.075,.44,0xb4bbaa,.022);
      box(screen,0,.258,0,.12,.38,.09,0xa4ad9e);
      softBox(screen,0,.747,0,1.79,1.03,.095,0x62776b,.053);
      const artwork=canvasTexture(448,256,(c,w,h)=>{
        c.fillStyle='#e7e9d9';c.fillRect(0,0,w,h);c.fillStyle='#9ab4a4';c.fillRect(0,0,w,22);
        c.fillStyle='#cad5c4';c.fillRect(0,22,69,h-22);
        for(let n=0;n<5;n++){c.fillStyle=['#809a89','#9daf97','#acc1a9'][n%3];c.fillRect(13,44+n*32,34+(n%2)*9,6);}
        c.strokeStyle='#ccd5c6';c.lineWidth=1;
        for(let x=86;x<w;x+=20){c.beginPath();c.moveTo(x,23);c.lineTo(x,h);c.stroke();}
        for(let y=34;y<h;y+=20){c.beginPath();c.moveTo(69,y);c.lineTo(w,y);c.stroke();}
        const pts=[[169,198],[187,129],[249,73],[318,122],[355,102]];
        c.lineJoin='round';c.lineCap='round';c.strokeStyle='#698578';c.lineWidth=13;
        c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
        for(const [x,y] of pts){c.beginPath();c.fillStyle='#c69e78';c.arc(x,y,9,0,2*Math.PI);c.fill();}
        c.fillStyle='#728e7c';c.fillRect(145,201,49,8);
      });
      face(screen,0,.746,.052,1.66,.89,artwork);
      const mat=softBox(root,-.69,1.194,-1.91,1.58,.025,.45,0x99a999,.012);
      const keys=canvasTexture(390,116,(c,w,h)=>{
        c.fillStyle='#d7dac8';c.fillRect(0,0,w,h);
        for(let r=0;r<4;r++)for(let k=0;k<12;k++){
          c.fillStyle=(r+k)%9===0?'#bdc8b6':'#f2f0df';c.fillRect(9+31*k,6+27*r,26,21);
        }
      });
      const keyboard=face(root,mat.position.x-.17,1.226,-1.92,.91,.32,keys);keyboard.rotation.x=-Math.PI/2;
      oval(root,.04,1.241,-1.92,.095,.047,.134,0xe7e8d8);
      const lamp=group(root,'工作灯',.88,1.18,-2.66);
      cylinder(lamp,0,.042,0,.20,.225,.084,0xb59871);
      link(lamp,[0,.08,0],[.01,.79,0],.033,0x879586);
      link(lamp,[.01,.79,0],[-.25,1.04,.10],.028,0x879586);
      oval(lamp,.01,.79,0,.054,.054,.05,colors.brass);
      const shade=cylinder(lamp,-.26,.99,.11,.072,.206,.195,colors.rose);shade.rotation.z=-.2;
      const lip=cylinder(lamp,-.28,.897,.11,.193,.193,.008,0xf6dfac);lip.rotation.z=-.2;
      const mug=group(root,'马克杯',.66,1.18,-1.98);
      cylinder(mug,0,.112,0,.105,.091,.22,0xc38f77);cylinder(mug,0,.223,0,.089,.088,.008,0x795b49);
      pipe(mug,[[.078,.17,0],[.170,.18,0],[.175,.10,0],[.08,.075,0]],.021,0xc38f77);
      // The working chair is tucked partly under the table.
      const chair=group(root,'旋转工作椅',-.79,.025,-.91);chair.rotation.y=-.34;
      cylinder(chair,0,.33,0,.066,.078,.58,0x97a397);
      for(let n=0;n<5;n++){
        const a=n*2*Math.PI/5;
        link(chair,[0,.18,0],[Math.cos(a)*.42,.093,Math.sin(a)*.42],.033,0x93a196);
        oval(chair,Math.cos(a)*.42,.059,Math.sin(a)*.42,.067,.06,.05,0x78877c);
      }
      softBox(chair,0,.63,0,.81,.16,.77,0x9cae97,.09);
      link(chair,[0,.61,.28],[0,1.18,.37],.047,0x899789);
      const rest=softBox(chair,0,1.10,.35,.77,.62,.135,0xa9bba1,.12);rest.rotation.x=.09;
      for(const s of [-1,1]){
        link(chair,[s*.40,.61,.12],[s*.42,.87,.09],.026,0x8f9b8e);
        softBox(chair,s*.42,.88,.035,.10,.074,.31,0x9eae98,.028);
      }
      // Low storage along the far wall: open compartments, a cloth box and books.
      const cabinet=group(root,'书柜',3.55,.02,-2.92);
      for(const x of [-1.26,0,1.26])box(cabinet,x,.45,0,.085,.85,.63,paper);
      for(const y of [.08,.86])softBox(cabinet,0,y,0,2.67,.10,.72,paper,.022);
      box(cabinet,0,.47,-.29,2.50,.72,.055,0xb5bea9);
      for(let i=0;i<5;i++){
        const h=.34+(i%3)*.10,x=-1.10+i*.16;
        box(cabinet,x,.135+h/2,.03,.124,h,.41,[colors.sage,colors.rose,colors.honey,0x93a9a6,0xe2c9a6][i]);
        box(cabinet,x,.20,.240,.083,.024,.01,0xede5cf);
      }
      softBox(cabinet,.64,.34,.055,.87,.40,.48,0xb9b59d,.034);
      softBox(cabinet,.64,.40,.303,.22,.05,.013,0x8e9784,.011);
      const planter=group(cabinet,'绿植',.76,.895,0);plant(planter,0,0,.77);
      for(let i=0;i<3;i++){
        const book=softBox(cabinet,-.56,.96+i*.096,.01,.70-i*.04,.085,.46,[colors.sage,colors.rose,0xe2d8bf][i],.011);book.rotation.y=(i-1)*.045;
      }
    }
    function cabin(){
      studioShell();handmadeBoard();studioFurniture();
      const rugGroup=group(root,'编织地毯',-.38,.035,.62);
      const woven=canvasTexture(512,512,(c,w,h)=>{
        c.fillStyle='#d8c6ae';c.fillRect(0,0,w,h);
        for(let r=7;r<256;r+=5){
          c.beginPath();c.strokeStyle=r>223?'#9caa94':r>207?'#d7d0b7':(r%3===0?'#c0b8a0':'#e4d8be');
          c.lineWidth=r>207?4.2:1.65;c.arc(256,256,r,0,2*Math.PI);c.stroke();
        }
      });
      const carpet=mesh(rugGroup,new T.CircleGeometry(1,80),new T.MeshStandardMaterial({map:woven,roughness:1}),0,0,0);
      carpet.rotation.x=-Math.PI/2;carpet.scale.set(2.72,1.67,1);carpet.castShadow=false;
      plant(root,-4.53,1.54,1.28);
      contact(root,-1.64,.025,-2.36,7.05,2.02);contact(root,-.79,.037,-.91,1.44,1.15);
      contact(root,.89,.039,.40,1.60,1.17);contact(root,3.68,.025,-1.0,2.1,1.43);
      arm(root);carer(root);recyclingBin(root);
      // Keys, trim, drawer pulls and foliage share primitives. Batch the fixed
      // furniture only; the three exhibits retain their independent hierarchies.
      root.updateWorldMatrix(true,true);
      const fixedByGeometry=new Map([[boxGeometry,[]],[sphereGeometry,[]]]);
      function collectFixed(node){
        if(Number.isInteger(node.userData.item))return;
        if(fixedByGeometry.has(node.geometry) && node.material?.isMeshStandardMaterial &&
           !node.material.map && node.castShadow && node.receiveShadow){
          fixedByGeometry.get(node.geometry).push(node);
        }
        node.children.forEach(collectFixed);
      }
      collectFixed(root);
      for(const [geometry,pieces] of fixedByGeometry){
        if(!pieces.length)continue;
        const batch=new T.InstancedMesh(geometry,material(0xffffff),pieces.length);
        batch.name='固定陈设';batch.castShadow=batch.receiveShadow=true;
        pieces.forEach((piece,i)=>{
          batch.setMatrixAt(i,piece.matrixWorld);batch.setColorAt(i,piece.material.color);
          piece.removeFromParent();
        });
        batch.computeBoundingBox();batch.computeBoundingSphere();root.add(batch);
      }
      root.userData.navigation={
        bounds:[-4.90,4.90,-3.18,3.30],
        blocked:[[-4.9,1.62,-3.12,-1.59],[-1.38,-.24,-1.49,-.35],
          [.21,1.57,-.10,.90],[2.48,4.89,-1.52,-.46],
          [2.20,4.91,-3.29,-2.54],[-5.03,-4.00,.95,2.11]],
        entry:[-1.0,3.23],arrival:[-1.0,1.82],
        stops:[[-3.34,-.78],[.36,1.66],[3.02,.65]]
      };
    }
    function paintingTexture(robot){
      return canvasTexture(510,334,(ctx,w,h)=>{
        ctx.fillStyle=robot?'#b3c3b4':'#405960';ctx.fillRect(0,0,w,h);
        if(robot){
          ctx.strokeStyle='#c6d0c0';ctx.lineWidth=1;
          for(let x=12;x<w;x+=24){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
          for(let y=8;y<h;y+=24){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
          const p=[[86,257],[123,161],[228,81],[335,135],[404,98]];
          ctx.lineCap='round';ctx.lineJoin='round';
          const chain=(points,color,width)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();};
          chain(p,'#51665d',29);chain(p,'#ba9a78',18);
          for(const [x,y] of p){ctx.fillStyle='#5d7166';ctx.beginPath();ctx.arc(x,y,17,0,Math.PI*2);ctx.fill();ctx.fillStyle='#dfc290';ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);ctx.fill();}
          chain([[397,96],[411,78],[423,82]],'#52665e',8);chain([[403,103],[426,103],[432,91]],'#52665e',8);
          chain([[59,266],[109,266]],'#5d7166',13);
        }else{
          [88,255,422].forEach((x,j)=>{
            ctx.save();ctx.translate(x,166);ctx.scale(j===1?1.04:.85,j===1?1.04:.85);
            ctx.fillStyle='#bbc8ba';ctx.beginPath();ctx.ellipse(0,0,70,102,0,0,Math.PI*2);ctx.fill();
            ctx.fillStyle='#819c98';ctx.beginPath();ctx.ellipse(0,0,65,97,0,0,Math.PI*2);ctx.fill();
            ctx.fillStyle='#5b797a';ctx.beginPath();ctx.ellipse(0,1,58,90,0,0,Math.PI*2);ctx.fill();
            for(const s of [-1,1]){
              for(let k=0;k<7;k++){
                const y=-63+k*20,xx=17+8*Math.sin(k*.57);
                ctx.lineWidth=3.8;ctx.strokeStyle=k%2?'#aabeb0':'#8ea9a0';ctx.beginPath();
                ctx.ellipse(s*xx,y,10+(k%3)*3,13, s*.47,.1,5.7);ctx.stroke();
              }
            }
            ctx.fillStyle=j===1?'#cc9c85':'#9aaea0';ctx.beginPath();ctx.ellipse(18,-29,16,24,.38,0,Math.PI*2);ctx.fill();
            ctx.restore();
          });
        }
      });
    }
    function picture(x,i){
      // Suspend the frame clear of the wall so its corners have room for a full turn.
      const g=group(root,i?'机器人操作':'医学图像分割',x,2.18,-.39);g.userData.item=i;
      softBox(g,0,0,0,2.95,2.01,.13,0x876d56);
      softBox(g,0,0,.071,2.79,1.85,.035,0xf0e6ce,.011);
      face(g,0,0,.094,2.49,1.63,paintingTexture(i===1));
      softBox(root,x,3.66,-1.975,.28,.23,.09,0xb6a17d);
      link(root,[x,3.66,-1.94],[x,3.66,-.39],.045,0xa89d7f);
      link(root,[x,3.66,-.39],[x,3.17,-.39],.027,0x9f957b);
      // A brass lamp sits just ahead of the suspended frame.
      link(root,[x,3.64,-.39],[x,3.50,-.14],.029,0xa89d7f);
      softBox(root,x,3.49,-.14,.91,.105,.14,0xc6b898);
    }
    function gallery(){
      picture(-2.65,0);picture(2.65,1);
      rug(root,-.10,.79,5.46,1.87,0xb3aa93);
      contact(root,.24,.06,.94,2.25,1.1);
      plant(root,4.35,-.73,.91);
    }
    function floorSign(){
      const text=canvasTexture(180,76,(c,w,h)=>{
        c.fillStyle='#82957e';c.fillRect(0,0,w,h);
        c.font='bold 46px sans-serif';c.fillStyle='#f5edcf';c.textAlign='center';c.textBaseline='middle';
        c.fillText((floor+1)+' F',w/2,h/2+2);
      });
      softBox(root,0,4.23,2.09,1.18,.48,.16,0x9ba689);
      face(root,0,4.23,2.182,1.05,.38,text);
    }
    function elevator(){
      scenicWindow(-2.95,2.47,1.83,1.49);rug(root,-.15,.64,6.22,2.23,[0xc7ac88,0xa7b29e,0xc19e88][floor]);
      softBox(root,2.11,2.52,-1.88,1.8,1.05,.13,0xb19c80);
      box(root,2.11,2.52,-1.798,1.63,.89,.03,0xdbcaab);
      for(let i=0;i<5;i++)box(root,1.61+(i%3)*.46,2.32+Math.floor(i/3)*.40,-1.762,.29,.24,.015,[0xa7b89f,0xcfb18b,0xc5a18d][(i+floor)%3]);
      table(root,-.79,-.60,3.44,1.15,1.04,0xb69b79);plant(root,3.26,-.48,1.12);
      if(floor===0){
        cylinder(root,-1.82,1.085,-.61,.23,.25,.085,0xb9955e);
        link(root,[-1.82,1.10,-.61],[-1.82,1.86,-.61],.032,colors.brass);
        link(root,[-1.82,1.86,-.61],[-1.56,2.04,-.61],.033,colors.brass);
        cylinder(root,-1.52,1.98,-.61,.06,.18,.17,0xc8ac70);
        softBox(root,-.05,1.09,-.57,.73,.075,.42,colors.rose,.012);
        softBox(root,-.10,1.148,-.57,.61,.045,.36,0xe1d4b4,.01);
      }else{
        softBox(root,-.77,1.09,-.69,.60,.065,.37,0xa4ad9c);
        box(root,-.77,1.24,-.71,.10,.28,.08,0x8b998c);
        softBox(root,-.77,1.77,-.72,1.38,.82,.095,0x738679,.065);
        box(root,-.77,1.78,-.663,1.22,.65,.012,floor===1?0xa8bfbd:0xb0c1a7);
        for(let i=0;i<4;i++)box(root,-1.10+i%2*.08,1.95-i*.095,-.650,.36+i%3*.13,.025,.012,0xd5ddcd);
        softBox(root,-.76,1.082,-.20,.86,.055,.28,0xbfc4b3,.012);
        cylinder(root,.49,1.155,-.59,.12,.10,.23,0xc2947c);
      }
      const chair=table(root,-.59,.77,.90,.73,.62,0xabb59c);
      if(floor>0){
        for(const s of [-1,1])box(chair,s*.33,.83,.27,.06,.50,.07,colors.oak);
        softBox(chair,0,1.035,.28,.90,.35,.095,0xa8b59e,.07);
      }
      // The lift's open front is a freestanding physical frame.
      for(const x of [-4.91,4.91])softBox(root,x,1.96,2.06,.20,3.94,.22,0xd1cbb0);
      softBox(root,0,3.985,2.06,10.07,.19,.24,0xd9d0b3);floorSign();
    }
    if(index===1)cabin();
    else{
      shell();if(index===2)gallery();else elevator();
    }
    root.name=['','Project Cabin','Research Gallery','Career Tower'][index];
    return root;
  };
})();
