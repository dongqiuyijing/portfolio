const inEnglish = document.documentElement.lang === 'en';
const localText = (zh, en) => inEnglish ? en : zh;

const focusDelay = document.querySelector('#focus-delay');
const delayValue = document.querySelector('#delay-value');
const distanceError = document.querySelector('#distance-error');
const exampleScanSpeed = 5; // mm/s along the optical axis

function updateFocusExample() {
  const delayMs = focusDelay.valueAsNumber;
  const errorMm = exampleScanSpeed * delayMs / 1000;
  delayValue.value = delayMs + ' ms';
  distanceError.value = errorMm.toFixed(2) + ' mm';
  focusDelay.setAttribute('aria-valuetext', delayMs + localText(' 毫秒', ' milliseconds'));
}

focusDelay.addEventListener('input', updateFocusExample);
updateFocusExample();

const replays = {
  gripper: {
    source: 'assets/gripper-handover.mp4',
    poster: 'assets/gripper-cover.webp',
    label: localText('夹爪 · 斜侧视角', 'Grippers · Oblique view'),
    length: '0:39',
    description: localText(
      '从斜侧看夹爪逐步对齐。留意退开的那只夹爪，以及留在接收臂一侧的工件。',
      'Watch from the side as the grippers line up. The first gripper pulls away while the receiving arm holds the part.'
    ),
    chapters: [
      [19, localText('两只夹爪对准工件', 'Both grippers line up with the part')],
      [22, localText('工件在两只夹爪之间换手', 'The part changes hands')],
      [25, localText('交出端退离交接位', 'The first gripper withdraws')],
    ],
  },
  o6: {
    source: 'assets/o6-handover.mp4',
    poster: 'assets/o6-cover.webp',
    label: localText('O6 灵巧手 · 正面视角', 'O6 hands · Front view'),
    length: '1:10',
    description: localText(
      '从正面看两只 O6 对准工件。接收手夹住后，交出的一侧张开手指并拉开距离。',
      'From the front, watch both O6 hands line up with the part. Once the receiving hand has a firm grip, the other opens its fingers and pulls away.'
    ),
    chapters: [
      [35, localText('两只手来到工位中央', 'Both hands meet at the center')],
      [38, localText('接收手夹住工件', 'The receiving hand grasps the part')],
      [42, localText('交出手松开并撤离', 'The first hand releases and withdraws')],
    ],
  },
};


const comparisonChapters = {
  'feedback-demo': [
    [1.2, localText('发出指令', 'Issue the command')],
    [5.4, localText('首站未找到，换个角度', 'Try a different angle')],
    [8.4, localText('第二站找到橙汁盒', 'Spot the juice carton')],
    [11.8, localText('食指指向目标', 'Point to the carton')],
  ],
  'memory-demo': [
    [4.5, localText('盘点并保存位置', 'Save object positions')],
    [11, localText('规划抓取与交接', 'Plan the grasp and transfer')],
    [23.3, localText('双臂靠近换手', 'Bring the arms together')],
    [27.03, localText('复用盘点记录', 'Reuse the saved position')],
  ],
};

const video = document.querySelector('#handover-video');
const videoSource = video.querySelector('source');
const panel = document.querySelector('#handover-panel');
const tabs = Array.from(document.querySelectorAll('[data-replay]'));
const chapterList = document.querySelector('#chapters');
const mediaLabel = document.querySelector('#media-label');
const mediaLength = document.querySelector('#media-length');
const description = document.querySelector('#replay-description');
const videoStatus = document.querySelector('#video-status');

let currentReplay = 'o6';
let pendingSeek = null;

function timeLabel(seconds) {
  const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
  const remainder = String(seconds % 60).padStart(2, '0');
  return `${minutes}:${remainder}`;
}

function renderChapters(chapters) {
  chapterList.replaceChildren(...chapters.map(([seconds, caption]) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    const label = document.createElement('span');
    const time = document.createElement('time');
    button.type = 'button';
    button.className = 'chapter';
    button.dataset.time = seconds;
    label.textContent = caption;
    time.dateTime = `PT${seconds}S`;
    time.textContent = timeLabel(seconds);
    button.append(label, time);
    item.append(button);
    return item;
  }));
}

function selectReplay(tab) {
  const newReplay = tab.dataset.replay;
  if (newReplay === currentReplay) return;

  const replay = replays[newReplay];
  currentReplay = newReplay;
  pendingSeek = null;
  videoStatus.textContent = '';
  video.pause();
  video.poster = replay.poster;
  videoSource.src = replay.source;
  video.querySelector('a').href = replay.source;
  video.querySelector('a').textContent = localText(`打开${tab.textContent}视频`, `Open handover video · ${tab.textContent}`);
  video.setAttribute('aria-label', localText(`${tab.textContent}真机录像`, `${tab.textContent} · Robot handover footage`));
  panel.setAttribute('aria-labelledby', tab.id);
  for (const item of tabs) {
    const isActive = item === tab;
    item.setAttribute('aria-selected', isActive);
    item.tabIndex = isActive ? 0 : -1;
  }
  mediaLabel.textContent = replay.label;
  mediaLength.textContent = localText(`原速实拍 · ${replay.length}`, `Real time · ${replay.length}`);
  description.textContent = replay.description;
  renderChapters(replay.chapters);
  video.load();
}

