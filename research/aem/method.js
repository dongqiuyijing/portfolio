(() => {
  const figure = 'assets/method-framework.webp';
  const copy = {
    zh: {
      tabs: '按步骤阅读方法图', enlarge: '放大原图', close: '关闭', actual: '原始尺寸', fit: '适合窗口',
      source: '论文图 2 · AEM 预训练与策略接入',
      alt: '论文方法图。左侧把视觉与动作配对并遮挡，中间由 Mamba 编码、解码器重建，右侧把冻结编码器的记忆输入控制策略。',
      steps: [
        {
          tab: '视觉与动作配对', title: '把机械臂做过的动作放回画面之间',
          body: '我把每一步的相机特征和机械臂动作投影到同一特征空间，再按时间交错排列。这样，夹爪伸向方块的画面、它执行的动作、以及动作之后的新画面，在序列里都各有位置。',
          label: '训练输入', note: '从轨迹连续取 32 步。每步含一份 DINOv2 视觉特征和一个 14 维机器人动作。'
        },
        {
          tab: '学习单向量记忆', title: '一个向量里，能留下多少操作历史？',
          body: '我把同一时刻的视觉和动作一起遮住，让 Mamba 只读可见部分，并保留最后一个视觉 token。解码器只从这个位置取得编码后的历史，用它重建被遮住的视觉特征和动作。重建两者的误差共同训练这份记忆。',
          label: '预训练设置', note: '按时间步对齐遮挡，遮挡比例为 70%。最后一个视觉位置的输出是一个 512 维向量，也是解码器收到的全部历史信息。'
        },
        {
          tab: '接入控制策略', title: '让策略同时看到眼前，也知道之前做过什么',
          body: '预训练结束后，我冻结 AEM 编码器，让它读取当前时刻之前完整、未遮挡的历史。控制策略把得到的记忆向量和当前画面的特征一起作为条件，预测接下来的动作。',
          label: '两种动作生成方式', note: '我将同一记忆接口接入 Diffusion Policy 和 ManiFlow。前者通过扩散去噪生成动作，后者通过流匹配生成动作。'
        }
      ]
    },
    en: {
      tabs: 'Explore the method figure', enlarge: 'Enlarge figure', close: 'Close', actual: 'Actual size', fit: 'Fit to window',
      source: 'Paper, Fig. 2 · AEM pretraining and policy integration',
      alt: 'The paper’s method figure shows paired visual and action inputs on the left, masked reconstruction in the center, and a frozen encoder supplying memory to a control policy on the right.',
      steps: [
        {
          tab: 'Pair vision and action', title: 'Keep the action between the observations',
          body: 'I projected each camera feature and robot action into a shared space and interleaved them in time. A view of the gripper reaching for a block, the action it executes, and the next view of the block each have a place in that sequence.',
          label: 'Training input', note: 'Each window contains 32 consecutive steps. Every step pairs a DINOv2 visual feature with a 14-dimensional robot action.'
        },
        {
          tab: 'Learn one memory vector', title: 'How much of an interaction fits in one vector?',
          body: 'I masked the visual feature and action at the same time steps. Mamba reads the visible sequence, including the last visual token. Only the encoded output at that position reaches the decoder, which uses it to reconstruct both the missing features and the missing actions. Both reconstruction errors train the memory.',
          label: 'Pretraining setup', note: 'We used 70% aligned time-step masking. A single 512-dimensional vector at the last visual position carries all the history available to the decoder.'
        },
        {
          tab: 'Condition the policy', title: 'Combine the current view with what came before',
          body: 'After pretraining, I froze the AEM encoder and fed it the unmasked history preceding the current step. The control policy receives its memory vector alongside the current visual feature to predict the next actions.',
          label: 'Two action generators', note: 'I connected the same memory interface to Diffusion Policy, which predicts actions by diffusion denoising, and ManiFlow, which uses flow matching.'
        }
      ]
    }
  };

  let activeStep = 0;

  window.renderMethod = function renderMethod(lang) {
    const host = document.getElementById('method-body');
    if (!host) return;
    const t = copy[lang] || copy.zh;
    host.innerHTML = `
      <div class="mn-workbench">
        <div class="mn-tabs" role="tablist" aria-label="${t.tabs}">
          ${t.steps.map((step, index) => `<button id="mn-tab-${index}" type="button" role="tab" aria-controls="mn-panel">${step.tab}</button>`).join('')}
        </div>
        <figure class="mn-figure">
          <div class="mn-frame">
            <div class="mn-art">
              <img src="${figure}" width="2600" height="741" alt="${t.alt}" loading="lazy">
              <span class="mn-focus" aria-hidden="true"></span>
            </div>
          </div>
          <figcaption class="mn-caption"><span>${t.source}</span>
            <button class="mn-open" type="button" aria-haspopup="dialog">${t.enlarge}</button>
          </figcaption>
        </figure>
        <div class="mn-reading" id="mn-panel" role="tabpanel" tabindex="0">
          <div><h3></h3><p class="mn-body"></p></div>
          <aside><h4></h4><p class="mn-note"></p></aside>
        </div>
      </div>
      <dialog class="mn-dialog" aria-labelledby="mn-dialog-caption">
        <div class="mn-dialog-bar"><strong id="mn-dialog-caption">${t.source}</strong>
          <button type="button" class="mn-zoom" aria-pressed="false">${t.actual}</button>
          <button type="button" class="mn-close">${t.close}</button>
        </div>
        <div class="mn-dialog-scroll" tabindex="0" aria-label="${t.source}">
          <img src="${figure}" width="2600" height="741" alt="${t.alt}" loading="lazy">
        </div>
      </dialog>`;

    const get = selector => host.querySelector(selector);
    const tabs = [...host.querySelectorAll('[role=tab]')];
    function selectStep(index, focus = false) {
      activeStep = index;
      const step = t.steps[index];
      get('.mn-workbench').dataset.step = String(index);
      get('.mn-reading').setAttribute('aria-labelledby', tabs[index].id);
      get('.mn-reading h3').textContent = step.title;
      get('.mn-body').textContent = step.body;
      get('.mn-reading h4').textContent = step.label;
      get('.mn-note').textContent = step.note;
      tabs.forEach((tab, i) => {
        tab.setAttribute('aria-selected', String(i === index));
        tab.tabIndex = i === index ? 0 : -1;
      });
      if (focus) tabs[index].focus();
    }
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => selectStep(i));
      tab.addEventListener('keydown', event => {
        const moves = {ArrowRight: (i + 1) % 3, ArrowLeft: (i + 2) % 3, Home: 0, End: 2};
        if (!(event.key in moves)) return;
        event.preventDefault();
        selectStep(moves[event.key], true);
      });
    });
    selectStep(activeStep);

    const dialog = get('.mn-dialog');
    const zoom = get('.mn-zoom');
    const opener = get('.mn-open');
    function zoomImage(expanded) {
      dialog.classList.toggle('mn-actual-size', expanded);
      zoom.setAttribute('aria-pressed', String(expanded));
      zoom.textContent = expanded ? t.fit : t.actual;
      get('.mn-dialog-scroll').scrollTo(0, 0);
    }
    opener.addEventListener('click', () => {
      zoomImage(false);
      dialog.showModal();
      get('.mn-close').focus();
    });
    zoom.addEventListener('click', () => zoomImage(zoom.getAttribute('aria-pressed') !== 'true'));
    get('.mn-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => opener.focus());
  };
})();
