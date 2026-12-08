/* Cover page: a click on the name turns it over, English on one side and Chinese on the other. */
(function () {
  "use strict";
  var name = document.querySelector(".cv-flip");
  if (!name) return;
  var en = name.querySelector(".cv-flip__face--en"), zh = name.querySelector(".cv-flip__face--zh");
  var hint = document.querySelector(".cv-hint"), words = hint && hint.querySelector("[data-en]");
  function turn() {
    var turned = name.classList.toggle("is-flipped");
    name.setAttribute("aria-pressed", turned ? "true" : "false");
    en.setAttribute("aria-hidden", turned ? "true" : "false");
    zh.setAttribute("aria-hidden", turned ? "false" : "true");
    if (words) words.textContent = words.getAttribute(turned ? "data-zh" : "data-en");
  }
  name.addEventListener("click", turn);
  if (hint) hint.addEventListener("click", turn);   /* the hint works as the name does */
})();
