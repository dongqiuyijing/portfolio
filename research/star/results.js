(() => {
  "use strict";

  // Tables 1–3 supply the fixed-label comparisons. Table 11 holds the loss ablations.
  const datasets = {
    kvasir: {
      name: "Kvasir-SEG", table: 1, figure: 8,
      task: ["内镜图像中的息肉轮廓", "Polyp contours in endoscopic images"],
      labels: ["32 张有标注图像 · 4%", "32 labeled images · 4%"],
      sdcl: [66.41, 55.82, 58.76, 21.84], star: [71.26, 60.76, 54.83, 19.48],
      withoutContrast: 68.67
    },
    acdc: {
      name: "ACDC", table: 2, figure: 10,
      task: ["心脏 MRI 中的心室与心肌", "Ventricles and myocardium in cardiac MRI"],
      labels: ["3 个有标注病例 · 4%", "3 labeled cases · 4%"],
      sdcl: [78.75, 67.54, 8.09, 2.44], star: [81.32, 69.24, 7.93, 2.37],
      withoutContrast: 78.46
    },
    isic: {
      name: "ISIC2018", table: 3, figure: 9,
      task: ["皮肤镜图像中的病灶轮廓", "Lesion contours in dermoscopic images"],
      labels: ["12 张有标注图像 · 0.5%", "12 labeled images · 0.5%"],
      sdcl: [78.03, 68.37, 36.54, 15.93], star: [79.84, 69.74, 35.74, 15.37],
      withoutContrast: 78.42
    }
  };
  let datasetId = "kvasir";

  function evidencePanel(id, t) {
    const data = datasets[id];
    const metricNames = [
      t("Dice (%) ↑", "Dice (%) ↑"), t("Jaccard (%) ↑", "Jaccard (%) ↑"),
      "95HD ↓", "ASD ↓"
    ];
    const metricRows = metricNames.map((name, i) =>
      `<tr><th scope="row">${name}</th><td>${data.sdcl[i].toFixed(2)}</td><td>${data.star[i].toFixed(2)}</td></tr>`
    ).join("");
    const targetColors = id === "acdc"
      ? t("红、绿、蓝分别对应三个类别。", "Red, green and blue mark three classes.")
      : t("红色代表目标，蓝色代表背景。", "Red marks the target and blue marks the background.");
    return `<article class="star-dataset">
        <div class="star-dataset-title"><h3>${t(...data.task)}</h3>
          <p>${data.name}<span aria-hidden="true"> / </span>${t(...data.labels)}</p></div>
        <div class="star-evidence-grid">
          <div class="star-metric-sheet"><table>
            <caption>${t("固定标注量下的分割结果", "Segmentation at a fixed label budget")}</caption>
            <thead><tr><th scope="col">${t("指标", "Metric")}</th><th scope="col">SDCL</th><th scope="col">STAR</th></tr></thead>
            <tbody>${metricRows}</tbody></table>
            <p class="star-source">${t("论文表", "Paper Table ")}${data.table} · ${t("同一数据划分、同一标注比例", "Same data split and label budget")}</p>
            <p class="star-explanation">${t("Dice 与 Jaccard 衡量预测区域和人工标注的重合程度，数值越高越好。95HD 与 ASD 衡量边界距离，数值越低越好。", "Dice and Jaccard measure overlap with the annotated region. Higher values indicate closer overlap. For the boundary distances 95HD and ASD, lower values indicate closer contours.")}</p>
          </div>
          <div class="star-contrast-sheet"><h4>${t("加入对比学习后，Dice 怎样变化？", "How does contrastive learning affect Dice?")}</h4>
            <p>${t("保持一致性损失和特征扰动设置相同，只改变是否启用对比损失。", "Both runs keep the consistency loss and feature perturbation. The second run also includes the contrastive loss.")}</p>
            <dl class="star-pair"><div><dt>${t("无对比损失", "Without contrastive loss")}</dt><dd>${data.withoutContrast.toFixed(2)}<small>%</small></dd></div>
              <div><dt>${t("有对比损失", "With contrastive loss")}</dt><dd>${data.star[0].toFixed(2)}<small>%</small></dd></div></dl>
            <p class="star-source">${t("论文表 11 · Dice 增加", "Paper Table 11 · Dice increases by ")}${(data.star[0]-data.withoutContrast).toFixed(2)}${t(" 个百分点", " percentage points")}</p>
          </div>
        </div>
        <figure class="star-feature-print">
          <img src="assets/evidence-tsne-${id}.webp" loading="lazy" width="1045" height="515" alt="${t("左图为未加入对比学习的特征投影，右图为加入后的特征投影，右图不同类别的点更容易区分。", "Feature projections without contrastive learning on the left and with it on the right. The classes appear more separate on the right.")}">
          <figcaption><strong>${t("特征在图上的分布", "How the features cluster")}</strong>
            <span>${t("这组 t-SNE 图把高维特征投影到平面。左图未使用对比学习，右图加入了对比学习。", "These t-SNE plots project features into two dimensions. The left plot omits contrastive learning and the right includes it.")}${targetColors}</span>
            <small>${t("论文图", "Paper Fig. ")}${data.figure} · ${data.name}</small></figcaption>
        </figure>
      </article>`;
  }

  function renderResults(lang) {
    const host = document.getElementById("results-body");
    if (!host) return;
    const t = (zh, en) => lang === "en" ? en : zh;
    const options = Object.entries(datasets).map(([id, data]) =>
      `<label><input type="radio" name="star-evidence-dataset" value="${id}" ${id === datasetId ? "checked" : ""}><span>${data.name}</span></label>`
    ).join("");
    host.innerHTML = `<div class="star-results">
      <fieldset class="star-data-picker"><legend>${t("查看数据集", "Explore a dataset")}</legend><div>${options}</div></fieldset>
      <div class="star-data-panel">${evidencePanel(datasetId, t)}</div>
      <span class="star-screen-message" role="status"></span>
      <aside class="star-failure"><h3>${t("分数之外，哪些边界仍会漏掉？", "Which boundaries does the model still miss?")}</h3>
        <p>${t("在只标注 4% 的 Kvasir-SEG 实验中，左侧小息肉与周围组织对比度低，模型只找回了它的一部分。右侧大息肉轮廓不规则，预测出现了明显缺口。", "In the Kvasir-SEG experiment with 4% labels, the small polyp on the left has little contrast with nearby tissue and is only partly segmented. On the right, the irregular contour of a large polyp leaves gaps in the prediction.")}</p>
        <figure><img src="assets/evidence-failure.webp" width="1800" height="411" loading="lazy" alt="${t("两例息肉图像，各自并排显示原始图像、人工掩膜和 STAR 预测，预测的白色区域缺失部分目标。", "Two polyp cases, each showing the original image, annotated mask and STAR prediction. Parts of each target are missing from the predicted white areas.")}">
          <figcaption>${t("论文图 6 · 每组从左至右为原图、人工标注、STAR 预测。", "Paper Fig. 6 · Each group shows the input, reference mask and STAR prediction from left to right.")}</figcaption></figure>
      </aside></div>`;
    host.querySelector(".star-data-picker").addEventListener("change", event => {
      if (!Object.hasOwn(datasets, event.target.value)) return;
      datasetId = event.target.value;
      host.querySelector(".star-data-panel").innerHTML = evidencePanel(datasetId, t);
      host.querySelector(".star-screen-message").textContent = t("正在显示 ", "Showing ") + datasets[datasetId].name;
    });
  }
  window.renderResults = renderResults;
})();
