"use strict";
const pins = Array.from(document.querySelectorAll(".figure-stage [data-part]"));
const partText = document.getElementById("part-text");
const english = document.documentElement.lang === "en";
const firstNote = partText.textContent;
const notes = english ? {
  camera: "Camera · The K210 counts votes from 30 frames and picks the class with the most votes.",
  tray: "Tilting platform · The controller moves two servos together to tip the tray in one of six directions."
} : {
  camera: "视觉镜头 · K210 汇总 30 帧结果，选出得票最多的类别。",
  tray: "倾倒平台 · 主控让两只舵机协作，选择六个倾倒方向之一。"
};
for (const pin of pins) {
  pin.addEventListener("click", () => {
    const opening = pin.getAttribute("aria-pressed") !== "true";
    for (const other of pins) other.setAttribute("aria-pressed", String(opening && pin === other));
    partText.textContent = opening ? notes[pin.dataset.part] : firstNote;
  });
}

const albumImage = document.getElementById("album-image");
const albumSwap = document.getElementById("album-swap");
const albumCaption = document.getElementById("album-caption");
const sorter = {alt:albumImage.alt, title:albumCaption.textContent, action:albumSwap.textContent};
const boardPhoto = english
  ? {alt:"Camera board, lens and fill light inside the sorter", title:"Camera board", action:"See sorter"}
  : {alt:"分拣仓内的视觉板、镜头和补光灯", title:"仓内视觉板", action:"看整机"};
albumSwap.addEventListener("click", () => {
  const board = albumImage.getAttribute("src") === "assets/hero.webp";
  albumImage.src = board ? "assets/board.webp" : "assets/hero.webp";
  const photo = board ? boardPhoto : sorter;
  albumImage.alt = photo.alt;
  albumCaption.textContent = photo.title;
  albumSwap.textContent = photo.action;
});
const film = document.querySelector("#film video");
for (const cue of document.querySelectorAll("[data-seek]")) {
  cue.addEventListener("click", () => {
    film.currentTime = Number(cue.dataset.seek);
    film.play().catch(() => film.focus());
  });
}
