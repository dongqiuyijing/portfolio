/* The photographed cycling pose is the rest shape for this separate articulated
   model. Coordinates in the profile tables refer to the supplied 1536×1024 image. */
(() => {
  'use strict';
  window.makeCyclingRider = function makeCyclingRider(onReady, onError) {
    const T=window.THREE, rider=new T.Group();
    rider.name='双辫骑行人物';
    const vec=(x,y,z)=>new T.Vector3(x,y,z);
    const mix=T.MathUtils.lerp, clamp=T.MathUtils.clamp;
    const seat={x:-.31,y:1.215},k=.00254;
    const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false,fog:false});
    const bodies=[];
    let disposed=false;
    // Padding in the UV atlas extends the nearest body pixel into concealed areas.
    // A cropped sleeve consequently retains its original cloth texture on its sides.
    const texture=new T.TextureLoader().load('assets/rider/rider-surface.webp',()=>{
      if(!disposed)onReady?.(rider);
    },undefined,error=>{if(!disposed)onError?.(error);});
    texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;mat.map=texture;
    const projectBody=(u,v,z)=>vec(seat.x+(u-463)*k+z*.10,seat.y+(524-v)*k+z*.10,z);
    function rows(lines){
      return lines.map(([y,left,right,depth])=>[left,y,right,y,depth]);
    }
    // Curved, closed elliptical sections. Opposing sides have their own vertices
    // and depth; these same meshes can be viewed from every azimuth.
    function surface(name,sections,map,zCenter,options={}){
      const ringSize=32,substeps=3,pos=[],uv=[],color=[],indices=[],weights=[],skinIds=[];
      const end=sections.length-1;
      function interpolate(a,b,c,d,t){
        const m1=(c-a)*.5,m2=(d-b)*.5,tt=t*t,ttt=tt*t;
        return (2*ttt-3*tt+1)*b+(ttt-2*tt+t)*m1+(-2*ttt+3*tt)*c+(ttt-tt)*m2;
      }
      for(let row=0;row<=end*substeps;row++) {
        const key=Math.min(end-1,Math.floor(row/substeps)),t=row/substeps-key;
        const r=sections[key].map((b,j)=>interpolate(sections[Math.max(0,key-1)][j],b,sections[key+1][j],sections[Math.min(end,key+2)][j],t));
        const fraction=row/(end*substeps),midZ=zCenter(fraction);
        for(let j=0;j<=ringSize;j++) {
          const theta=j*Math.PI*2/ringSize,s=Math.sin(theta),a=(Math.cos(theta)+1)/2;
          const u=mix(r[0],r[2],a),v=mix(r[1],r[3],a);
          const p=map(u,v,midZ+s*Math.max(.002,r[4]),fraction,theta);
          pos.push(p.x,p.y,p.z);
          const inside=mix(.988,.959,Math.abs(Math.cos(theta)));
          let tu=mix((r[0]+r[2])/2,u,inside),tv=mix((r[1]+r[3])/2,v,inside);
          if(options.sample)[tu,tv]=options.sample(tu,tv,fraction,theta,r);
          const column=options.fabric || options.hair ? 1 : 0;
          if(options.head){
            uv.push((.5+959*j/ringSize)/960,1-(882.5+255*clamp((v-17)/165,0,1))/1140);
          }else{
            uv.push((column+clamp((tu-396)/480,.001,.999))*.5,1-clamp(tv-16,.5,881.5)/1140);
          }
          const tone=.945+.055*s;color.push(tone,tone,tone);
          if(options.weight){const w=options.weight(fraction);weights.push(1-w,w,0,0);skinIds.push(0,1,0,0);}
          if(row && j){
            const d=row*(ringSize+1)+j,c=d-1,b=d-ringSize-1,a0=b-1;
            indices.push(a0,b,d,a0,d,c);
          }
        }
      }
      for(const n of [0,end*substeps]) {
        const offset=n*(ringSize+1);
        for(let j=1;j<ringSize-1;j++){
          if(n)indices.push(offset,offset+j+1,offset+j);
          else indices.push(offset,offset+j,offset+j+1);
        }
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
      geo.setIndex(indices);geo.computeVertexNormals();
      let object;
      if(options.weight) {
        geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(skinIds,4));
        geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
        object=new T.SkinnedMesh(geo,mat);object.frustumCulled=false;
      }else object=new T.Mesh(geo,mat);
      object.name=name;rider.add(object);return object;
    }
    const zero=()=>0;
    surface('针织上衣与腰绒',rows([
      [191,550,601,.071],[198,526,609,.095],[211,510,624,.137],[233,501,636,.164],
      [260,487,636,.167],[281,483,619,.153],[309,475,596,.139],[335,464,581,.136],
      [352,456,574,.134],[370,448,565,.139],[381,426,561,.154],[392,410,567,.172],
      [406,407,574,.183],[419,411,563,.168],[426,432,551,.135]
    ]),projectBody,zero);
    surface('颈部',rows([
      [153,556,626,.053],[164,553,624,.070],[183,552,616,.075],
      [199,547,608,.080],[215,538,607,.061],[229,555,601,.024]
    ]),projectBody,()=>.006,{
      sample:(u,v,f,theta)=>[578+14*Math.cos(theta),177+16*f]
    });
    // The source head profile includes the projecting nose, rounded jaw and fringe.
    // The thick crown and two loose tied ends remain distinct even from the rear.
    // The head atlas uses the riding portrait on the near side and registered
    // front-oblique and rear photographs of this same character around the skull.
    surface('面庞与编发',rows([
      [17,573,586,.020],[20,557,602,.062],[27,546,618,.104],[39,533,634,.132],
      [57,520,646,.152],[78,509,654,.164],[96,503,658,.168],[112,499,658,.164],
      [124,498,662,.152],[134,500,663,.146],[145,507,658,.135],[155,516,655,.119],
      [166,531,649,.105],[173,546,642,.089],[179,564,624,.053],[182,579,615,.026]
    ]),projectBody,()=>.010,{head:true});
    surface('近侧双辫发尾',rows([
      [144,515,542,.035],[154,502,546,.055],[164,489,543,.067],[173,470,530,.059],
      [184,466,522,.048],[195,458,514,.032],[204,458,495,.016],[211,465,479,.003]
    ]),projectBody,()=>.107,{hair:true});
    surface('远侧双辫发尾',rows([
      [147,607,627,.030],[161,607,628,.039],[175,611,635,.044],
      [188,613,639,.039],[201,612,636,.023],[208,621,630,.006]
    ]),projectBody,()=>-.104,{hair:true});

    // Transfer an image cross-section into the anatomical plane between two
    // measured 3D targets. Positive X is the front wheel; +Z is the near grip.
    function frameMap(u,v,start,end,a,b,width=k) {
      const sx=end[0]-start[0],sy=start[1]-end[1],sourceLen=Math.hypot(sx,sy);
      const x=u-start[0],y=start[1]-v,along=(x*sx+y*sy)/(sourceLen*sourceLen);
      const across=(-x*sy+y*sx)/sourceLen*width;
      const dx=b.x-a.x,dy=b.y-a.y,worldLen=Math.hypot(dx,dy);
      return vec(a.x+dx*along-dy/worldLen*across,a.y+dy*along+dx/worldLen*across,mix(a.z,b.z,along));
    }
    function arm(near) {
      const nearZ=near?1:-1;
      const shoulder=near?[528,220]:[625,230], hand=near?[693,423]:[853,406];
      const target=vec(.376,1.324,nearZ*.226);
      const origin=projectBody(...shoulder,nearZ*.127);
      const map=(u,v,z)=>{
        const p=frameMap(u,v,shoulder,hand,origin,target);
        p.z+=z;return p;
      };
      const sleeve=near?[
        [502,224,527,201,.044],[494,239,544,204,.073],[493,251,554,214,.085],
        [504,278,568,237,.087],[516,296,577,255,.081],[533,315,583,277,.073],
        [547,331,598,292,.074],[555,348,610,313,.070],[571,361,623,332,.061],
        [600,391,648,366,.054],[626,410,662,383,.053],[650,426,674,398,.045],[666,430,681,402,.034]
      ]:[
        [605,225,625,217,.039],[603,246,639,223,.067],[615,269,653,237,.071],
        [631,288,669,254,.069],[654,311,688,280,.058],[678,334,710,301,.059],
        [706,352,738,320,.057],[740,372,766,337,.054],[768,389,796,355,.051],
        [805,414,825,382,.043],[817,415,834,387,.034]
      ];
      surface(near?'近侧衣袖':'远侧衣袖',sleeve,map,zero);
      const palm=near?[
        [660,425,673,402,.036],[669,432,680,397,.041],[680,437,694,393,.045],
        [693,439,705,392,.043],[705,438,714,397,.037],[714,434,721,400,.026],[721,428,723,410,.010]
      ]:[
        [814,409,822,390,.033],[823,419,837,386,.043],[834,422,849,385,.046],
        [845,423,859,385,.040],[854,419,867,387,.031],[865,413,873,396,.020],[870,408,874,399,.008]
      ];
      // Fingertips curl across the camera-facing half of each rubber grip.
      surface(near?'握右把的近手':'握左把的远手',palm,map,()=>.009);
    }
    arm(false);arm(true);
    surface('坐姿裤腰与臀部',rows([
      [391,421,548,.125],[399,415,558,.156],[407,409,563,.181],
      [421,403,563,.194],[440,398,568,.203],[465,397,567,.209],
      [487,400,560,.206],[502,406,544,.198],[517,420,521,.170],[524,446,489,.088]
    ]),projectBody,()=>-.009);
    const thighLen=.49,shinLen=.605,crankX=-.121,crankY=.46,crankR=.17;
    const kneeAt=(hip,ankle)=>{
      const dx=ankle.x-hip.x,dy=ankle.y-hip.y,len=Math.hypot(dx,dy);
      const along=(thighLen*thighLen-shinLen*shinLen+len*len)/(2*len);
      const out=Math.sqrt(Math.max(0,thighLen*thighLen-along*along));
      return vec(hip.x+(dx*along-dy*out)/len,hip.y+(dy*along+dx*out)/len,hip.z);
    };
    const feet=[];
    function leg(near) {
      const sign=near?1:-1,z=sign*.13;
      const hip=vec(-.324,1.326,z);
      const ankle=vec(crankX-.068,crankY+sign*crankR+.111,z);
      const knee=kneeAt(hip,ankle);
      const srch=near?[459,466]:[475,478], srck=near?[619,507]:[660,598], srca=near?[552,707]:[682,849];
      const bands=near?[
        [442,425,411,485,.115],[467,416,405,507,.130],[495,420,424,518,.141],
        [533,427,451,538,.144],[565,435,483,554,.148],[595,447,509,565,.151],
        [630,453,529,565,.155],[653,465,542,565,.158],[668,485,544,571,.157],
        [675,508,536,585,.151],[678,538,525,603,.145],[669,577,510,624,.142],
        [653,611,493,644,.140],[631,644,491,662,.136],[611,668,494,680,.130],
        [597,687,499,696,.117],[587,699,505,707,.104],[576,707,514,713,.085]
      ]:[
        [467,437,430,497,.102],[514,447,443,533,.113],[554,466,465,555,.125],
        [602,482,490,566,.129],[641,511,512,584,.136],[661,541,532,607,.139],
        [681,564,559,621,.139],[692,596,569,641,.139],[699,631,574,667,.140],
        [706,671,582,713,.139],[712,706,595,741,.135],[721,751,606,778,.137],
        [725,783,614,806,.132],[724,806,624,832,.122],[720,829,636,848,.106],
        [714,838,646,854,.092]
      ];
      const mid=near?.46:.45;
      const map=(u,v,depth,f)=>{
        const high=frameMap(u,v,srch,srck,hip,knee);
        const low=frameMap(u,v,srck,srca,knee,ankle);
        const blend=T.MathUtils.smoothstep(f,mid-.12,mid+.12);
        high.lerp(low,blend);high.z+=depth;return high;
      };
      const trouser=surface(near?'近侧阔腿裤':'远侧阔腿裤',bands,map,zero,{
        fabric:true,weight:f=>T.MathUtils.smoothstep(f,mid-.12,mid+.12)
      });
      const thigh=new T.Bone(),shin=new T.Bone();
      thigh.name=near?'近侧大腿':'远侧大腿';shin.name=near?'近侧小腿':'远侧小腿';
      thigh.position.copy(hip);shin.position.copy(knee);rider.add(thigh,shin);
      thigh.updateMatrixWorld();shin.updateMatrixWorld();
      const skeleton=new T.Skeleton([thigh,shin]);
      trouser.bind(skeleton,new T.Matrix4());bodies.push(skeleton);
      const shoeRows=near?[
        [702,539,574,.045],[707,522,582,.065],[713,513,594,.076],
        [721,508,607,.083],[729,505,622,.084],[739,503,639,.081],
        [746,506,643,.076],[752,533,640,.058],[756,571,626,.029]
      ]:[
        [839,670,702,.044],[845,655,709,.064],[852,646,716,.075],
        [859,640,729,.080],[869,631,747,.084],[877,626,757,.083],
        [885,628,766,.075],[891,654,759,.057],[895,676,739,.028]
      ];
      const shoe=surface(near?'近侧白球鞋':'远侧白球鞋',rows(shoeRows),(u,v,depth)=>
        vec((u-srca[0])*.00247,(srca[1]-v)*.00230,depth),zero);
      shoe.position.copy(ankle);
      const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
      const restThigh=angle(hip,knee),restShin=angle(knee,ankle);
      feet.push(time=>{
        const phase=-3.1*time+(near?0:Math.PI);
        const pedalX=crankX+crankR*Math.cos(phase),pedalY=crankY+crankR*Math.sin(phase);
        const tilt=.065*Math.cos(phase);
        const dx=.068,dy=-.111;
        const movingAnkle=vec(pedalX-(dx*Math.cos(tilt)-dy*Math.sin(tilt)),pedalY-(dx*Math.sin(tilt)+dy*Math.cos(tilt)),z);
        const movingKnee=kneeAt(hip,movingAnkle);
        thigh.rotation.z=angle(hip,movingKnee)-restThigh;
        shin.position.copy(movingKnee);shin.rotation.z=angle(movingKnee,movingAnkle)-restShin;
        shoe.position.copy(movingAnkle);shoe.rotation.z=tilt;
      });
    }
    leg(false);leg(true);
    rider.userData.updatePedals=time=>{for(const update of feet)update(time);};
    rider.userData.dispose=()=>{disposed=true;for(const skeleton of bodies)skeleton.dispose();};
    rider.userData.updatePedals(0);
    return rider;
  };
})();
