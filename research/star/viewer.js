(() => {
  const state = { sample: 2, opacity: 64, outline: true };
  const copy = {
    zh: {
      name: "Kvasir-SEG 息肉分割图像对照",
      sample: "样本",
      sampleButton: n => `样本 ${n}，论文图 3 第 ${n} 行`,
      source: "原始内镜图像",
      prediction: "STAR 预测",
      reference: "人工标注边界",
      opacity: "预测叠加强度",
      location: n => `论文图 3 · 第 ${n} 行`,
      recolor: "按原图掩膜叠色",
      alt: ["内镜图像，上部偏左可见隆起区域", "内镜图像，左上与右下各有一处标注区域", "内镜图像，中央偏左可见弯曲区域"]
    },
    en: {
      name: "Kvasir-SEG polyp segmentation comparison",
      sample: "Sample",
      sampleButton: n => `Sample ${n}, row ${n} in Fig. 3`,
      source: "Endoscopy image",
      prediction: "STAR prediction",
      reference: "Ground-truth outline",
      opacity: "Prediction opacity",
      location: n => `Paper Fig. 3 · row ${n}`,
      recolor: "Overlays from figure masks",
      alt: ["Endoscopic view with a raised area near the upper left", "Endoscopic view with annotated regions at the upper left and lower right", "Endoscopic view with a curved region left of center"]
    }
  };

  window.renderViewer = function renderViewer(language) {
    const root = document.getElementById("case-viewer");
    if (!root) return;
    const t = language === "en" ? copy.en : copy.zh;
    root.innerHTML = `
      <div class="cv-shell" role="region" aria-label="${t.name}">
        <div class="cv-head">
          <span class="cv-dataset"><i class="cv-icon" aria-hidden="true"></i>Kvasir-SEG</span>
          <div class="cv-samples" role="group" aria-label="${t.sample}">
            <span class="cv-sample-label">${t.sample}</span>
            ${[1, 2, 3].map(n => `<button type="button" data-sample="${n}" aria-label="${t.sampleButton(n)}">0${n}</button>`).join("")}
          </div>
        </div>
        <div class="cv-plates">
          <figure class="cv-plate">
            <div class="cv-viewport"><img class="cv-input" width="226" height="226" /></div>
            <figcaption>${t.source}</figcaption>
          </figure>
          <figure class="cv-plate">
            <div class="cv-viewport" role="img" aria-label="${t.prediction}">
              <img class="cv-base" alt="" width="226" height="226" />
              <img class="cv-layer cv-prediction" alt="" width="226" height="226" />
              <img class="cv-layer cv-truth" alt="" width="226" height="226" />
            </div>
            <figcaption><i class="cv-dot" aria-hidden="true"></i>${t.prediction}</figcaption>
          </figure>
        </div>
        <div class="cv-tools">
          <label class="cv-slider">
            <span>${t.opacity}</span>
            <input type="range" min="0" max="100" value="${state.opacity}" />
            <output>${state.opacity}%</output>
          </label>
          <label class="cv-legend">
            <input type="checkbox" ${state.outline ? "checked" : ""} />
            <i class="cv-outline-mark" aria-hidden="true"></i>
            <span>${t.reference}</span>
          </label>
        </div>
        <div class="cv-note"><span class="cv-figure-locator"></span><span>${t.recolor}</span></div>
      </div>`;

    const $ = selector => root.querySelector(selector);
    const buttons = [...root.querySelectorAll("[data-sample]")];
    const range = $('.cv-slider input');
    const checkbox = $('.cv-legend input');
    const output = $('.cv-slider output');
    const prediction = $('.cv-prediction');
    const truth = $('.cv-truth');

    function applySample() {
      const path = `assets/case-${state.sample}`;
      $('.cv-input').src = $('.cv-base').src = path + "-input.webp";
      $('.cv-input').alt = t.alt[state.sample - 1];
      prediction.src = path + "-star.png";
      truth.src = path + "-gt.png";
      $('.cv-figure-locator').textContent = t.location(state.sample);
      for (const button of buttons) button.setAttribute("aria-pressed", String(Number(button.dataset.sample) === state.sample));
    }

    function applyOpacity() {
      state.opacity = Number(range.value);
      output.value = state.opacity + "%";
      range.setAttribute("aria-valuetext", state.opacity + "%");
      prediction.style.opacity = state.opacity / 100;
      range.style.setProperty("--cv-progress", state.opacity + "%");
    }

    for (const button of buttons) {
      button.addEventListener("click", () => {
        state.sample = Number(button.dataset.sample);
        applySample();
      });
    }
    range.addEventListener("input", applyOpacity);
    checkbox.addEventListener("change", () => {
      state.outline = checkbox.checked;
      truth.hidden = !state.outline;
    });
    applySample();
    applyOpacity();
    truth.hidden = !state.outline;
  };
})();
