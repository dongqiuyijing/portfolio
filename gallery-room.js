(() => {
  'use strict';

  window.mountGalleryMusician = function (model, markers) {
    const room = model.closest('.lw-room');
    const portraits = Array.from(markers.children);
    const canvas = document.createElement('canvas');
    canvas.className = 'gallery-musician';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', '坐在两幅研究画作之间弹吉他的我');
    model.append(canvas);

    let player, direction = 0, paused = false, closed = false;
    const events = new AbortController();
    const options = {signal: events.signal};

    function gaze(next) {
      if (closed || direction === next) return;
      direction = next;
      canvas.dataset.gaze = ['left', 'idle', 'right'][next + 1];
      portraits.forEach((button, i) => button.classList.toggle('is-watched', next === (i ? 1 : -1)));
      player?.setDirection(next);
    }
    canvas.dataset.gaze = 'idle';

    function directionFor(target) {
      const painting = target.closest?.('.studio-picture');
      if (painting) return painting.dataset.paper === '0' ? -1 : 1;
      const index = portraits.indexOf(target.closest?.('.lw-marker'));
      return index === 0 ? -1 : index === 1 ? 1 : 0;
    }

    function follow(event) {
      if (!paused) gaze(directionFor(event.target));
    }

    room.addEventListener('pointermove', follow, options);
    room.addEventListener('pointerover', follow, options);
    room.addEventListener('pointerdown', follow, options);
    room.addEventListener('pointerleave', () => gaze(0), options);
    room.addEventListener('pointercancel', () => gaze(0), options);
    room.addEventListener('pointerup', e => { if (e.pointerType === 'touch') gaze(0); }, options);
    [...model.querySelectorAll('.studio-picture'), ...portraits].forEach(button => {
      button.setAttribute('aria-haspopup', 'dialog');
      button.addEventListener('focus', () => {
        if (!paused && button.matches(':focus-visible')) gaze(directionFor(button));
      }, options);
      button.addEventListener('blur', () => gaze(0), options);
    });
    window.addEventListener('blur', () => gaze(0), options);
    const syncPlayback = () => player?.setPaused(paused || document.hidden);
    document.addEventListener('visibilitychange', syncPlayback, options);
    window.GalleryMusician.load(canvas).then(loaded => {
      if (closed) return loaded.destroy();
      player = loaded;
      player.setDirection(direction);
      syncPlayback();
      canvas.classList.add('is-playing');
    }).catch(error => console.warn('Gallery musician:', error));

    return {
      pause(value) {
        paused = value;
        gaze(0);
        syncPlayback();
      },
      destroy() {
        closed = true;
        events.abort();
        player?.destroy();
        canvas.remove();
      }
    };
  };
})();
