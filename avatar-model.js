/* Read the textured mesh primitives from the raised-arm portrait GLB.
   Its supplied viewer uses unlit sRGB textures, glTF UVs and a masked front. */
(() => {
  'use strict';
  const dir='assets/avatar/';
  async function loadMesh(signal,url=dir+'raised-arm.glb.gz'){
    const T=window.THREE;
    const response=await fetch(url,{signal});
    if(!response.ok)throw new Error('人物模型未能加载');
    let buffer=await response.arrayBuffer();
    if(new Uint8Array(buffer,0,2)[0]===0x1f){
      buffer=await new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    }
    signal?.throwIfAborted();
    const data=new DataView(buffer);
    if(data.getUint32(0,true)!==0x46546c67||data.getUint32(4,true)!==2)throw new Error('人物模型格式错误');
    const jsonLen=data.getUint32(12,true);
    const spec=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,jsonLen)));
    const bin=20+jsonLen+8;
    const types={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
    const widths={SCALAR:1,VEC2:2,VEC3:3};
    function attribute(index){
      const a=spec.accessors[index],view=spec.bufferViews[a.bufferView],Type=types[a.componentType];
      const components=widths[a.type];
      const offset=bin+(view.byteOffset||0)+(a.byteOffset||0);
      const stride=view.byteStride?view.byteStride/Type.BYTES_PER_ELEMENT:components;
      let values=new Type(buffer,offset,(a.count-1)*stride+components);
      if(stride!==components){
        const packed=new Type(a.count*components);
        for(let i=0;i<a.count;i++)packed.set(values.subarray(i*stride,i*stride+components),i*components);
        values=packed;
      }
      return new T.BufferAttribute(values,components,!!a.normalized);
    }
    const textures=[];
    const group=new T.Group();
    group.name='抬臂 · 八视图';
    try{
      for(const definition of spec.textures){
        const image=spec.images[definition.source],view=spec.bufferViews[image.bufferView];
        const bytes=new Uint8Array(buffer,bin+(view.byteOffset||0),view.byteLength);
        const url=URL.createObjectURL(new Blob([bytes],{type:image.mimeType}));
        try{
          const texture=await new T.TextureLoader().loadAsync(url);
          texture.flipY=false;texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
          textures.push(texture);
          signal?.throwIfAborted();
        }finally{URL.revokeObjectURL(url);}
      }
      for(const primitive of spec.meshes[0].primitives){
        const attrs=primitive.attributes,geom=new T.BufferGeometry();
        geom.setAttribute('position',attribute(attrs.POSITION));
        geom.setAttribute('normal',attribute(attrs.NORMAL));geom.setAttribute('uv',attribute(attrs.TEXCOORD_0));
        geom.setIndex(attribute(primitive.indices));
        const mat=spec.materials[primitive.material];
        const material=new T.MeshBasicMaterial({name:mat.name,map:textures[mat.pbrMetallicRoughness.baseColorTexture.index],
          side:mat.doubleSided?T.DoubleSide:T.FrontSide,alphaTest:mat.alphaMode==='MASK'?(mat.alphaCutoff??.5):0,
          toneMapped:false,fog:false});
        group.add(new T.Mesh(geom,material));
      }
      return group;
    }catch(error){
      for(const child of group.children){child.geometry.dispose();child.material.dispose();}
      for(const tex of textures)tex.dispose();
      throw error;
    }
  }
  window.loadRaisedArmModel=loadMesh;

  // Play the same extracted dance on devices that use the illustrated map.
  window.makeActor=function makeActor(canvas){
    const image=document.createElement('img');
    image.className='portrait-fallback on-bike';image.alt='';image.hidden=true;
    image.src=dir+'riding.webp';canvas.after(image);
    canvas.style.objectFit='contain';canvas.style.objectPosition='center bottom';
    const frames=window.makeDanceFrames(canvas);
    let mode='dance',paused=false,visible=true,time=0,last=0,frame=0;
    function draw(now){
      frame=0;
      if(mode!=='dance'||paused||!visible||document.hidden){last=0;return;}
      if(last)time+=(now-last)/1000;
      last=now;frames.paint(time);frame=requestAnimationFrame(draw);
    }
    function refresh(){cancelAnimationFrame(frame);last=0;frame=requestAnimationFrame(draw);}
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh();});
    observer.observe(canvas.parentElement);
    document.addEventListener('visibilitychange',refresh);
    frames.paint(0);refresh();
    return {
      setMode(next){
        if(mode===next)return;
        mode=next;time=0;
        canvas.style.visibility=mode==='dance'?'visible':'hidden';image.hidden=mode!=='ride';
        if(mode==='dance')frames.paint(0);
        refresh();
      },
      setPaused(value){paused=value;refresh();},
      destroy(){cancelAnimationFrame(frame);observer.disconnect();document.removeEventListener('visibilitychange',refresh);frames.dispose();image.remove();}
    };
  };
})();
