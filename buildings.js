/* Freestanding miniature architecture. Front doors face +Z and plinths rest on Y=0. */
(() => {
  'use strict';

  function architecture(T) {
    const geometries=new Map(), batches=new Map(), transform=new T.Object3D();
    const warm='#e6d3ae', wood='#9a7658', darkWood='#795c49', stone='#c8b79b';
    const sage='#92a38e', pane='#718e8c', lightPane='#a4b9ac', charcoal='#56666a';
    const terracotta=['#bd8067','#bc826b','#c38a71','#af7966','#ca9179'];
    let seed=821;
    const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
    const swatch=p=>p[Math.floor(rand()*p.length)];
    function extrude(shape,thickness=1) {
      const g=new T.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false,curveSegments:12});
      g.translate(0,0,-thickness/2);return g;
    }
    function geom(name) {
      if(geometries.has(name))return geometries.get(name);
      let g;
      if(name==='box')g=new T.BoxGeometry(1,1,1);
      else if(name==='ball')g=new T.SphereGeometry(1,12,9);
      else if(name==='tube')g=new T.CylinderGeometry(1,1,1,14);
      else if(name==='pot')g=new T.CylinderGeometry(1,.77,1,14);
      else if(name==='gable'){
        const s=new T.Shape();s.moveTo(-.5,0);s.lineTo(.5,0);s.lineTo(0,1);s.closePath();g=extrude(s);
      }else if(name==='arch'){
        const s=new T.Shape();s.moveTo(-.5,0);s.lineTo(.5,0);s.lineTo(.5,.6);
        s.bezierCurveTo(.5,.82,.29,1,0,1);s.bezierCurveTo(-.29,1,-.5,.82,-.5,.6);s.closePath();
        g=extrude(s);
      }else if(name==='roundFloor'){
        const s=new T.Shape(),a=.5,r=.09;
        s.moveTo(-a+r,-a);s.lineTo(a-r,-a);s.quadraticCurveTo(a,-a,a,-a+r);
        s.lineTo(a,a-r);s.quadraticCurveTo(a,a,a-r,a);s.lineTo(-a+r,a);s.quadraticCurveTo(-a,a,-a,a-r);
        s.lineTo(-a,-a+r);s.quadraticCurveTo(-a,-a,-a+r,-a);s.closePath();
        g=extrude(s);g.rotateX(-Math.PI/2);
      }else if(name==='hip'){
        const a=[-.5,0,.5],b=[.5,0,.5],c=[.5,0,-.5],d=[-.5,0,-.5],l=[-.28,1,0],r=[.28,1,0];
        const tris=[a,b,r,a,r,l,b,c,r,c,d,l,c,l,r,d,a,l,d,c,b,d,b,a];
        g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(tris.flat(),3));g.computeVertexNormals();
      }else if(name==='tile'){
        // A convex barrel tile with a square lower edge and a domed cross-section.
        const s=new T.Shape();s.moveTo(-.5,0);s.lineTo(.5,0);
        s.bezierCurveTo(.47,.52,.33,1,0,1);s.bezierCurveTo(-.33,1,-.47,.52,-.5,0);s.closePath();
        g=extrude(s);g.rotateY(Math.PI/2);
      }
      geometries.set(name,g);return g;
    }
    function add(type,x,y,z,w,h,d,color,rx=0,ry=0,rz=0) {
      transform.position.set(x,y,z);transform.scale.set(w,h,d);transform.rotation.set(rx,ry,rz);
      transform.updateMatrix();
      let list=batches.get(type);if(!list)batches.set(type,list=[]);
      list.push([transform.matrix.clone(),color]);
    }
    const box=(...v)=>add('box',...v), ball=(...v)=>add('ball',...v), tube=(...v)=>add('tube',...v);
    function beam(a,b,w,d,color){
      const start=new T.Vector3(...a),end=new T.Vector3(...b),dir=end.clone().sub(start);
      transform.position.copy(start).lerp(end,.5);transform.scale.set(w,dir.length(),d);
      transform.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());transform.updateMatrix();
      let list=batches.get('box');if(!list)batches.set('box',list=[]);list.push([transform.matrix.clone(),color]);
    }
    function flowers(x,y,z,width,n){
      box(x,y+.085,z,width,.17,.22,'#a27d61');
      box(x,y+.17,z,width+.03,.04,.25,'#b08c6e');
      for(let j=0;j<n;j++){
        const dx=x+(j+.45)*width/n-width/2,h=.2+rand()*.12,dz=z+(rand()-.5)*.12;
        ball(dx,y+h,dz,.08,.115,.08,swatch(['#83916e','#8e9d76','#a0a67c']),0,0,(rand()-.5)*1.1);
        ball(dx+.022,y+h+.09,dz+.025,.045,.042,.046,swatch(['#d2a8a2','#e9d6b1','#c9968c','#c0afbf']));
      }
    }
    function potplant(x,y,z,s) {
      add('pot',x,y+.18*s,z,.21*s,.36*s,.21*s,'#ba8f75');
      tube(x,y+.34*s,z,.225*s,.065*s,.225*s,'#c69b80');
      for(let k=0;k<8;k++){
        const a=k*2.4;
        ball(x+Math.sin(a)*.12*s,y+(.48+rand()*.22)*s,z+Math.cos(a)*.12*s,.10*s,.23*s,.085*s,swatch(['#869d83','#a5ae80','#7e937b']),Math.cos(a)*.38,0,-Math.sin(a)*.38);
      }
    }
    function windowBox(x,y,z,w,h) {
      box(x,y,z,w+.12,h+.13,.09,warm);
      box(x,y,z+.054,w,h,.025,pane);
      box(x-w*.22,y+h*.20,z+.07,w*.40,h*.35,.01,lightPane);
      box(x+w*.22,y-h*.20,z+.07,w*.40,h*.35,.01,'#9fafa1');
      box(x,y,z+.082,.036,h,.035,warm);box(x,y,z+.083,w,.036,.035,warm);
      box(x,y-h*.51,z+.03,w+.19,.065,.18,'#bfa986');
    }
    function roofGable(x,y,z,width,rise,depth,tiled) {
      add('gable',x,y,z,width,rise,depth,'#d9c6a4');
      const half=width/2,run=half+.12,slope=rise/half,a=Math.atan(slope);
      const length=run/Math.cos(a);
      for(const sign of [-1,1]){
        box(x+sign*run/2,y+rise-run*slope/2,z,length,.1,depth+.33,darkWood,0,0,-sign*a);
        if(tiled){
          const courses=Math.ceil(length/.38),rows=Math.ceil((depth+.29)/.285);
          for(let c=0;c<courses;c++)for(let k=0;k<rows;k++){
            const down=(c+.49)*run/courses;
            const dz=z-(depth+.31)/2+(k+.5)*(depth+.31)/rows;
            add('tile',x+sign*down,y+rise-down*slope+.044+(courses-c)*.003,dz,
              length/courses+.067,.092,(depth+.31)/rows*1.015,swatch(terracotta),0,0,-sign*a);
          }
        }
        for(const end of [-1,1]){
          beam([x,y+rise-.01,z+end*(depth/2+.14)],[x+sign*run,y-.11,z+end*(depth/2+.14)],.12,.125,wood);
        }
      }
      for(let k=0;k<Math.ceil(depth/.28)+1;k++)tube(x,y+rise+.083,z-depth/2-.028+k*.28,.10,.29,.10,'#b67a61',Math.PI/2);
    }
    function cabin(){
      box(0,.105,0,3.69,.21,2.72,stone);box(0,1.055,0,3.52,1.80,2.54,'#e2cbaa');
      const f=1.29;
      for(let i=0;i<9;i++)box(0,.27+i*.195,f,3.48,.019,.024,'#c7b093');
      // Structural corner posts continue around the backs and gables.
      for(const x of [-1.73,1.73])for(const z of [-1.26,1.26])box(x,1.10,z,.14,1.89,.15,wood);
      for(const z of [-f,f]){box(0,.28,z,3.55,.13,.10,wood);box(0,1.90,z,3.55,.15,.12,darkWood);}
      for(const s of [-1,1]){
        box(s*1.765,1.07,-.30,.07,.99,.78,warm);
        box(s*1.805,1.07,-.30,.024,.81,.60,pane);
        box(s*1.825,1.07,-.30,.035,.79,.04,warm);
        box(s*1.825,1.07,-.30,.035,.045,.59,warm);
        for(const z of [-.99,.95])beam([s*1.76,.37,z],[s*1.76,1.82,z*.58],.098,.10,wood);
      }
      roofGable(0,1.95,0,3.68,1.38,2.58,true);
      // A projecting arched attic window beneath the timbered gable.
      box(0,2.56,1.331,.115,1.14,.11,wood);
      for(const side of [-1,1])beam([side*1.30,1.99,1.328],[side*.37,2.66,1.328],.115,.105,wood);
      add('arch',0,2.13,1.399,.72,.82,.09,wood);add('arch',0,2.19,1.45,.55,.64,.022,lightPane);
      box(0,2.49,1.47,.043,.60,.025,warm);box(0,2.49,1.47,.55,.042,.025,warm);
      flowers(0,2.03,1.51,.79,7);
      for(const x of [-1.05,1.04]){
        windowBox(x,1.11,1.32,.62,.78);flowers(x,.565,1.43,.78,7);
        for(const s of [-1,1]) {
          box(x+s*.445,1.11,1.32,.15,.83,.07,sage);
          box(x+s*.445,.87,1.367,.16,.035,.026,'#778e7c');
        }
      }
      add('arch',0,.18,1.35,.80,1.42,.15,darkWood);add('arch',0,.19,1.432,.66,1.28,.038,'#93a38b');
      for(let k=-2;k<=2;k++)box(k*.11,.68,1.455,.015,.92,.014,'#809079');
      ball(.226,.74,1.485,.04,.04,.03,'#c3a36f');
      box(0,.11,1.55,1.18,.22,.50,'#c3ad91');box(0,.058,1.85,1.34,.116,.22,'#d0bda1');
      box(0,1.75,1.52,1.08,.105,.75,'#a08264',.16);
      for(const x of [-.48,.48])beam([x,1.34,1.36],[x,1.73,1.74],.065,.065,wood);
      box(1.03,2.83,-.46,.44,1.48,.46,'#c7ac8d');
      for(let k=0;k<6;k++)box(1.03,2.33+k*.235,-.46,.455,.023,.475,'#ab957f');
      box(1.03,3.57,-.46,.54,.16,.57,'#ccae90');box(1.03,3.66,-.46,.33,.025,.34,'#736255');
    }
    function archedWindow(x,z,w,h,door){
      const bottom=door?.18:.50;
      add('arch',x,bottom,z,w,h,.12,warm);
      add('arch',x,bottom+.07,z+.066,w-.15,h-.15,.03,door?'#81968a':'#7f9591');
      box(x,bottom+h*.61,z+.096,w-.11,.047,.036,warm);
      box(x,bottom+h*.45,z+.10,.045,h*.78,.03,warm);
      for(const s of [-1,1]){
        beam([x,bottom+h*.62,z+.10],[x+s*w*.24,bottom+h*.83,z+.10],.033,.032,warm);
        if(door)box(x+s*w*.19,bottom+h*.32,z+.096,w*.27,h*.30,.024,'#99a994');
      }
      box(x,bottom+.015,z+.02,w+.13,.09,.18,stone);
    }
    function gallery(){
      const w=3.80,d=2.36,f=d/2;
      box(0,.10,0,w+.17,.20,d+.2,stone);box(0,1.02,0,w,1.70,d,'#b3947b');
      const bricks=['#bf9279','#c0977c','#bb8b74','#c49c83','#b9937d'];
      for(let row=0;row<11;row++){
        const y=.235+row*.147,start=row%2?-.17:0;
        for(let xx=start;xx<w;xx+=.342){
          const left=Math.max(0,xx),right=Math.min(w,xx+.331);if(right<=left)continue;
          for(const s of [-1,1])box((left+right-w)/2,y,s*(f+.006),right-left,.136,.035,swatch(bricks));
        }
        for(let zz=start;zz<d;zz+=.342){
          const near=Math.max(0,zz),far=Math.min(d,zz+.331);if(far<=near)continue;
          for(const s of [-1,1])box(s*(w/2+.006),y,(near+far-d)/2,.034,.136,far-near,swatch(bricks));
        }
      }
      for(const x of [-1.22,1.22])archedWindow(x,f+.06,.83,1.16,false);
      archedWindow(0,f+.065,.97,1.53,true);
      for(const x of [-1.84,1.84])for(const z of [-1.13,1.13])for(let j=0;j<6;j++){
        box(x,.30+j*.275,z,.23+(j%2)*.055,.14,.21,'#cfb497');
      }
      box(0,1.85,0,w+.13,.14,d+.13,'#d6bda3');
      box(0,1.945,0,w+.35,.10,d+.37,'#957a6b');
      const rw=w+.42,rd=d+.43,rise=.79;
      add('hip',0,1.97,0,rw,rise,rd,'#b9867a');
      for(const side of [-1,1]){
        for(let i=-6;i<=6;i++){
          const x=i*rw/13.5;
          const terminal=Math.abs(x)>rw*.28 ? (rw*.5-Math.abs(x))/(rw*.22):1;
          beam([x,1.975,side*rd*.5],[x,1.975+rise*terminal,side*rd*.5*(1-terminal)],.026,.028,'#a27770');
        }
        for(const s of [-1,1])beam([s*rw/2,1.986,side*rd/2],[s*rw*.28,1.986+rise,0],.045,.048,'#a47d70');
      }
      // Dormer and real easel with a tiny abstract landscape canvas.
      box(-.03,2.49,.67,.70,.49,.52,'#d2b39a');add('gable',-.03,2.715,.67,.80,.27,.62,'#c99f88');
      for(const s of [-1,1])box(-.03+s*.212,2.83,.66,.51,.06,.72,'#a47d70',0,0,-s*.61);
      windowBox(-.03,2.49,.95,.37,.33);
      box(0,.10,f+.26,1.23,.16,.50,'#ccb79d');
      const ex=1.64,ez=1.65;
      beam([ex-.19,.012,ez+.14],[ex-.04,1.04,ez-.035],.055,.055,wood);
      beam([ex+.19,.012,ez+.14],[ex+.04,1.04,ez-.035],.055,.055,wood);
      beam([ex,.01,ez-.36],[ex,.86,ez-.02],.05,.055,darkWood);
      box(ex,.62,ez,.48,.60,.064,wood,-.13);
      box(ex,.62,ez+.044,.407,.523,.019,'#e8d9bc',-.13);
      box(ex,.64,ez+.061,.338,.33,.013,'#a1b6af',-.13);
      ball(ex-.10,.69,ez+.073,.035,.035,.009,'#e3d2a4');
      ball(ex-.043,.56,ez+.071,.125,.068,.01,'#929d7b',0,0,.23);
      ball(ex+.033,.51,ez+.081,.132,.054,.012,'#b2ab82',0,0,-.18);
      box(ex,.335,ez+.07,.58,.055,.12,'#ad9070');potplant(-1.84,0,1.49,.77);
    }
    function tower(){
      const w=3.26,d=2.43;
      const floor=(y,ww,hh,dd,col)=>add('roundFloor',0,y,0,ww,hh,dd,col);
      floor(.09,w+.38,.18,d+.39,'#c7bda7');floor(.21,w+.22,.13,d+.23,'#ddd2b7');
      for(let j=0;j<3;j++){
        const y=.29+j*.98;
        floor(y+.44,w,.89,d,'#748e8f');
        floor(y+.095,w+.035,.19,d+.035,'#a6af99');
        const front=d/2+.015;
        // Ribbon glazing wraps all four faces; the rounded corners remain continuous.
        for(const s of [-1,1]){
          for(let k=-2;k<=2;k++){
            const xx=k*.535;
            box(xx,y+.48,s*front,.506,.52,.025,swatch(['#91a8a7','#98aeab','#889e9e','#a3b2aa']));
            if(k%2===0)box(xx-.142,y+.50,s*(front+.017),.072,.46,.012,'#a7bbb6');
            box(xx+.262,y+.48,s*(front+.027),.035,.60,.047,'#c6c7b0');
          }
          for(let k=-1;k<=1;k++){
            box(s*(w/2+.014),y+.48,k*.60,.028,.52,.565,swatch(['#8d9f9e','#93a8a5','#99aba9']));
            box(s*(w/2+.03),y+.48,k*.60+.29,.045,.62,.04,'#bdc1aa');
          }
        }
        floor(y+.83,w+.15,.13,d+.15,'#d9d1b4');floor(y+.93,w+.25,.09,d+.25,'#b6b8a1');
      }
      box(0,.58,d*.5+.055,.70,.69,.09,'#778e88');
      for(const x of [-.157,.157])box(x,.57,d*.5+.113,.277,.61,.025,'#a3b4ae');
      box(0,.61,d*.5+.129,.031,.68,.031,'#ccd0ba');
      box(0,.96,d*.5+.17,.98,.066,.49,'#cdd0b9');
      box(0,.067,d*.5+.35,1.22,.12,.48,'#c7bca7');
      floor(3.275,w+.17,.13,d+.17,'#a5ac95');floor(3.38,w-.10,.095,d-.10,'#d3cbb1');
      add('roundFloor',-.29,3.60,-.15,1.65,.42,1.17,'#b7bdab');
      add('roundFloor',-.29,3.83,-.15,1.81,.09,1.31,'#d7d3bc');
      for(let k=0;k<7;k++)box(-.87+k*.18,3.60,.447,.08,.18,.036,'#84978d');
      // Roof guardrails, navigation beacon, antenna boom and an angled dish.
      for(const s of [-1,1]){
        for(const k of [-1,0,1])tube(k*1.32,3.58,s*.91,.021,.31,.021,'#9ca99a');
        box(0,3.73,s*.91,2.69,.034,.034,'#b8c0aa');
        box(0,3.62,s*.91,2.69,.022,.023,'#b8c0aa');
      }
      for(const x of [-1.31,1.31])box(x,3.731,0,.034,.034,1.82,'#b8c0aa');
      tube(.56,3.92,-.28,.034,.96,.034,charcoal);
      ball(.56,4.42,-.28,.060,.060,.060,'#c39b79');
      for(const yy of [4.04,4.25]){
        box(.56,yy,-.28,.72,.022,.025,'#91a19a');
        for(const xx of [.29,.56,.83])box(xx,yy,-.28,.017,.018,.25,'#aab3a4');
      }
      tube(-.94,4.02,.08,.019,.34,.019,'#8c978b');
      ball(-.94,4.14,.08,.21,.060,.23,'#e2d5b4',.69,0,-.24);
      potplant(1.26,3.44,-.52,.49);potplant(-1.44,.02,1.35,.57);
    }
    function finish(index){
      const root=new T.Group();
      root.name=['','Project Cabin','Research Gallery','Career Tower'][index];root.userData.building=index;
      const material=new T.MeshStandardMaterial({color:0xffffff,roughness:.88,metalness:0});
      const color=new T.Color();
      for(const [type,list] of batches){
        const mesh=new T.InstancedMesh(geom(type),material,list.length);
        list.forEach(([matrix,hex],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.set(hex));});
        mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
        mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.building=index;root.add(mesh);
      }
      return root;
    }
    return {cabin,gallery,tower,finish};
  }
  window.makeBuilding=function makeBuilding(index){
    const T=window.THREE;
    if(!T || ![1,2,3].includes(index))return null;
    const builder=architecture(T);
    [builder.cabin,builder.gallery,builder.tower][index-1]();
    return builder.finish(index);
  };
})();