for (const tab of tabs) {
  tab.addEventListener('click', () => selectReplay(tab));
  tab.addEventListener('keydown', (event) => {
    const tabIndex = tabs.indexOf(tab);
    const keyTargets = {
      ArrowLeft: (tabIndex + tabs.length - 1) % tabs.length,
      ArrowRight: (tabIndex + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    };
    if (!Object.hasOwn(keyTargets, event.key)) return;
    event.preventDefault();
    const targetTab = tabs[keyTargets[event.key]];
    targetTab.focus();
    selectReplay(targetTab);
  });
}

function seekTo(seconds) {
  video.currentTime = Math.min(seconds, video.duration);
  videoStatus.textContent = localText(`已跳到 ${timeLabel(seconds)}`, `Jumped to ${timeLabel(seconds)}`);
}

chapterList.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-time]');
  if (!button) return;

  chapterList.querySelector('[aria-current]')?.removeAttribute('aria-current');
  button.setAttribute('aria-current', 'true');
  const seconds = Number(button.dataset.time);
  if (video.readyState >= HTMLMediaElement.HAVE_METADATA) {
    seekTo(seconds);
  } else {
    pendingSeek = seconds;
    videoStatus.textContent = localText('正在加载片段…', 'Loading the clip…');
  }
});

video.addEventListener('loadedmetadata', () => {
  if (pendingSeek === null) return;
  seekTo(pendingSeek);
  pendingSeek = null;
});

videoSource.addEventListener('error', () => {
  pendingSeek = null;
  videoStatus.textContent = localText('视频加载失败。可以切换回放重新加载。', 'The video failed to load. Switch to the other view and back to retry.');
});

const gestureSection = document.querySelector('#gesture-demo');
const gestureShots = gestureSection.querySelectorAll('[data-gesture]');
const gesturePlayer = gestureSection.querySelector('video');
const gestureCommand = gestureSection.querySelector('.gesture-command');
const gestureOriginal = gestureSection.querySelector('.gesture-original');
const gestureMessage = gestureSection.querySelector('.gesture-message');

function selectGesture(shot) {
  const name = shot.dataset.gesture;
  const label = shot.querySelector('strong').textContent;
  const source = 'assets/gesture-' + name;
  for (const option of gestureShots) {
    option.setAttribute('aria-pressed', option === shot);
  }

  gestureMessage.textContent = '';
  gestureCommand.textContent = localText(`「${shot.dataset.command}」`, `“${shot.dataset.command}”`);
  gestureOriginal.href = shot.querySelector('img').src;
  gesturePlayer.setAttribute('aria-label', label + localText('的 Mantis 界面与真机同步录像', ' · Mantis control screen and robot footage in sync'));
  if (gesturePlayer.getAttribute('src') !== source + '.mp4') {
    gesturePlayer.poster = source + '-pair.webp';
    gesturePlayer.src = source + '.mp4';
  } else if (gesturePlayer.readyState >= HTMLMediaElement.HAVE_METADATA) {
    gesturePlayer.currentTime = 0;
  }

  gesturePlayer.play().catch((error) => {
    if (error.name !== 'AbortError' && shot.getAttribute('aria-pressed') === 'true') {
      gestureMessage.textContent = localText('请使用视频中的播放按钮重试。', 'Press play in the video player to try again.');
    }
  });
  if (gesturePlayer.getBoundingClientRect().bottom > window.innerHeight) {
    gesturePlayer.closest('figure').scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }
}

for (const shot of gestureShots) {
  shot.addEventListener('click', () => selectGesture(shot));
}
gesturePlayer.addEventListener('playing', () => {
  gestureMessage.textContent = '';
});

