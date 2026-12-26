(() => {
  'use strict';

  // Frame and paper corners in the orthographic studio backdrop.
  const width = 1672, height = 941;
  const pictures = [
    {
      frame: [[177,246],[528,245],[529,468],[180,470]],
      art: [[180,256],[525,254],[527,457],[181,459]]
    },
    {
      frame: [[1131,168],[1484,168],[1484,382],[1131,382]],
      art: [[1143,182],[1472,182],[1472,370],[1143,370]]
    }
  ];

  function bounds(points) {
    const xs = points.map(([x]) => x), ys = points.map(([,y]) => y);
    const x = Math.min(...xs), y = Math.min(...ys);
    return {x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y};
  }

  function place(element, box, parent) {
    Object.assign(element.style, {
      left: (box.x - parent.x) / parent.w * 100 + '%',
      top: (box.y - parent.y) / parent.h * 100 + '%',
      width: box.w / parent.w * 100 + '%',
      height: box.h / parent.h * 100 + '%'
    });
  }

  function polygon(points, box) {
    return 'polygon(' + points.map(([x,y]) =>
      (x - box.x) / box.w * 100 + '% ' + (y - box.y) / box.h * 100 + '%'
    ).join(', ') + ')';
  }

  window.mountStudioPictures = function mountStudioPictures(model, onOpen) {
    const controller = new AbortController();
    const options = {signal: controller.signal};
    let selected = 0;
    const models = pictures.map(({frame, art}, id) => {
      const outer = bounds(frame), inner = bounds(art);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'studio-picture';
      button.dataset.paper = String(id);
      button.setAttribute('aria-label', window.galleryPapers?.[id]?.title || ['左侧研究画作','右侧研究画作'][id]);
      button.setAttribute('aria-haspopup', 'dialog');
      place(button, outer, {x: 0, y: 0, w: width, h: height});
      button.style.clipPath = polygon(frame, outer);
      const aperture = document.createElement('span');
      aperture.className = 'studio-picture-aperture';
      aperture.setAttribute('aria-hidden','true');
      place(aperture, inner, outer);
      aperture.style.clipPath = polygon(art, inner);
      aperture.innerHTML = '<span class="studio-picture-board"><span class="studio-picture-front"></span><span class="studio-picture-back"></span></span>';
      const board = aperture.firstElementChild;
      const front = board.firstElementChild;
      front.style.backgroundSize = width / inner.w * 100 + '% ' + height / inner.h * 100 + '%';
      front.style.backgroundPosition = inner.x / (width - inner.w) * 100 + '% ' + inner.y / (height - inner.h) * 100 + '%';
      board.style.setProperty('--paper-edge', polygon(art, inner));
      button.append(aperture);
      model.append(button);
      return {id, button, board, rotatable: true, angle: 0};
    });

    function select(id) {
      if (!models[id]) return;
      selected = id;
      model.dispatchEvent(new CustomEvent('model-select', {detail: id, bubbles: true}));
    }

    function setAngle(record, angle) {
      record.angle = angle % (Math.PI * 2);
      record.button.classList.toggle('is-turned', Math.abs(Math.sin(record.angle / 2)) > .00005);
      record.board.style.transform = 'rotateY(' + record.angle + 'rad)';
    }

    for (const record of models) {
      const {button, id} = record;
      let press = null, suppressClick = false;
      const listen = (name, fn) => button.addEventListener(name, fn, options);
      listen('focus', () => select(id));
      listen('pointerdown', event => {
        if (!event.isPrimary || event.button !== 0) return;
        select(id);
        suppressClick = false;
        press = {id: event.pointerId, x: event.clientX, y: event.clientY, angle: record.angle, moved: false};
        button.setPointerCapture(event.pointerId);
      });
      function drag(event) {
        if (!press || event.pointerId !== press.id) return;
        const dx = event.clientX - press.x, dy = event.clientY - press.y;
        if (!press.moved && Math.hypot(dx, dy) < 6) return;
        press.moved = true;
        button.classList.add('is-dragging');
        setAngle(record, press.angle + dx * Math.PI / Math.max(60, button.clientWidth));
      }
      function finish(event, cancelled) {
        if (!press || event.pointerId !== press.id) return;
        if (!cancelled) drag(event);
        suppressClick = cancelled || press.moved;
        press = null;
        button.classList.remove('is-dragging');
        if (button.hasPointerCapture(event.pointerId)) button.releasePointerCapture(event.pointerId);
      }
      listen('pointermove', drag);
      listen('pointerup', event => finish(event, false));
      listen('pointercancel', event => finish(event, true));
      listen('lostpointercapture', event => finish(event, true));
      listen('click', event => {
        if (suppressClick && event.detail !== 0) {
          event.preventDefault();
          event.stopPropagation();
        } else {
          select(id);
          onOpen(id, button);
        }
        suppressClick = false;
      });
      listen('keydown', event => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        select(id);
        setAngle(record, record.angle + (event.key === 'ArrowLeft' ? -1 : 1) * Math.PI / 8);
      });
    }

    return {
      models, select,
      turn(delta) { setAngle(models[selected], models[selected].angle + delta); },
      reset() { setAngle(models[selected], 0); },
      destroy() {
        controller.abort();
        models.forEach(({button}) => button.remove());
      }
    };
  };
})();
