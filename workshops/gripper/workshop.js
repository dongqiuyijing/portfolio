"use strict";

const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
function selectPart(selected) {
  for (const tab of tabs) {
    const active = tab === selected;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute("aria-controls")).hidden = !active;
  }
}

for (const [index, tab] of tabs.entries()) {
  tab.addEventListener("click", () => selectPart(tab));
  tab.addEventListener("keydown", (event) => {
    const destinations = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1
    };
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    const next = tabs[destinations[event.key]];
    selectPart(next);
    next.focus();
  });
}

const viewer = document.getElementById("viewer");
const largeImage = document.getElementById("viewimg");
const viewTitle = document.getElementById("viewtitle");
const closeButton = document.getElementById("close-view");
let opener;
for (const button of document.querySelectorAll("[data-zoom]")) {
  button.addEventListener("click", () => {
    const source = button.querySelector("img");
    opener = button;
    largeImage.src = source.currentSrc || source.src;
    largeImage.alt = source.alt;
    viewTitle.textContent = source.alt;
    viewer.showModal();
    closeButton.focus();
  });
}
closeButton.addEventListener("click", () => viewer.close());
viewer.addEventListener("click", (event) => {
  if (event.target !== viewer) return;
  const box = viewer.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) viewer.close();
});
viewer.addEventListener("close", () => opener?.focus({preventScroll:true}));
