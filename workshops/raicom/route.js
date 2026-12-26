(function () {
  "use strict";

  const workshop = document.getElementById("route-workshop");
  if (!workshop) return;
  const en = document.documentElement.lang === "en";
  const text = (zh, english) => en ? english : zh;
  const replay = text("回放取块方向", "Replay pickup");

  const areas = {
    A: { x: 70, y: 53, label: text("出发区", "Start") },
    B: { x: 370, y: 53, label: text("收取区", "Drop-off") },
    C: { x: 370, y: 297, label: text("收取区", "Drop-off") },
    D: { x: 70, y: 297, label: text("收取区", "Drop-off") }
  };
  const bay = { x: 158, y: 116, size: 117 };
  const midX = bay.x + bay.size / 2;
  const midY = bay.y + bay.size / 2;
  const candidates = {
    1: { x: midX, y: bay.y, edge: text("上边", "top edge") },
    2: { x: bay.x + bay.size, y: midY, edge: text("右边", "right edge") },
    3: { x: midX, y: bay.y + bay.size, edge: text("下边", "bottom edge") },
    4: { x: bay.x, y: midY, edge: text("左边", "left edge") }
  };
  const symbols = `
    <symbol id="felt-bear" viewBox="0 0 28 28">
      <g fill="#986440" stroke="#643f2a" stroke-width="1.3"><circle cx="7" cy="7" r="4"/><circle cx="21" cy="7" r="4"/><ellipse cx="14" cy="15" rx="10" ry="9"/></g>
      <ellipse cx="14" cy="18" rx="4.5" ry="3.5" fill="#ddb486"/><g fill="#442f26"><circle cx="10.5" cy="13" r="1.2"/><circle cx="17.5" cy="13" r="1.2"/><ellipse cx="14" cy="16.5" rx="1.8" ry="1.2"/></g>
    </symbol>
    <symbol id="felt-clock" viewBox="0 0 28 28">
      <circle cx="14" cy="14" r="10" fill="#f5f0d8" stroke="#507d75" stroke-width="2.6"/><path d="M14 6v2m8 6h-2m-6 8v-2m-8-6h2M14 10v4l4 2" fill="none" stroke="#42665b" stroke-linecap="round" stroke-width="1.6"/>
    </symbol>
    <symbol id="felt-cup" viewBox="0 0 28 28">
      <path d="M5 7h14v7c0 4-3 7-7 7s-7-3-7-7z" fill="#a65e43" stroke="#75452e" stroke-width="1.3"/><path d="M19 9h2c5 0 4 8-2 8M6 23h15" fill="none" stroke="#805339" stroke-width="2" stroke-linecap="round"/><path d="M8 10v4" stroke="#f7c8a1" stroke-linecap="round"/>
    </symbol>
    <symbol id="felt-banana" viewBox="0 0 28 28">
      <path d="M4 15c6 5 16 3 19-10l2 1c1 11-4 18-12 18-4 0-8-3-9-7z" fill="#ecc052" stroke="#795627" stroke-width="1.3" stroke-linejoin="round"/><path d="M6 17c7 5 14 1 17-6" fill="none" stroke="#b78632"/><path d="m22 6 1-3 2 1-1 3" fill="#7b7642"/>
    </symbol>`;
  const kinds = ["bear", "clock", "cup", "cup", "bear", "clock", "clock", "cup", "bear"];
  const goods = kinds.map(function (kind, i) {
    const x = 172 + (i % 3) * 31;
    const y = 130 + Math.floor(i / 3) * 31;
    return `<g class="fw-goods" transform="translate(${x} ${y})">
      <rect class="fw-block-edge" x="0" y="2" width="27" height="27" rx="4"/>
      <rect class="fw-block" width="27" height="26" rx="4"/>
      <use href="#felt-${kind}" x="2" y="1" width="23" height="23"/></g>`;
  }).join("");
  const zones = Object.entries(areas).map(function ([name, point]) {
    return `<g class="fw-zone fw-zone-${name}" transform="translate(${point.x} ${point.y})">
      <rect class="fw-patch-shadow" x="-39" y="-28" width="78" height="59" rx="9"/>
      <rect class="fw-patch" x="-39" y="-30" width="78" height="59" rx="9"/>
      <rect class="fw-seam" x="-34" y="-25" width="68" height="49" rx="6"/>
      <text text-anchor="middle" x="0" y="2">${name}</text>
      <text class="fw-zone-role" text-anchor="middle" x="0" y="19">${point.label}</text></g>`;
  }).join("");
  const pins = Object.entries(candidates).map(function ([name, p]) {
    return `<g class="fw-pin" data-pin="${name}" transform="translate(${p.x} ${p.y})">
      <circle class="fw-pin-edge" r="10.5"/><circle class="fw-pin-thread" r="7.5"/>
      <text y="3.7" text-anchor="middle">${name}</text></g>`;
  }).join("");
  const cells = kinds.map(function (_, i) {
    return `<rect x="${172 + i % 3 * 31}" y="${130 + Math.floor(i / 3) * 31}" width="27" height="27" rx="3"/>`;
  }).join("");
  const fig = `<svg class="fw-map" viewBox="0 0 440 350" role="img" aria-labelledby="fw-map-title fw-map-desc">
    <title id="fw-map-title">${text("夺宝奇兵观测点与取块方向", "Treasure Hunt observation points and pickup route")}</title><desc id="fw-map-desc"></desc>
    <defs>${symbols}
      <g id="felt-target"><rect class="fw-block-edge" x="-13.5" y="-11.5" width="27" height="26" rx="4"/>
        <rect class="fw-block" x="-13.5" y="-13.5" width="27" height="26" rx="4"/>
        <use href="#felt-bear" x="-11.5" y="-12" width="23" height="23"/></g>
    </defs>
    <rect class="fw-board" x="5" y="5" width="430" height="340" rx="15"/>
    <rect class="fw-board-seam" x="12" y="12" width="416" height="326" rx="11"/>
    <g class="fw-bay"><rect x="${bay.x}" y="${bay.y}" width="${bay.size}" height="${bay.size}" rx="10"/><rect x="${bay.x+4}" y="${bay.y+4}" width="${bay.size-8}" height="${bay.size-8}" rx="7"/></g>
    <g class="fw-opening">${goods}
    <g class="fw-topping" transform="translate(211 155) rotate(-6 14 14)">
      <rect x="0" y="3" width="27" height="25" rx="4" fill="#8d7952"/>
      <rect width="27" height="25" rx="4" fill="#fff1bd" stroke="#a17a3a"/>
      <use href="#felt-banana" x="1" y="0" width="24" height="24"/></g></g>
    <g class="fw-lines" aria-hidden="true"></g>${zones}
    <text class="fw-bay-title" x="216" y="90" text-anchor="middle">${text("夹取区", "Pickup area")}</text>
    <g class="fw-candidates">${pins}</g>
    <g class="fw-final">
      <g class="fw-cells">${cells}</g>
      <g transform="translate(247.5 205.5)"><g class="fw-target">
        <use href="#felt-target"/></g></g>
      <path class="fw-forward" d="M310 268 L269 227"/>
      <path class="fw-arrow" d="m292 258 -1-9 9 1"/>
      <circle class="fw-stop-mark" cx="269" cy="227" r="4"/>
      <circle class="fw-start-mark" cx="310" cy="268" r="6"/>
      <path class="fw-stitch-leader" d="M310 277v16h-72"/>
      <text class="fw-corner-label" x="232" y="297" text-anchor="end">${text("C 侧起点", "Start near C")}</text>
      <path class="fw-stitch-leader" d="M280 224l16-19h24"/>
      <text class="fw-corner-label" x="325" y="209">${text("停车位", "Stop here")}</text>
      <g class="fw-rover-position"><g class="fw-rover" transform="rotate(-45)">
        <path class="fw-fov" d="M0 -11 -43 -84 43 -84 Z"/>
        <g class="fw-tool"><path d="M0 -8v-24"/><circle cx="0" cy="-32" r="3.2"/></g>
        <rect x="-15" y="-8" width="5" height="15" rx="2" fill="#574d37"/>
        <rect x="10" y="-8" width="5" height="15" rx="2" fill="#574d37"/>
        <rect x="-11" y="-12" width="22" height="25" rx="6" fill="#d9a44f" stroke="#795427" stroke-width="1.8"/>
        <rect x="-7" y="-8" width="14" height="16" rx="4" fill="none" stroke="#ffe9b6" stroke-dasharray="2 2"/>
        <circle cx="0" cy="-8" r="3" fill="#284d44"/><circle cx="-.7" cy="-8.8" r=".9" fill="#d2e6ce"/>
      </g></g>
    </g></svg>`;
  workshop.innerHTML = `
    <div class="fw-workshop" data-mode="final" data-step="ready">
      <figure class="fw-figure">
        <div class="fw-stitched-field">${fig}</div>
        <figcaption class="fw-figcaption"></figcaption>
      </figure>
      <div class="fw-console">
        <div class="fw-modes" role="group" aria-label="${text("选择观测方案", "Select an observation plan")}">
          <button type="button" data-view="compare">${text("四个候选点", "Four options")}</button>
          <button type="button" data-view="final">${text("现场取块", "Match route")}</button>
        </div>
        <div class="fw-selector" role="group" aria-label="${text("选择夹取区边上的候选点", "Choose a point on the edge of the pickup area")}">
          ${Object.keys(candidates).map(function (n) {
            const label = text(`比较候选点 ${n}，夹取区${candidates[n].edge}`, `Compare point ${n} on the ${candidates[n].edge} of the pickup area`);
            return `<button type="button" data-pick="${n}" aria-label="${label}">${n}</button>`;
          }).join("")}
        </div>
        <div class="fw-reading" aria-live="polite" aria-atomic="true">
          <strong class="fw-current"></strong><p class="fw-explanation"></p>
        </div>
        <div class="fw-playbox">
          <ol class="fw-sequence" aria-label="${text("取块动作", "Pickup sequence")}"><li>${text("斜向接近", "Approach")}</li><li>${text("边缘停靠", "Stop")}</li><li>${text("伸臂提起", "Reach and lift")}</li></ol>
          <button class="fw-play" type="button"><span aria-hidden="true">▶</span> <span class="fw-play-label">${replay}</span></button>
        </div>
        <p class="fw-banana-note"><svg viewBox="0 0 28 28" aria-hidden="true"><use href="#felt-banana"/></svg><span>${text("开局时，中央二层的香蕉方块固定送往 <b>A 区</b>。", "The banana block starts on top of the center block. It always goes to <b>Zone A</b>.")}</span></p>
      </div>
    </div>`;

  const panel = workshop.querySelector(".fw-workshop");
  const heading = panel.querySelector(".fw-current");
  const note = panel.querySelector(".fw-explanation");
  const play = panel.querySelector(".fw-play");
  const playLabel = play.querySelector(".fw-play-label");
  const mapDesc = panel.querySelector("#fw-map-desc");
  const lines = panel.querySelector(".fw-lines");
  const caption = panel.querySelector(".fw-figcaption");
  const steps = Array.from(panel.querySelectorAll(".fw-sequence li"));
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let selected = "1";
  let timer = 0;

  function explain(title, message) {
    heading.textContent = title;
    note.textContent = message;
    mapDesc.textContent = en
      ? "Clockwise from the top left, A is the brown start zone and B, C and D are green drop-off zones. " + title + ". " + message
      : "A 是棕色出发区，B、C、D 是绿色收取区，四区从左上角顺时针排列。" + title + "。" + message;
  }
  function compare(name) {
    selected = name;
    const from = candidates[name];
    lines.innerHTML = ["B", "C", "D"].map(function (target) {
      const to = areas[target];
      return `<path d="M${from.x} ${from.y} L${to.x} ${to.y}"/>`;
    }).join("");
    panel.querySelectorAll("[data-pick]").forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.dataset.pick === name));
    });
    panel.querySelectorAll("[data-pin]").forEach(function (pin) {
      pin.classList.toggle("fw-selected", pin.dataset.pin === name);
    });
    explain(text("候选点 " + name + " · 夹取区", "Point " + name + " · ") + from.edge,
      text("三条虚线标出从该候选点分别前往 B、C、D 收取区的方向。", "The dashed lines lead from this observation point to the drop-off zones B, C and D."));
  }
  function stop() {
    window.clearTimeout(timer);
    timer = 0;
    play.removeAttribute("aria-disabled");
  }
  function choose(mode) {
    stop();
    panel.dataset.mode = mode;
    panel.dataset.step = "ready";
    playLabel.textContent = replay;
    steps.forEach(function (item) { item.removeAttribute("aria-current"); });
    panel.querySelectorAll("[data-view]").forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.dataset.view === mode));
    });
    if (mode === "compare") {
      caption.textContent = text("原方案 · 四个候选点沿夹取区四边顺时针编号", "Original plan · Four observation points numbered clockwise around the grid.");
      compare(selected);
    } else {
      caption.textContent = text("方位依据赛场录像校准（02:40–03:27）；回放仅标本次目标块，距离与时长为示意。", "The orientation matches the footage at 02:40–03:27. Only the target block is shown. Distances and timing are approximate.");
      explain(text("从 C 侧外角斜向取块", "Diagonal pickup from C"),
        text("从右下角点向九宫格中心斜向前进，沿途采图。小车在近侧边缘停住，随后伸出机械臂取起普通方块。", "The robot takes pictures as it heads from the lower right toward the center. It stops at the near edge of the grid and reaches in for a standard block."));
    }
  }
  const sequence = [
    { phase: "moving", index: 0, title: text("斜向接近", "Approach diagonally"), text: text("车头和相机都朝向夹取区。底盘从 C 侧向左上方靠近，沿途观察方块。", "The robot and camera face the grid. The robot moves up and left from C, scanning the blocks along the way."), duration: 1600 },
    { phase: "stopped", index: 1, title: text("边缘停靠", "Stop at the edge"), text: text("底盘停在九宫格的近侧边缘，保持朝向。目标方块已进入机械臂的工作范围。", "The robot stops at the near edge without turning. The target block is now within reach."), duration: 850 },
    { phase: "reaching", index: 2, title: text("伸臂取块", "Reach for the block"), text: text("底盘保持静止，机械臂向前伸出，让末端从上方接触目标方块。", "The base stays still as the arm extends to touch the top of the block."), duration: 850 },
    { phase: "lifting", index: 2, title: text("提起方块", "Lift the block"), text: text("末端带起方块，方块离开原来的格位。", "The tool lifts the block clear of its square."), duration: 650 }
  ];
  function highlight(index) {
    steps.forEach(function (step, i) {
      if (i === index) step.setAttribute("aria-current", "step");
      else step.removeAttribute("aria-current");
    });
  }
  function finish() {
    stop();
    panel.dataset.step = "done";
    highlight(2);
    playLabel.textContent = text("再次回放", "Play again");
    explain(text("已提起方块", "Block lifted"), text("小车由 C 侧外角斜向接近，在格区边缘停住。机械臂完成最后一段距离，将方块提起。", "The robot approached diagonally from C and stopped at the edge of the grid. The arm covered the last stretch and lifted the block."));
  }
  function advance(index) {
    if (index === sequence.length) { finish(); return; }
    const stage = sequence[index];
    panel.dataset.step = stage.phase;
    highlight(stage.index);
    explain(stage.title, stage.text);
    timer = window.setTimeout(function () { advance(index + 1); }, stage.duration);
  }
  play.addEventListener("click", function () {
    if (timer || panel.dataset.mode !== "final") return;
    if (motion.matches) { finish(); return; }
    panel.dataset.step = "ready";
    // Return the drawing to its starting position before replaying.
    panel.querySelector(".fw-rover-position").getBoundingClientRect();
    play.setAttribute("aria-disabled", "true");
    playLabel.textContent = text("正在回放", "Replaying…");
    advance(0);
  });
  panel.querySelectorAll("[data-view]").forEach(function (button) {
    button.addEventListener("click", function () { choose(button.dataset.view); });
  });
  panel.querySelectorAll("[data-pick]").forEach(function (button) {
    button.addEventListener("click", function () { compare(button.dataset.pick); });
  });
  motion.addEventListener("change", function () { if (motion.matches && timer) finish(); });
  choose("final");
}());
