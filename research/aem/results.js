(() => {
  "use strict";

  // Task labels follow the accepted manuscript. Each cell is a success rate (%).
  const robotwin = [
    [["交接积木", "Handover Block"], "48.67±2.89", "37.00±2.65", "98.67±2.31", "6.67±2.52", "46.33±2.52"],
    [["物体放入柜中", "Put Object Cabinet"], "42.00±3.61", "29.00±2.65", "56.00±3.46", "8.00±3.61", "48.67±2.08"],
    [["物体放入篮中", "Place Object Basket"], "61.00±2.65", "53.00±2.65", "78.67±2.31", "40.33±2.52", "44.67±3.06"],
    [["摆放鞋子", "Place Shoe"], "42.67±2.52", "40.33±2.52", "72.33±3.21", "32.00±3.61", "48.00±3.46"],
    [["堆叠两块积木", "Stack Blocks Two"], "18.67±3.79", "5.33±3.21", "14.33±2.08", "2.00±3.46", "11.33±2.08"],
    [["面包放入篮中", "Place Bread Basket"], "26.00±2.65", "19.33±3.51", "42.67±2.52", "18.00±4.36", "22.67±3.79"],
    [["将药瓶移到垫子上", "Move Pillbottle Pad"], "26.33±4.04", "9.00±3.61", "21.33±2.31", "1.00±1.73", "6.67±4.16"],
    [["抓取不同瓶子", "Pick Diverse Bottles"], "61.67±3.51", "61.00±2.65", "67.67±3.51", "1.67±1.53", "26.00±2.00"],
    [["将 A 放在 B 的左侧", "Place A2B Left"], "17.67±4.16", "6.67±3.21", "22.67±1.53", "2.00±3.46", "14.00±2.65"],
    [["旋转二维码", "Rotate QR Code"], "37.33±2.89", "29.33±2.52", "46.00±2.65", "9.33±2.31", "43.67±3.79"],
    [["扫描物体", "Scan Object"], "41.33±4.04", "38.67±3.06", "47.33±2.08", "1.67±1.53", "2.67±1.53"],
    [["平均", "Average"], "38.48±2.40", "29.88±2.20", "51.61±2.38", "11.15±2.30", "28.61±2.30"]
  ];
  const rmbench = [
    [["交换积木", "Swap Blocks"], "8.00±3.61", "30.33±2.08", "4.67±4.16", "21.00±2.00"],
    [["放回积木", "Put Back Block"], "0.00±0.00", "18.67±1.53", "0.00±0.00", "14.00±4.36"],
    [["试装电池", "Battery Try"], "12.00±3.00", "32.33±3.79", "5.00±3.61", "18.67±2.52"],
    [["覆盖积木", "Cover Blocks"], "0.00±0.00", "37.00±2.65", "0.00±0.00", "18.00±3.46"],
    [["积木排序", "Blocks Ranking"], "8.00±3.61", "24.33±1.53", "14.00±2.65", "15.33±4.16"],
    [["平均", "Average"], "5.60", "28.53", "4.73", "17.40"]
  ];
  const physical = [
    [["玉米放入盘中", "Place Corn to Plate"], "60", "95", "25", "85"],
    [["将鼠标转向前方", "Rotate Mouse Forward"], "50", "80", "20", "75"],
    [["放入积木并关抽屉", "Put Block into Drawer"], "20", "70", "0", "45"],
    [["平均", "Average"], "43.3", "81.7", "15.0", "68.3"]
  ];
  const ablation = [
    [["单帧 DP", "Single-frame DP"], "37.00±2.65", "53.00±2.65"],
    [["四帧 DP", "Four-frame DP"], "54.67±3.51", "64.33±2.52"],
    [["与策略联合训练 Mamba", "Jointly trained Mamba"], "59.00±2.65", "58.00±3.61"],
    [["仅用观测预训练", "Observation-only pretraining"], "65.00±3.00", "42.00±3.46"],
    [["DP + AEM", "DP + AEM"], "98.67±2.31", "78.67±2.31"]
  ];

  function renderResults(lang) {
    const host = document.getElementById("results-body");
    if (!host) return;
    const en = lang === "en";
    const t = (zh, english) => en ? english : zh;
    const openDetails = new Set(Array.from(host.querySelectorAll("details[open]"), el => el.id));
    // Keep the user's position in the same video when switching languages.
    const video = host.querySelector("#drawer-video");

    function cellValue(value) {
      const [mean, sd] = value.split("±");
      return sd ? `${mean}<span class="aem-sd"> ± ${sd}</span>` : mean;
    }

    function dataTable(title, headers, rows, columnGroups = "") {
      const headings = headers.map(label => `<th scope="col">${label}</th>`).join("");
      const body = rows.map(([labels, ...cells]) => {
        const isAverage = labels[1] === "Average";
        return `<tr${isAverage ? ' class="aem-average"' : ""}><th scope="row">${t(...labels)}</th>
          ${cells.map(value => `<td>${cellValue(value)}</td>`).join("")}</tr>`;
      }).join("");
      return `<div class="aem-table-scroll" tabindex="0" role="region" aria-label="${title}">
        <table><caption>${title}</caption><thead>${columnGroups}<tr>${headings}</tr></thead>
        <tbody>${body}</tbody></table></div>`;
    }

    function disclosure(id, title, table, note) {
      return `<details class="aem-disclosure" id="result-${id}" ${openDetails.has("result-" + id) ? "open" : ""}>
        <summary>${title}</summary><div class="aem-detail-body">${table}<p>${note}</p></div></details>`;
    }

    // Every pair shares a fixed 0–100% scale. Direct labels preserve comparisons without color.
    function pairedBars(title, before, after, baseline) {
      const bars = [[baseline, before], [baseline + " + AEM", after]].map(([name, rate], i) =>
        `<div class="aem-bar-row"><span>${name}</span>
          <span class="aem-bar-track" aria-hidden="true"><i class="${i ? "with-memory" : ""}" style="width:${rate}%"></i></span>
          <strong>${rate}%</strong></div>`
      ).join("");
      return `<div class="aem-pair"><h4>${title}</h4>${bars}</div>`;
    }

    const task = t("任务", "Task");
    const rate = t("成功率（%）", "Success rate (%)");
    const simNote = t("数值为 3 个独立随机种子的平均成功率 ± 样本标准差。每个种子取最佳检查点，评估 100 次。", "Values are means ± sample SD across three seeds. Each seed contributes its best checkpoint, evaluated over 100 rollouts.");
    const rHeader = [task, "DP", "DP + AEM", "ManiFlow", "ManiFlow + AEM"];
    const physicalGroups = `<tr><td></td><th scope="colgroup" colspan="2">${t("标准场景", "Standard")}</th><th scope="colgroup" colspan="2">${t("加入干扰物", "With distractors")}</th></tr>`;
    const tables = [
      disclosure("robotwin", t("RoboTwin 2.0 · 11 项操作任务", "RoboTwin 2.0 · 11 manipulation tasks"),
        dataTable(t("表 I · 各任务", "Table I · ") + rate, [task, "MTIL", ...rHeader.slice(1)], robotwin),
        simNote + t(" MTIL 使用完整交互历史。", " MTIL uses the full interaction history.")),
      disclosure("rmbench", t("RMBench · 5 项依赖记忆的任务", "RMBench · 5 memory-dependent tasks"),
        dataTable(t("表 IV · 各任务", "Table IV · ") + rate, rHeader, rmbench), simNote),
      disclosure("physical", t("Franka 真机 · 3 项桌面任务", "Franka robot · 3 tabletop tasks"),
        dataTable(t("表 IX · 两种条件下的", "Table IX · ") + rate, [task, "DP", "DP + AEM", "DP", "DP + AEM"], physical, physicalGroups),
        t("每个任务采集 100 条遥操作示范；每种策略在每个任务、每种条件下测试 20 次。干扰场景保留目标及其位置，在桌上加入额外物体。", "Each task has 100 teleoperated demonstrations. Each policy was tested on 20 trials per task and condition. Distractors were added to the tabletop while target objects and poses stayed fixed.")),
      disclosure("ablation", t("消融实验 · 历史帧、动作与预训练", "Ablations · history, actions and pretraining"),
        dataTable(t("表 V、VI 选项 · ", "Selected conditions from Tables V and VI · ") + rate,
          [t("设置", "Condition"), t("交接积木", "Handover Block"), t("物体放入篮中", "Place Object Basket")], ablation),
        t("四帧 DP 在两项任务上的平均成功率为 59.50%，单帧当前观测配合 AEM 的平均成功率为 88.67%。另外两组对照分别检验预训练和历史动作的作用。", "Four-frame DP averaged 59.50% across the two tasks. A single current observation paired with AEM averaged 88.67%. The two other controls test pretraining and the inclusion of past actions."))
    ].join("");

    const frames = [
      ["start", t("积木在桌上", "Block on the table")],
      ["middle", t("把积木移向抽屉", "Carrying it to the drawer")],
      ["end", t("抽屉已关上", "Drawer closed")]
    ].map(([file, label]) =>
      `<div class="aem-still"><img loading="lazy" alt="" src="assets/drawer-${file}.webp"><span>${label}</span></div>`
    ).join("");

    host.innerHTML = `<div class="aem-results">
      <div class="aem-ablation-lead">
        <div><h3>${t("把动作也记下来，有什么用？", "What does remembering the action add?")}</h3>
          <p>${t("我想知道，交接积木时，多看几帧是否已经足够。我用相同的下游任务比较两种预训练设置。一种只用历史观测，另一种也记录机械臂当时执行的动作。", "I wanted to know whether a history of images was enough to hand a block from one arm to the other. I compared pretraining on observations alone with pretraining on observations paired with the robot’s actions, then tested both on the same handover task.")}</p></div>
        <div class="aem-ablation-outcome"><p>${t("交接积木 · 平均成功率", "Handover Block · mean success rate")}</p>
          <div class="aem-big-pair"><div><strong>65.00<span>%</span></strong><span>${t("仅用历史观测", "Observations only")}</span></div>
          <div><strong>98.67<span>%</span></strong><span>${t("观测与动作 · AEM", "Observations + actions · AEM")}</span></div></div>
          <p class="aem-trial-note">${t("3 个独立随机种子，每个最佳检查点评估 100 次", "Three seeds, 100 rollouts per best checkpoint")}</p></div>
      </div>
      <section class="aem-rollout">
        <figure class="aem-video-wrap"><video id="drawer-video" controls playsinline preload="none" poster="assets/drawer-poster.webp" width="968" height="864" aria-label="${t("积木入抽屉实验，左侧 DP，右侧 DP + AEM", "Block-into-drawer trial, DP on the left and DP + AEM on the right")}"><source src="assets/drawer-demo.mp4" type="video/mp4"></video>
          <figcaption>${t("真机对照录像 · 左侧 DP，右侧 DP + AEM", "Physical trial footage · DP on the left, DP + AEM on the right")}</figcaption>
        </figure>
        <div class="aem-case"><h3>${t("放入积木，再关上抽屉", "Place the block, then close the drawer")}</h3>
          <p>${t("松开积木后，机械臂还要把抽屉推回原位。每种策略在每种场景下测试 20 次。", "After releasing the block, the arm must push the drawer shut. Each policy was tested in 20 trials per condition.")}</p>
          <div class="aem-drawer-pairs">${pairedBars(t("标准场景成功率", "Standard scene success"), "20", "70", "DP")}
            ${pairedBars(t("加入干扰物后的成功率", "Success with distractors"), "0", "45", "DP")}</div>
        </div>
        <div class="aem-frame-strip"><p>${t("右侧 DP + AEM 试验的三个关键帧", "Three frames from the DP + AEM trial on the right")}</p>
          <div class="aem-stills">${frames}</div></div>
      </section>
      <div class="aem-chart-grid">
        <article><h3>RoboTwin 2.0</h3>
          <p>${t("11 项仿真操作任务的平均成功率", "Mean success across 11 simulated manipulation tasks")}</p>
          ${pairedBars("Diffusion Policy", "29.88", "51.61", "DP")}
          ${pairedBars("ManiFlow", "11.15", "28.61", "ManiFlow")}</article>
        <article><h3>RMBench</h3>
          <p>${t("5 项依赖记忆的任务的平均成功率", "Mean success across 5 memory-dependent tasks")}</p>
          ${pairedBars("Diffusion Policy", "5.60", "28.53", "DP")}
          ${pairedBars("ManiFlow", "4.73", "17.40", "ManiFlow")}</article>
        <article><h3>${t("Franka 真机", "Franka robot")}</h3>
          <p>${t("3 项桌面操作任务的平均成功率", "Mean success across 3 physical tabletop tasks")}</p>
          ${pairedBars(t("标准场景", "Standard scene"), "43.3", "81.7", "DP")}
          ${pairedBars(t("加入干扰物", "With distractors"), "15.0", "68.3", "DP")}</article>
      </div>
      <div class="aem-task-tables">${tables}</div>
    </div>`;

    if (video) {
      const replacement = host.querySelector("#drawer-video");
      video.setAttribute("aria-label", replacement.getAttribute("aria-label"));
      replacement.replaceWith(video);
    }
  }

  window.renderResults = renderResults;
})();
