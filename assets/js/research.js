/* Research page: abstract toggles, a large player for the YouTube thumbnails, and clips that play while on screen. */
(function () {
  "use strict";

  /* "Abstract" shows and hides the abstract below the links. */
  document.querySelectorAll(".rs-toggle").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var panel = document.getElementById(btn.getAttribute("aria-controls"));
      if (!panel) return;
      var open = panel.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });

  /* A thumbnail with data-embed opens its video in a dialog. Without <dialog> support the link opens the video's page. */
  var thumbs = document.querySelectorAll("a.rs-thumb[data-embed]");
  if (thumbs.length && window.HTMLDialogElement) {
    var dialog = document.createElement("dialog");
    dialog.className = "rs-dialog";
    dialog.innerHTML =
      '<form method="dialog"><button class="rs-dialog__close" aria-label="Close the video">&times;</button></form>' +
      '<div class="rs-dialog__frame"></div>';
    document.body.appendChild(dialog);
    var frame = dialog.querySelector(".rs-dialog__frame");
    dialog.addEventListener("close", function () { frame.innerHTML = ""; });
    dialog.addEventListener("click", function (e) { if (e.target === dialog) dialog.close(); });

    thumbs.forEach(function (a) {
      a.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
        e.preventDefault();
        var src = a.getAttribute("data-embed");
        var player = document.createElement("iframe");
        player.src = src + (src.indexOf("?") < 0 ? "?" : "&") + "autoplay=1&rel=0";
        player.title = a.getAttribute("aria-label") || "Video";
        player.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
        player.allowFullscreen = true;
        frame.innerHTML = "";
        frame.appendChild(player);
        dialog.showModal();
      });
    });
  }

  /* The clips of the ongoing project play (muted) while they are on screen. */
  var clips = document.querySelectorAll(".rs-clip video");
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (clips.length && "IntersectionObserver" in window && !still) {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var playing = entry.target.play();
          if (playing && playing.catch) playing.catch(function () {});
        } else {
          entry.target.pause();
        }
      });
    }, { threshold: 0.6 });
    clips.forEach(function (clip) { seen.observe(clip); });
  }
})();