for (const demo of document.querySelectorAll('[data-compare]')) {
  const gui = demo.querySelector('[data-view="gui"]');
  const robot = demo.querySelector('[data-view="robot"]');
  const pair = [gui, robot];
  const play = demo.querySelector('[data-pair-play]');
  const status = demo.querySelector('[data-pair-status]');
  const chapters = demo.querySelector('[data-chapter-list]');
  const progress = demo.querySelector('[data-pair-progress]');
  const timeDisplay = demo.querySelector('[data-pair-time]');
  const leader = progress ? robot : gui;
  const follower = progress ? gui : robot;
  const pendingSeeks = new Map();
  let linked = false;
  let finished = false;
  let selectedStart = null;
  let playAttempt = 0;

  function updatePlayLabel() {
    play.textContent = pair.some((view) => !view.paused) ? localText('暂停两路', 'Pause both') : localText('同时播放', 'Play both');
  }

  function pausePair() {
    linked = false;
    playAttempt += 1;
    for (const view of pair) view.pause();
    updatePlayLabel();
  }

  function updateProgress(seconds) {
    if (!progress) return;
    const duration = Number(progress.max);
    const elapsed = Math.floor(Math.min(seconds, duration));
    progress.value = seconds;
    progress.setAttribute('aria-valuetext', localText(`${elapsed} 秒，共 ${Math.floor(duration)} 秒`, `${elapsed} of ${Math.floor(duration)} seconds`));
    timeDisplay.value = `${timeLabel(elapsed)} / ${timeLabel(Math.floor(duration))}`;
  }

  function jumpTo(seconds) {
    for (const view of pair) {
      if (view.readyState < HTMLMediaElement.HAVE_METADATA) {
        pendingSeeks.set(view, seconds);
      } else {
        pendingSeeks.delete(view);
      }
      view.preload = 'metadata';
      view.currentTime = seconds;
    }
    updateProgress(seconds);
  }

  progress?.addEventListener('input', () => {
    const seconds = progress.valueAsNumber;
    finished = false;
    selectedStart = linked ? null : seconds;
    jumpTo(seconds);
    chapters.querySelector('[aria-current]')?.removeAttribute('aria-current');
  });

  for (const [seconds, label] of comparisonChapters[demo.id]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', () => {
      pausePair();
      finished = false;
      selectedStart = seconds;
      jumpTo(seconds);
      chapters.querySelector('[aria-current]')?.removeAttribute('aria-current');
      button.setAttribute('aria-current', 'true');
      status.textContent = localText(`对照节点 · ${label} · ${timeLabel(Math.floor(seconds))}`, `${label} · ${timeLabel(Math.floor(seconds))}`);
    });
    chapters.append(button);
  }

  play.addEventListener('click', async () => {
    if (pair.some((view) => !view.paused)) {
      pausePair();
      if (progress) jumpTo(leader.currentTime);
      status.textContent = localText('两路已暂停。', 'Both videos are paused.');
      return;
    }

    const start = selectedStart ?? (finished || leader.ended ? 0 : leader.currentTime);
    finished = false;
    selectedStart = null;
    jumpTo(start);
    linked = true;
    const attempt = ++playAttempt;
    status.textContent = localText('正在同时播放 GUI 与真机画面。', 'Playing the control screen and robot footage together.');
    const playback = pair.map((view) => view.play());
    updatePlayLabel();
    const results = await Promise.allSettled(playback);
    if (attempt !== playAttempt) return;
    if (results.some((result) => result.status === 'rejected')) {
      pausePair();
      status.textContent = progress
        ? localText('两路视频暂未同时载入，请再按一次播放。', 'Both videos need to load. Press Play both again.')
        : localText('当前浏览器无法同时播放两路。可分别使用播放器查看。', 'This browser cannot play both videos together. Use the individual players instead.');
    }
  });

  for (const view of pair) {
    view.addEventListener('loadedmetadata', () => {
      if (pendingSeeks.has(view)) {
        const seconds = pendingSeeks.get(view);
        pendingSeeks.delete(view);
        view.currentTime = seconds;
      }
      if (progress && pair.every((media) => Number.isFinite(media.duration))) {
        progress.max = Math.min(gui.duration, robot.duration);
        updateProgress(selectedStart ?? leader.currentTime);
      }
    });
    view.addEventListener('seeked', () => {
      if (selectedStart !== null && Math.abs(view.currentTime - selectedStart) > 0.1) selectedStart = null;
    });
    view.addEventListener('play', () => {
      if (!linked) selectedStart = null;
      updatePlayLabel();
    });
    for (const event of ['pause', 'ended']) {
      view.addEventListener(event, () => {
        if (linked && (view.paused || view.ended)) {
          finished = event === 'ended' || view.ended;
          pausePair();
          if (finished && progress) updateProgress(Number(progress.max));
          status.textContent = finished
            ? localText('对照播放已结束。', 'Synchronized playback has ended.')
            : localText('两路已暂停。', 'Both videos are paused.');
        }
        updatePlayLabel();
      });
    }
  }

  leader.addEventListener('timeupdate', () => {
    if (leader.seeking || pendingSeeks.has(leader)) return;
    if (selectedStart === null) updateProgress(leader.currentTime);
    if (!linked || follower.seeking || follower.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
    const driftLimit = progress ? 0.15 : 0.35;
    if (Math.abs(leader.currentTime - follower.currentTime) > driftLimit) follower.currentTime = leader.currentTime;
  });
}
