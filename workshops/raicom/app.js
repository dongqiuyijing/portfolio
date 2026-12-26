(() => {
  const caption = document.getElementById('part-note');
  const intro = caption.textContent;
  const pins = document.querySelectorAll('.scene button[data-part]');
  const en = document.documentElement.lang === 'en';
  const notes = en ? {
    arm: 'Mobile pickup · The robot stops at the grid. The linkage extends and the tool lifts the block from above.',
    cubes: 'Banana block · Added in 2025, this block sits on top of the nine others in the center. It always goes to Zone A.'
  } : {
    arm: '移动抓取 · 底盘在格边停靠，连杆向前伸，末端从方块顶面将它取起。',
    cubes: '香蕉方块 · 2025 年新增，位于九块方块上方中央，投放目的地固定为 A 区。'
  };
  for (const pin of pins) {
    pin.addEventListener('click', () => {
      const select = pin.getAttribute('aria-pressed') !== 'true';
      for (const other of pins) other.setAttribute('aria-pressed', String(select && other === pin));
      caption.textContent = select ? notes[pin.dataset.part] : intro;
    });
  }
  const film = document.getElementById('approach-film');
  const films = [...document.querySelectorAll('.match-film video')];
  for (const video of films) {
    video.addEventListener('play', () => {
      for (const other of films) if (other !== video) other.pause();
    });
  }
  let startAt = null;
  let bufferingClip = false;
  let localClip = '';
  function playCue() {
    if (startAt === null || film.readyState < 1 || bufferingClip) return;
    const ranges = film.seekable;
    if (startAt > 0 && !localClip && (!ranges.length || ranges.end(ranges.length - 1) < startAt)) {
      // Some static hosts serve the entire MP4 without byte-range support.
      // Load this short excerpt once on demand so chapter buttons can still seek.
      bufferingClip = true;
      const completeClip = new URL(film.querySelector('source').src);
      completeClip.searchParams.set('replay', 'full');
      fetch(completeClip, {cache: 'no-store'})
        .then(response => {
          if (!response.ok) throw new Error('Video unavailable');
          return response.blob();
        })
        .then(blob => {
          localClip = URL.createObjectURL(new Blob([blob], {type: 'video/mp4'}));
          bufferingClip = false;
          film.src = localClip;
          film.load();
        })
        .catch(() => {
          bufferingClip = false;
          startAt = null;
          film.play().catch(() => {});
        });
      return;
    }
    film.currentTime = startAt;
    startAt = null;
    film.play().catch(() => { /* Native controls remain available. */ });
  }
  film.addEventListener('loadedmetadata', playCue);
  for (const button of document.querySelectorAll('.film-cues [data-seek]')) {
    button.addEventListener('click', () => {
      startAt = Number(button.dataset.seek);
      if (bufferingClip) return;
      if (film.readyState < 1) film.load();
      else playCue();
    });
  }
  document.querySelector('.banana-film').addEventListener('toggle', event => {
    if (!event.currentTarget.open) event.currentTarget.querySelector('video').pause();
  });
  const viewer = document.getElementById('evidence-viewer');
  const photo = viewer.querySelector('img');
  const zoom = viewer.querySelector('[data-zoom]');
  const pane = viewer.querySelector('.evidence-scroll');
  for (const link of document.querySelectorAll('.fieldshot a, .real-photo')) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const thumbnail = link.querySelector('img');
      photo.alt = thumbnail ? thumbnail.alt : (en ? 'The Spark mobile robot picking up a block' : 'Spark 移动机器人在夹取区抓取方块');
      photo.src = link.href;
      document.getElementById('evidence-name').textContent = en
        ? (thumbnail ? 'ROS test session' : 'Pickup area')
        : (thumbnail ? 'ROS 实车联调记录' : '夹取区实拍');
      pane.classList.remove('original');
      zoom.setAttribute('aria-pressed','false');
      viewer.showModal();
      pane.scrollTo(0,0);
      viewer.querySelector('[data-close]').focus();
    });
  }
  zoom.addEventListener('click', () => {
    zoom.setAttribute('aria-pressed',String(pane.classList.toggle('original')));
  });
  viewer.querySelector('[data-close]').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target === viewer) {
      const rect = viewer.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) viewer.close();
    }
  });
})();
