(() => {
  "use strict";
  const workshop = document.getElementById("sorting");
  if (!workshop) return;

  const get = (selector) => workshop.querySelector(selector);
  const en = document.documentElement.lang === "en";
  const choices = {
    1: { label: "纸巾", category: "纸巾", pin: "PB0", timer: "1600 / 2490" },
    2: { label: "易拉罐", category: "易拉罐", pin: "PC2", timer: "1350 / 2480" },
    3: { label: "废电池", category: "有害", pin: "PB1", timer: "1000 / 2300" },
    4: { label: "香蕉皮", category: "厨余", pin: "PC4", timer: "1200 / 1800" },
    5: { label: "纸箱", category: "纸箱", pin: "PC3", timer: "2000 / 2300" },
    6: { label: "碎瓷片", category: "其他", pin: "PC0", timer: "1800 / 2000" }
  };
  if (en) {
    const names = {
      1: ["tissue", "tissue"], 2: ["can", "can"], 3: ["battery", "hazardous waste"],
      4: ["banana peel", "food waste"], 5: ["box", "cardboard"], 6: ["ceramic shard", "other waste"]
    };
    for (const [id, item] of Object.entries(choices)) [item.label, item.category] = names[id];
  }
  const input = get("#sort-item");
  const slider = get("#sort-votes");
  const stage = get(".sort-stage");
  const status = get("#sort-status");
  const drop = get("#sort-drop");
  const label = drop.lastElementChild;
  const dropText = label.textContent;
  const piece = get(".sort-piece");
  const prop = get(".sort-prop");
  const track = get(".sort-item-track");
  const pockets = Array.from(workshop.querySelectorAll("[data-pocket]"));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let timers = [];
  let busy = false;

  function readyAsset() {
    track.classList.toggle("has-prop", prop.complete && prop.naturalWidth > 0);
  }
  prop.addEventListener("load", readyAsset);
  prop.addEventListener("error", readyAsset);
  pockets.forEach((pocket) => {
    pocket.addEventListener("click", () => {
      input.value = pocket.dataset.pocket;
      renderSetup(true);
    });
    const picture = document.createElement("img");
    picture.alt = "";
    picture.decoding = "async";
    picture.addEventListener("load", () => pocket.classList.add("with-prop"));
    picture.addEventListener("error", () => picture.hidden = true);
    picture.src = "assets/item-" + pocket.dataset.pocket + ".webp";
    pocket.prepend(picture);
  });

  function stopTimers() {
    timers.forEach(clearTimeout);
    timers = [];
    busy = false;
    drop.removeAttribute("aria-disabled");
  }

  function renderSetup(announce) {
    stopTimers();
    const id = input.value;
    const profile = choices[id];
    const votes = Number(slider.value);
    const accepted = votes >= 24;
    const character = accepted ? id : "0";
    const hex = character.charCodeAt(0).toString(16).toUpperCase();
    stage.dataset.stage = "idle";
    piece.dataset.kind = id;
    const src = "assets/item-" + id + ".webp";
    if (prop.getAttribute("src") !== src) {
      track.classList.remove("has-prop");
      prop.src = src;
    }
    readyAsset();
    pockets.forEach((pocket) => {
      const active = pocket.dataset.pocket === id;
      pocket.classList.toggle("is-target", active);
      pocket.setAttribute("aria-pressed", String(active));
      if (!active) return;
      const x = parseFloat(pocket.style.getPropertyValue("--x")) - 50;
      const y = parseFloat(pocket.style.getPropertyValue("--y")) - 50;
      stage.style.setProperty("--move-x", x + "%");
      stage.style.setProperty("--move-y", y + "%");
      stage.style.setProperty("--tilt", Math.sign(x) * 10 + "deg");
    });
    slider.style.setProperty("--filled", (votes / 30 * 100) + "%");
    slider.setAttribute("aria-valuetext", en ? votes + " of 30 frames" : votes + " 票，共 30 帧");
    get("#sort-votes-out").firstChild.textContent = votes + " ";
    get("#sort-boundary").textContent = en
      ? (votes === 24 ? "Try 23 votes" : "Try 24 votes")
      : (votes === 24 ? "试试 23 票" : "试试 24 票");
    get("#sort-code").textContent = "'" + character + "' · 0x" + hex;
    get("#sort-gpio").textContent = accepted ? profile.pin + " · LOW" : (en ? "Idle" : "待机状态");
    get("#sort-timer").textContent = accepted ? profile.timer : "1450 / 2350";
    get("#sort-forward").textContent = accepted ? hex + " 0D 0A" : (en ? "No class sent" : "无类别上报");
    label.textContent = dropText;
    if (announce) status.textContent = en
      ? "The " + profile.label + " is on the tray. Press Drop to see what happens."
      : profile.label + "已放到平台上，按下投放查看结果。";
  }

  function finish() {
    stopTimers();
    label.textContent = en ? "Drop again" : "再次投放";
  }

  function run() {
    if (busy) return;
    stopTimers();
    const id = input.value;
    const votes = Number(slider.value);
    const accepted = votes >= 24;
    const profile = choices[id];
    const later = (ms, fn) => timers.push(setTimeout(fn, ms));
    const quick = reducedMotion.matches;
    busy = true;
    drop.setAttribute("aria-disabled", "true");
    stage.dataset.stage = "scan";
    label.textContent = en ? "Scanning…" : "识别中…";
    status.textContent = en ? "The K210 is counting votes from 30 frames." : "K210 正在统计这 30 帧的分类结果。";
    later(quick ? 30 : 680, () => {
      if (!accepted) {
        stage.dataset.stage = "paused";
        status.textContent = en
          ? votes + " out of 30 is below the 24-vote threshold. The K210 sends '0' and the tray stays still."
          : votes + " / 30 票，低于 24 票。输出空类别 '0'，平台保持待机。";
        finish();
        return;
      }
      stage.dataset.stage = "open";
      label.textContent = en ? "Sorting…" : "分拣中…";
      status.textContent = en
        ? votes + " of 30 votes. The STM32 selects the " + profile.category + " gate."
        : votes + " / 30 票通过，STM32 选中" + profile.category + "侧门。";
    });
    if (!accepted) return;
    later(quick ? 65 : 1280, () => {
      stage.dataset.stage = "travel";
      status.textContent = en
        ? "Both servos tilt the tray. The " + profile.label + " slides toward its bin."
        : "双舵机向目标调整，" + profile.label + "滑向对应的收集桶。";
    });
    later(quick ? 100 : 2010, () => {
      stage.dataset.stage = "landed";
      status.textContent = en
        ? "The " + profile.label + " landed in the " + profile.category + " bin. This run used compare values of " + profile.timer + "."
        : profile.label + "已落入" + profile.category + "桶。本次模拟使用比较值 " + profile.timer + "。";
      finish();
    });
  }
  input.addEventListener("change", () => renderSetup(true));
  slider.addEventListener("input", () => renderSetup(false));
  slider.addEventListener("change", () => renderSetup(true));
  get("#sort-boundary").addEventListener("click", () => {
    slider.value = Number(slider.value) === 24 ? 23 : 24;
    renderSetup(true);
  });
  drop.addEventListener("click", run);
  renderSetup(false);
})();
