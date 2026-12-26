/* A camera-space highlight for the three objects on display in the cabin.
   Render once after the room's regular color pass. */
(() => {
  'use strict';

  window.makeCabinOutline = function makeCabinOutline(renderer, scene, camera, exhibitGroups) {
    const T = window.THREE;
    const channels = [0xff0000, 0x00ff00, 0x0000ff];
    const groupChannels = new Map();
    const idChannels = new Map();
    const entries = exhibitGroups instanceof Map
      ? Array.from(exhibitGroups, ([id, group]) => ({ id, group }))
      : Array.from(exhibitGroups);
    entries.slice(0, 3).forEach((entry, channel) => {
      const group = entry.group || entry;
      const id = entry.group ? entry.id : (group.userData.item ?? channel);
      group.traverse(object => groupChannels.set(object, channel));
      idChannels.set(id, channel);
    });

    const hasDepth = renderer.capabilities.isWebGL2 || renderer.extensions.has('WEBGL_depth_texture');
    const mask = new T.WebGLRenderTarget(1, 1, {
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
      generateMipmaps: false,
      depthBuffer: true,
      stencilBuffer: false
    });
    mask.texture.name = 'Visible cabin exhibit IDs';
    if (hasDepth) mask.depthTexture = new T.DepthTexture(1, 1, T.UnsignedShortType);

    const materialVariants = new Map();
    function idMaterial(original, channel) {
      let variants = materialVariants.get(original);
      if (!variants) materialVariants.set(original, variants = new Map());
      if (variants.has(channel)) return variants.get(channel);

      const cutout = original.alphaTest > 0 || original.transparent;
      const result = new T.MeshBasicMaterial({
        color: channel < 0 ? 0x000000 : channels[channel],
        side: original.side,
        map: cutout ? original.map : null,
        alphaMap: cutout ? original.alphaMap : null,
        opacity: original.opacity,
        alphaTest: original.alphaTest || (cutout ? .45 : 0),
        depthTest: original.depthTest,
        polygonOffset: original.polygonOffset,
        polygonOffsetFactor: original.polygonOffsetFactor,
        polygonOffsetUnits: original.polygonOffsetUnits,
        fog: false,
        toneMapped: false
      });
      result.visible = original.visible;
      // Keep alpha-tested holes, but never let the source texture or instance
      // color alter the IDs in RGB. The borrowed texture stays with its owner.
      result.onBeforeCompile = program => {
        program.fragmentShader = program.fragmentShader.replace(
          '#include <alphatest_fragment>',
          '#include <alphatest_fragment>\n diffuseColor.rgb = diffuse;'
        );
      };
      variants.set(channel, result);
      return result;
    }

    const surfaces = [];
    scene.traverse(object => {
      if (!object.isMesh) return;
      const original = object.material;
      const channel = groupChannels.get(object) ?? -1;
      const replacement = Array.isArray(original)
        ? original.map(m => idMaterial(m, channel))
        : idMaterial(original, channel);
      surfaces.push({
        object, original, replacement,
        worldMatrix: new T.Matrix4(), visible: null
      });
    });

    const uniforms = {
      ids: { value: mask.texture },
      pixel: { value: new T.Vector2() },
      focusChannel: { value: new T.Vector3() },
      pulse: { value: 0 },
      lightInk: { value: new T.Color('#fff1c8') },
      darkInk: { value: new T.Color('#697458') },
      focusInk: { value: new T.Color('#ffe5a3') }
    };
    if (hasDepth) uniforms.depthImage = { value: mask.depthTexture };
    const ink = new T.ShaderMaterial({
      uniforms,
      defines: hasDepth ? { HAS_SCENE_DEPTH: 1 } : {},
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      vertexShader: `
        varying vec2 texCoord;
        void main() {
          texCoord = position.xy * 0.5 + 0.5;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }`,
      fragmentShader: `
        varying vec2 texCoord;
        uniform sampler2D ids;
        uniform vec2 pixel;
        uniform vec3 focusChannel, lightInk, darkInk, focusInk;
        uniform float pulse;
        #ifdef HAS_SCENE_DEPTH
          uniform sampler2D depthImage;
        #endif

        vec3 sampleIDs(vec2 offset, float surfaceDepth) {
          vec2 p = texCoord + offset * pixel;
          vec3 id = texture2D(ids, p).rgb;
          #ifdef HAS_SCENE_DEPTH
            // Do not draw a line across a piece of furniture in front of
            // the object. The small bias allows a contact edge at the floor.
            id *= step(texture2D(depthImage, p).r, surfaceDepth + 0.0008);
          #endif
          return id;
        }

        vec3 dilateIDs(float r, float depth) {
          vec3 v = max(sampleIDs(vec2(r, 0.0), depth), sampleIDs(vec2(-r, 0.0), depth));
          v = max(v, max(sampleIDs(vec2(0.0, r), depth), sampleIDs(vec2(0.0, -r), depth)));
          float d = r * 0.707107;
          v = max(v, max(sampleIDs(vec2(d, d), depth), sampleIDs(vec2(-d, -d), depth)));
          return max(v, max(sampleIDs(vec2(d, -d), depth), sampleIDs(vec2(-d, d), depth)));
        }

        void main() {
          vec3 inside = texture2D(ids, texCoord).rgb;
          float exterior = 1.0 - max(inside.r, max(inside.g, inside.b));
          if (exterior < 0.015) discard;
          float surfaceDepth = 1.0;
          #ifdef HAS_SCENE_DEPTH
            surfaceDepth = texture2D(depthImage, texCoord).r;
          #endif
          vec3 keyline = dilateIDs(2.2 + 0.55 * pulse, surfaceDepth);
          float outer = max(keyline.r, max(keyline.g, keyline.b));
          if (outer < 0.015) discard;
          float selected = clamp(dot(keyline, focusChannel), 0.0, 1.0);
          vec3 stroke = dilateIDs(1.12 + 0.36 * pulse + 0.46 * selected, surfaceDepth);
          float inner = max(stroke.r, max(stroke.g, stroke.b));
          vec3 color = mix(darkInk, mix(lightInk, focusInk, selected), inner);
          float alpha = exterior * outer * mix(0.53, 0.89, inner)
                      * (0.81 + 0.19 * pulse);
          gl_FragColor = vec4(color, mix(alpha, exterior * outer * 0.98, selected));
          #include <colorspace_fragment>
        }`
    });
    // A single clipped triangle covers the viewport without a diagonal seam.
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0], 3));
    const composite = new T.Scene();
    const fullscreen = new T.Mesh(geometry, ink);
    fullscreen.frustumCulled = false;
    composite.add(fullscreen);
    const ortho = new T.Camera();

    const projection = new T.Matrix4();
    const cameraWorld = new T.Matrix4();
    const bufferSize = new T.Vector2();
    const clr = new T.Color();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let dirty = true;
    let disposed = false;

    function updateMask() {
      // The regular pass has already updated matrixWorld. A static room reuses
      // its depth and ID image between pulse frames and focus changes.
      renderer.getDrawingBufferSize(bufferSize);
      if (mask.width !== bufferSize.x || mask.height !== bufferSize.y) {
        mask.setSize(bufferSize.x, bufferSize.y);
        dirty = true;
      }
      if (!cameraWorld.equals(camera.matrixWorld) || !projection.equals(camera.projectionMatrix)) {
        cameraWorld.copy(camera.matrixWorld);
        projection.copy(camera.projectionMatrix);
        dirty = true;
      }
      for (const entry of surfaces) {
        let ancestor = entry.object;
        while (ancestor && ancestor.visible) ancestor = ancestor.parent;
        const visible = !ancestor;
        if (entry.visible !== visible || !entry.worldMatrix.equals(entry.object.matrixWorld)) {
          entry.visible = visible;
          entry.worldMatrix.copy(entry.object.matrixWorld);
          dirty = true;
        }
      }
      if (!dirty || !bufferSize.x || !bufferSize.y) return;
      const oldTarget = renderer.getRenderTarget();
      const oldFace = renderer.getActiveCubeFace();
      const oldLevel = renderer.getActiveMipmapLevel();
      const oldAlpha = renderer.getClearAlpha();
      renderer.getClearColor(clr);
      const background = scene.background;
      const override = scene.overrideMaterial;
      const oldAuto = renderer.autoClear;
      const autoShadow = renderer.shadowMap.autoUpdate;
      const shadowDirty = renderer.shadowMap.needsUpdate;
      try {
        for (const {object, replacement} of surfaces) object.material = replacement;
        scene.background = null;
        scene.overrideMaterial = null;
        renderer.shadowMap.autoUpdate = false;
        renderer.shadowMap.needsUpdate = false;
        renderer.autoClear = false;
        renderer.setRenderTarget(mask);
        renderer.setClearColor(0x000000, 0);
        renderer.clear(true, true, false);
        renderer.render(scene, camera);
        dirty = false;
      } finally {
        for (const {object, original} of surfaces) object.material = original;
        scene.background = background;
        scene.overrideMaterial = override;
        renderer.autoClear = oldAuto;
        renderer.shadowMap.autoUpdate = autoShadow;
        renderer.shadowMap.needsUpdate = shadowDirty;
        renderer.setClearColor(clr, oldAlpha);
        renderer.setRenderTarget(oldTarget, oldFace, oldLevel);
      }
    }

    function render(timeSeconds, hoveredId) {
      if (disposed || !surfaces.length) return;
      updateMask();
      if (!bufferSize.x || !bufferSize.y) return;
      const dpr = renderer.getPixelRatio();
      uniforms.pixel.value.set(dpr / mask.width, dpr / mask.height);
      uniforms.pulse.value = reduce.matches ? .55 : .5 + .5 * Math.sin(timeSeconds * 2.45);
      const channel = idChannels.get(hoveredId);
      uniforms.focusChannel.value.set(Number(channel === 0), Number(channel === 1), Number(channel === 2));
      const oldAuto = renderer.autoClear;
      try {
        renderer.autoClear = false;
        renderer.render(composite, ortho);
      } finally {
        renderer.autoClear = oldAuto;
      }
    }

    function dispose() {
      if (disposed) return;
      disposed = true;
      mask.dispose();
      ink.dispose();
      geometry.dispose();
      for (const variants of materialVariants.values()) for (const m of variants.values()) m.dispose();
      materialVariants.clear();
      surfaces.length = 0;
    }
    return { render, dispose };
  };
})();
