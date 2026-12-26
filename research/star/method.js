(() => {
  const languages = {
    zh: {
      controls: '选择架构图的局部', figure: '论文图 2 · STAR 训练架构', full: '查看完整架构图',
      alt: 'STAR 架构原图展示了带标注与未标注图像的输入、两条 SAM 分支、图块对比学习，以及学生编码器的 AdaLoRA 微调。',
      close: '关闭', fit: '适合窗口', zoom: '原始尺寸',
      steps: [
        {
          tab: '教师与学生', image: 'training', caption: '图 2 局部 · 同一张图像经过两个网络',
          alt: '学生 SAM 在上，教师 SAM 在下。黑色路径传递未标注图像，蓝色路径传递有标注图像。',
          heading: '没有人工轮廓的图像，怎样参与训练？',
          body: '在有标注的图像上，学生 SAM 学习贴合专家勾画的轮廓。遇到未标注图像，我们让教师和学生分别做分割，教师的预测给学生提供参照。教师权重随学生权重的指数移动平均而更新。',
          note: '我搭建了这套教师–学生训练代码，并将 AdaLoRA 接入学生图像编码器的注意力层与 MLP。论文报告可训练参数约占 2%。'
        },
        {
          tab: '图块对比', image: 'patch', caption: '图 2 局部 · 黄框与紫线标出图块配对',
          alt: '两组预测经投影变为网格。同位置的图块连为正对，不同位置的图块作为负对。',
          heading: '沿着一根紫线，比较两份预测',
          body: '看下方蓝色网格中的黄框。取出教师和学生在同一位置的图块，便得到一个正样本对。再把其中一块与另一空间位置的图块配对，就有了负样本对。',
          note: '我提出并实现了这项图块对比学习。它在解码器输出经投影后的表示空间里拉近正对、推开负对，让边界附近的小区域也参与训练。'
        },
        {
          tab: '特征混合', image: 'fusion', caption: '图 2 局部 · 红蓝特征在对应位置混合',
          alt: '学生的红色和教师的蓝色编码特征逐位置混合；混合特征与原学生特征分别送入学生解码器。',
          heading: '替换一部分特征，预测还稳定吗？',
          body: '在编码器内部，我们对每个空间位置独立采样，以相同概率选择教师或学生的特征，拼成图中红蓝相间的网格。学生解码器分别读取这份混合特征和自己原来的特征。',
          note: '训练时比较两份分割输出，以均方误差约束它们的一致性。这条路径检验编码特征受到扰动时，学生还能否给出稳定预测。'
        }
      ],
      creditLabel: '项目分工', credit: '第三作者 · Yijing Zhou', responsibilities: 'Software（训练代码实现）、Validation（验证）',
      detailLabel: '我的项目记录',
      roles: [
        ['从方法设计到训练代码', '团队选定了基于 SAM 的半监督分割方向。我负责搭建教师–学生训练流程、接入 AdaLoRA，并提出和实现图块对比学习模块，具体处理两个网络对局部区域的特征对齐。'],
        ['用三类影像检验方法', '我牵头完成 Kvasir-SEG、ACDC 和 ISIC 2018 上的基准评测与消融分析，并用 t-SNE 检查加入图块对比前后的特征分布。'],
        ['把实验写进论文', '我依据代码与实验记录起草方法部分，与导师和合作者共同修订实验分析及可视化。']
      ]
    },
    en: {
      controls: 'Explore the architecture', figure: 'Paper, Fig. 2 · STAR training architecture', full: 'View full architecture',
      alt: 'The published STAR diagram shows labeled and unlabeled inputs, both SAM branches, patch contrast, and AdaLoRA tuning in the student encoder.',
      close: 'Close', fit: 'Fit to window', zoom: 'Actual size',
      steps: [
        {
          tab: 'Teacher and student', image: 'training', caption: 'Fig. 2 detail · One image, two networks',
          alt: 'The student SAM is above the teacher SAM. Black paths carry unlabeled inputs, and the blue path carries labeled examples.',
          heading: 'How can an image without an expert outline teach the model?',
          body: 'On labeled images, the student SAM learns to match the expert’s outline. On an unlabeled image, both networks predict a mask, and the teacher’s prediction gives the student a target. The teacher weights follow an exponential moving average of the student weights.',
          note: 'I built the teacher–student training code and applied AdaLoRA to attention and MLP layers in the student image encoder. The paper reports that about 2% of parameters were trainable.'
        },
        {
          tab: 'Patch contrast', image: 'patch', caption: 'Fig. 2 detail · Yellow boxes mark the patch pairs',
          alt: 'Two projected predictions form grids. Patches from matching positions form positive pairs. Different positions supply negative pairs.',
          heading: 'Follow a purple line between the two predictions',
          body: 'Start at the yellow outline in the blue grid. A teacher patch and a student patch from the same position form a positive pair. Matching one of them with a patch at another location gives a negative pair.',
          note: 'I proposed and implemented this patch-level contrastive module. It pulls positive pairs closer and pushes negative pairs apart in the projected space of decoder outputs, so even small regions along an edge contribute to training.'
        },
        {
          tab: 'Feature mixing', image: 'fusion', caption: 'Fig. 2 detail · Mixing features at matching locations',
          alt: 'Red student and blue teacher features are mixed at each location. The student decoder reads both this mixed map and the student’s original map.',
          heading: 'If some features change, does the prediction hold?',
          body: 'At each location, we sample the teacher or student encoder feature with equal probability. This produces the red-and-blue map in the figure. The student decoder reads the mixed map and, in a separate pass, the original student map.',
          note: 'A mean squared error loss compares the resulting segmentation predictions. This trains the student to give a consistent answer when its internal features are perturbed.'
        }
      ],
      creditLabel: 'Project role', credit: 'Third author · Yijing Zhou', responsibilities: 'Training code implementation and validation',
      detailLabel: 'From my project notes',
      roles: [
        ['From method design to training code', 'Our team chose SAM as the basis for semi-supervised segmentation. I built the teacher–student pipeline, integrated AdaLoRA, and proposed and implemented the patch-level contrastive module to align local regions across the two networks.'],
        ['Evaluating three imaging modalities', 'I led benchmark and ablation experiments on Kvasir-SEG, ACDC and ISIC 2018, then used t-SNE to examine the feature distributions with and without patch contrast.'],
        ['Writing up the experiments', 'I drafted the methods section from the code and experimental records. I worked with my supervisor and co-authors to revise the analysis and figures.']
      ]
    }
  };
  let stepIndex = 0;

  window.renderMethod = function renderMethod(lang) {
    const el = document.getElementById('method-body');
    if (!el) return;
    const t = languages[lang] || languages.zh;
    el.innerHTML = `<div class="sm-tabs" role="tablist" aria-label="${t.controls}">
      ${t.steps.map((s, i) => `<button type="button" role="tab" id="sm-tab-${i}" aria-controls="sm-panel">${s.tab}</button>`).join('')}
    </div>
    <div id="sm-panel" role="tabpanel" tabindex="0" class="sm-study">
      <figure class="sm-figure">
        <div class="sm-plate"><img class="sm-detail" alt=""></div>
        <figcaption><span class="sm-caption"></span>
          <button class="sm-full" type="button" aria-haspopup="dialog">${t.full}</button>
        </figcaption>
      </figure>
      <div class="sm-explanation"><h3></h3><p class="sm-body"></p><p class="sm-note"></p></div>
    </div>
    <dialog class="sm-dialog" aria-labelledby="sm-title">
      <div class="sm-bar"><b id="sm-title">${t.figure}</b><button class="sm-zoombtn" aria-pressed="false" type="button">${t.zoom}</button><button class="sm-close" type="button">${t.close}</button></div>
      <div class="sm-scroll" tabindex="0" aria-label="${t.figure}"><img src="assets/method-star-original.webp" alt="${t.alt}" width="2032" height="914" loading="lazy"></div>
    </dialog>`;
    const get = selector => el.querySelector(selector);
    const tabs = [...el.querySelectorAll('[role="tab"]')];
    function select(i, takeFocus = false) {
      stepIndex = i;
      const s = t.steps[i];
      get('.sm-detail').src = `assets/method-star-${s.image}.webp`;
      get('.sm-detail').alt = s.alt;
      get('.sm-caption').textContent = s.caption;
      get('.sm-explanation h3').textContent = s.heading;
      get('.sm-body').textContent = s.body;
      get('.sm-note').textContent = s.note;
      get('#sm-panel').setAttribute('aria-labelledby', tabs[i].id);
      tabs.forEach((button, j) => {
        button.setAttribute('aria-selected', String(j === i));
        button.tabIndex = j === i ? 0 : -1;
      });
      if (takeFocus) tabs[i].focus();
    }
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => select(index));
      tab.addEventListener('keydown', event => {
        const moves = {ArrowRight:(index + 1) % tabs.length, ArrowLeft:(index + tabs.length - 1) % tabs.length, Home:0, End:tabs.length - 1};
        if (!(event.key in moves)) return;
        event.preventDefault();
        select(moves[event.key], true);
      });
    });
    select(stepIndex);

    const dialog = get('.sm-dialog');
    const full = get('.sm-full');
    const zoom = get('.sm-zoombtn');
    function zoomFigure(actualSize) {
      dialog.classList.toggle('sm-actual', actualSize);
      zoom.setAttribute('aria-pressed', String(actualSize));
      zoom.textContent = actualSize ? t.fit : t.zoom;
      get('.sm-scroll').scrollTo(0,0);
    }
    full.addEventListener('click', () => {
      zoomFigure(false);
      dialog.showModal();
      get('.sm-close').focus();
    });
    zoom.addEventListener('click', () => zoomFigure(!dialog.classList.contains('sm-actual')));
    get('.sm-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => full.focus());
  };

  window.renderRole = function renderRole(lang) {
    const el = document.getElementById('role-body');
    if (!el) return;
    const t = languages[lang] || languages.zh;
    el.innerHTML = `<div class="sm-role">
      <aside class="sm-credit"><p>${t.creditLabel}</p><h3>${t.credit}</h3><p class="sm-credit-statement">${t.responsibilities}</p></aside>
      <div class="sm-record"><p class="sm-record-label">${t.detailLabel}</p>
        ${t.roles.map(([title, body]) => `<section><h3>${title}</h3><p>${body}</p></section>`).join('')}
      </div>
    </div>`;
  };
})();
