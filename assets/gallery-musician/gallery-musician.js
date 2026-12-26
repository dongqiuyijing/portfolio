(() => {
  'use strict';
  const assetBase = new URL('.', document.currentScript.src);
  const width = 680, height = 788;
  const lastPose = 24;

  function image(name) {
    return new Promise((resolve, reject) => {
      const value = new Image();
      value.onload = () => resolve(value);
      value.onerror = () => reject(new Error('Cannot load gallery musician ' + name));
      value.src = new URL(name, assetBase).href;
    });
  }

  function patch(ctx, atlas, frame, cols, w, h, x, y) {
    ctx.clearRect(x, y, w, h);
    ctx.drawImage(atlas, (frame % cols) * w, Math.floor(frame / cols) * h, w, h, x, y, w, h);
  }

  // The four takes have different timing. These small offsets (in source pixels)
  // distribute isolated jumps across nearby poses without retiming the face.
  // Frame numbers in the tracks start at 1, as in the review sheets.
  const hairTracks = [
    { // looking left
      back: {6:2, 7:-2, 8:-3, 9:-3, 10:2, 11:-3},
      crown: {18:-1, 19:-2, 20:-4, 21:-5, 22:2, 23:1},
      tail: {19:-1, 20:-3, 21:-5, 22:1, 23:1},
      wisp: {16:15, 17:18}
    },
    { // returning from left
      back: {18:-3, 19:-2, 20:-4, 21:-5, 22:6, 23:3},
      crown: {6:1, 7:2, 8:-5, 9:-2},
      tail: {6:1, 7:1, 8:-4, 9:-2, 10:1},
      wisp: {12:11, 13:14}
    },
    { // looking right
      back: {5:-1, 6:-2, 8:3, 9:1, 18:1, 19:2, 20:6, 21:7, 22:-4, 23:-3, 24:-1},
      braid: {17:16, 18:19}
    },
    { // returning from right
      back: {5:-3, 6:-5, 7:-3, 8:5, 9:3, 10:1, 20:1, 21:3, 22:-1, 23:-1},
      braid: {10:9, 11:12}
    }
  ];

  function ease(low, high, value) {
    const t = Math.max(0, Math.min(1, (value - low) / (high - low)));
    return t * t * (3 - 2 * t);
  }

  function hairMotion(sheets) {
    const w = 365, h = 280;
    let buffer, disabled = false;
    // Only read from an isolated canvas on a head change. Never read the
    // live scene, and never feed a previous correction back into the next.
    function read(sheet, n, x, y, width, height) {
      if (!buffer) {
        const layer = document.createElement('canvas');
        layer.width = w;
        layer.height = h;
        buffer = layer.getContext('2d', {willReadFrequently:true});
      }
      const sx = (n - 1) % 5 * w, sy = Math.floor((n - 1) / 5) * 328;
      buffer.clearRect(0, 0, width, height);
      buffer.drawImage(sheet, sx+x, sy+y, width, height, 0, 0, width, height);
      return buffer.getImageData(0, 0, width, height);
    }

    // Taper each correction to zero before the ear, cheek and shoulders.
    // Interpolate premultiplied colors so transparent edges stay clean.
    function moveHair(data, x0, y0, x1, y1, shift, rowWeight, columnWeight) {
      if (!shift) return;
      const dx = new Float32Array(x1-x0);
      for (let x=x0; x<x1; x++) dx[x-x0] = shift * columnWeight(x);
      for (let y=y0; y<y1; y++) {
        const strength = rowWeight(y);
        // Read ahead of the write cursor, including for negative offsets.
        const step = shift > 0 ? -1 : 1;
        for (let x=step<0 ? x1-1 : x0; x>=x0 && x<x1; x+=step) {
          const u = x - dx[x-x0] * strength;
          const left = Math.floor(u), t = u-left;
          const i = (y*w + x)*4, j = (y*w + left)*4;
          const a = data[j+3]*(1-t), b = data[j+7]*t, alpha = a+b;
          if (alpha) {
            for (let k=0;k<3;k++) data[i+k] = (data[j+k]*a + data[j+4+k]*b)/alpha;
          }
          data[i+3] = alpha;
        }
      }
    }

    // Where a small lock fades out, recover just its missing opacity from
    // the neighbouring intact pose. Opaque hair is never painted over.
    function fillLock(data, sheet, ref, x0, y0, width, height, weight) {
      const sample = read(sheet, ref, x0, y0, width, height).data;
      for (let y=y0; y<y0+height; y++) for (let x=x0; x<x0+width; x++) {
        const i = (y*w+x)*4, j = ((y-y0)*width+x-x0)*4;
        const a = data[i+3], gain = (sample[j+3]-a)*weight(x,y);
        if (gain <= 0) continue;
        for (let c=0; c<3; c++) data[i+c]=(a*data[i+c]+gain*sample[j+c])/(a+gain);
        data[i+3] = a+gain;
      }
    }

    // Restore local contrast only in the opaque upper fringe. Fade out
    // above the eyebrows and keep bright forehead pixels untouched.
    function fringe(data, amount) {
      const light = new Uint8Array(w*140);
      for (let y=52; y<140; y++) for (let x=94; x<255; x++) {
        const i = y*w+x;
        light[i] = (data[4*i] + 2*data[4*i+1] + data[4*i+2]) >> 2;
      }
      for (let y=55; y<137; y++) {
        const gain = amount*ease(55,84,y)*(1-ease(113,137,y));
        for (let x=97; x<252; x++) {
          const i=y*w+x, k=i*4, l=light[i];
          if (data[k+3]!==255 || data[k]>=182 || (x>212 && y>=125)) continue;
          const delta = l-(light[i-2]+light[i+2]+light[i-2*w]+light[i+2*w])*.25;
          const d = Math.max(-10,Math.min(10,delta*gain))*ease(97,123,x)*
            (1-ease(226,252,x))*(1-ease(143,182,data[k]))*
            (1-ease(200,212,x)*ease(114,125,y));
          data[k]+=d; data[k+1]+=d; data[k+2]+=d;
        }
      }
    }

    return (ctx, sheet, frame) => {
      if (disabled || frame<4 || frame===lastPose) return;
      const route = sheets.indexOf(sheet), track = hairTracks[route], n = frame+1;
      const back = track.back[n], crown = track.crown?.[n], tail = track.tail?.[n];
      const wisp = track.wisp?.[n], braid = track.braid?.[n];
      let patch;
      try {
        patch = read(sheet, n, 0, 0, w, h);
        const data = patch.data;
        if (back) moveHair(data, 10, 25, 96, 249, back,
          y=>ease(25,92,y)*(.53+.47*ease(135,213,y))*(1-ease(235,249,y)),
          x=>1-ease(63,96,x));
        if (crown) moveHair(data, 76, 5, 211, 108, crown,
          y=>ease(5,22,y)*(1-ease(48,108,y)), x=>ease(76,108,x)*(1-ease(150,211,x)));
        if (tail) moveHair(data, 309, 55, 361, 280, tail,
          y=>ease(55,138,y)*(1-ease(262,280,y)), x=>ease(309,330,x)*(1-ease(352,361,x)));
        if (wisp) fillLock(data, sheet, wisp, 89, 210, 18, 22, (x,y)=>
          ease(210,216,y)*(1-ease(226,232,y))*(1-ease(2,5,Math.abs(x-95-.032*(y-214)**2))));
        if (braid) fillLock(data, sheet, braid, 306, 253, 17, 24, (x,y)=>
          ease(306,311,x)*(1-ease(320,323,x))*ease(253,259,y)*(1-ease(271,277,y)));
        // The left take loses most detail in the middle of the turn. The
        // right take starts sharper and needs less compensation.
        const pose = route % 2 ? 26-n : n;
        const amount = route<2 ? .43+.36*ease(6,10,pose) : .3+.21*ease(11,14,pose);
        fringe(data, amount*ease(4,6,n)*(1-ease(21,25,n)));
      } catch (e) {
        // Local file previews and privacy settings may prohibit canvas reads.
        if (e.name !== 'SecurityError') throw e;
        disabled = true;
        return;
      }
      const paint = (x,y,width,height) => ctx.putImageData(patch,80,0,x,y,width,height);
      paint(97,55,155,82);
      if (back) paint(10,25,86,224);
      if (crown) paint(76,5,135,103);
      if (tail) paint(309,55,52,225);
      if (wisp) paint(89,210,18,22);
      if (braid) paint(306,253,17,24);
    };
  }

  async function load(canvas, onFrame) {
    canvas.width = width;
    canvas.height = height;
    const display = canvas.getContext('2d');
    const figure = document.createElement('canvas');
    figure.width = width;
    figure.height = height;
    const ctx = figure.getContext('2d');
    const poster = await image('poster.webp');
    ctx.drawImage(poster, 0, 0);
    let revision = 0;
    function present() {
      // Filter the assembled silhouette and the fine hair together; the visible
      // canvas receives a complete frame, including pixels uncovered by a turn.
      display.globalCompositeOperation = 'copy';
      display.imageSmoothingEnabled = true;
      display.imageSmoothingQuality = 'high';
      display.drawImage(figure, 0, 0, canvas.width, canvas.height);
      canvas.dataset.frameRevision = String(++revision);
      if (onFrame) onFrame(canvas);
    }
    let sampledDensity = 0;
    function fitToDisplay() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.height) return false;
      sampledDensity = window.devicePixelRatio || 1;
      const scale = Math.min(1, rect.height * sampledDensity / height);
      const w = Math.max(1, Math.round(width * scale));
      const h = Math.max(1, Math.round(height * scale));
      if (w === canvas.width && h === canvas.height) return false;
      canvas.width = w;
      canvas.height = h;
      return true;
    }
    fitToDisplay();
    present();
    const [lookLeft, leaveLeft, lookRight, leaveRight, strum] = await Promise.all([
      image('turn-idle-left.webp'), image('turn-left-idle.webp'),
      image('turn-idle-right.webp'), image('turn-right-idle.webp'), image('strum.webp')
    ]);
    const outward = { '-1': lookLeft, '1': lookRight };
    const homeward = { '-1': leaveLeft, '1': leaveRight };
    const stabilizeHair = hairMotion([lookLeft, leaveLeft, lookRight, leaveRight]);
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rest = 0, target = 0, turn = null, phase = 0;
    let lastSheet = null, lastHead = -1, lastHand = -1, lastTime = null, raf = 0;
    let paused = false, disposed = false;

    function beginTurn() {
      if (rest === target) return;
      const to = rest === 0 ? target : 0;
      turn = {
        from: rest, to, sheet: rest === 0 ? outward[to] : homeward[rest],
        duration: rest === 0 ? .48 : .52, progress: 0, velocity: 1
      };
    }

    function advance(dt) {
      if (!turn) beginTurn();
      if (!turn) return;
      // While interrupted, turn back along the currently displayed poses.
      // A completed look has its own return performance starting at the same pose.
      const destination = target === turn.to || (turn.to === 0 && target !== turn.from) ? 1 : -1;
      const delta = destination - turn.velocity;
      turn.velocity += Math.sign(delta) * Math.min(Math.abs(delta), dt * 45);
      turn.progress = Math.max(0, Math.min(1, turn.progress + dt * turn.velocity / turn.duration));
      if (turn.progress === 1 || (turn.progress === 0 && turn.velocity < 0)) {
        rest = turn.progress === 1 ? turn.to : turn.from;
        turn = null;
      }
    }

    function draw() {
      const resized = sampledDensity !== (window.devicePixelRatio || 1) && fitToDisplay();
      const head = turn ? Math.round(turn.progress * lastPose) : rest === 0 ? 0 : lastPose;
      let sheet = turn ? turn.sheet : outward[rest || -1];
      let frame = head;
      // Use the same decoded pixels at a shared endpoint, including after reversal.
      if (turn && (head === 0 || head === lastPose)) {
        const endpoint = head === 0 ? turn.from : turn.to;
        sheet = outward[endpoint || -1];
        frame = endpoint === 0 ? 0 : lastPose;
      }
      const hand = Math.floor(phase) % 20;
      const headChanged = sheet !== lastSheet || frame !== lastHead;
      if (!headChanged && hand === lastHand) {
        if (resized) present();
        return;
      }
      // Hand and head patches overlap at the sleeve. Repaint in fixed order.
      if (headChanged) {
        patch(ctx, sheet, frame, 5, 365, 328, 80, 0);
        stabilizeHair(ctx, sheet, frame);
      }
      patch(ctx, strum, hand, 5, 274, 200, 26, 296);
      lastSheet = sheet;
      lastHead = frame;
      lastHand = hand;
      present();
    }
    function tick(now) {
      raf = 0;
      if (disposed || paused) return;
      const dt = lastTime === null ? 0 : Math.min((now - lastTime) / 1000, .04);
      lastTime = now;
      advance(dt);
      phase = (phase + dt * 24) % 20;
      draw();
      schedule();
    }
    function schedule() {
      if (disposed || paused || raf) return;
      if (motion.matches) {
        rest = target;
        turn = null;
        draw();
      } else {
        raf = requestAnimationFrame(tick);
      }
    }
    function cancel() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      lastTime = null;
    }
    function onMotionChange() {
      cancel();
      schedule();
    }
    function resize() {
      if (!disposed && fitToDisplay()) present();
    }
    let densityQuery;
    function watchDensity() {
      densityQuery?.removeEventListener('change', watchDensity);
      densityQuery = window.matchMedia('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)');
      densityQuery.addEventListener('change', watchDensity);
      resize();
    }
    const observer = new ResizeObserver(resize);
    try {
      observer.observe(canvas, {box: 'device-pixel-content-box'});
    } catch {
      observer.observe(canvas);
    }
    watchDensity();
    window.addEventListener('resize', resize);
    motion.addEventListener('change', onMotionChange);
    schedule();
    return {
      setDirection(direction) {
        if (disposed) return;
        target = Math.sign(Number(direction)) || 0;
        schedule();
      },
      setPaused(value) {
        paused = Boolean(value);
        if (paused) cancel();
        else schedule();
      },
      destroy() {
        disposed = true;
        cancel();
        observer.disconnect();
        densityQuery.removeEventListener('change', watchDensity);
        window.removeEventListener('resize', resize);
        motion.removeEventListener('change', onMotionChange);
      }
    };
  }
  window.GalleryMusician = { load };
})();
