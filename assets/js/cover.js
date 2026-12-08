/* Cover page: a click on the name turns it over, English on one side and Chinese on the other. */
(function () {
  "use strict";
  var name = document.querySelector(".cv-flip");
  if (!name) return;
  var en = name.querySelector(".cv-flip__face--en"), zh = name.querySelector(".cv-flip__face--zh");
  name.addEventListener("click", function () {
    var turned = name.classList.toggle("is-flipped");
    name.setAttribute("aria-pressed", turned ? "true" : "false");
    en.setAttribute("aria-hidden", turned ? "true" : "false");
    zh.setAttribute("aria-hidden", turned ? "false" : "true");
  });
})();
