/* Life page: Luka's photo of the visit; the map with its marks, its close-ups and the photo card. */
(function () {
  "use strict";

  /* ---- Luka: one photo, never the one of the previous visit ---- */
  var luka = document.getElementById("luka-photo");
  if (luka) {
    var shots = luka.getAttribute("data-photos").split("|").map(function (s) { return s.split("="); });
    var last = -1;
    try { last = parseInt(window.localStorage.getItem("luka-photo"), 10); } catch (e) {}
    var pick = Math.floor(Math.random() * shots.length);
    if (shots.length > 1 && pick === last) pick = (pick + 1 + Math.floor(Math.random() * (shots.length - 1))) % shots.length;
    try { window.localStorage.setItem("luka-photo", String(pick)); } catch (e) {}
    luka.src = "/images/Luka/" + shots[pick][0];
    luka.alt = "Luka at " + shots[pick][1];
    var age = document.getElementById("luka-age");
    if (age) age.textContent = "Luka at " + shots[pick][1];
  }

  /* ---- The map ---- */
  var map = document.getElementById("life-map");
  if (!map) return;
  var view = map.querySelector(".lf-map__view");
  var svg = view.querySelector("svg");
  var land = svg.dataset;   /* the constants the map was drawn with */
  var W = +land.w, H = +land.h, K = +land.k, CX = +land.cx, CY = +land.cy, LON0 = +land.lon0;

  /* Natural Earth I projection, as the map was drawn. Returns the position in the map's own units. */
  function project(lat, lon) {
    var l = (lon - LON0) * Math.PI / 180, p = lat * Math.PI / 180;
    l = Math.atan2(Math.sin(l), Math.cos(l));
    var p2 = p * p, p4 = p2 * p2;
    var x = l * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4)));
    var y = p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)));
    return [CX + K * x, CY - K * y];
  }

  /* Frames: the whole world, and the close-ups (each has its own layer of finer dots in the drawing). */
  var frames = { world: { z: 1, cx: W / 2, cy: H / 2 } }, layers = {};
  Array.prototype.forEach.call(svg.querySelectorAll(".lf-land"), function (layer) {
    var id = layer.dataset.region;
    layers[id] = layer;
    if (id !== "world") frames[id] = { z: +layer.dataset.zoom, cx: +layer.dataset.cx, cy: +layer.dataset.cy };
  });

  var dots = Array.prototype.slice.call(map.querySelectorAll(".lf-dot"));
  dots.forEach(function (dot) {
    var p = project(+dot.dataset.lat, +dot.dataset.lon);
    dot.at = p;
    dot.frame = frames[dot.dataset.zoom] ? dot.dataset.zoom : "world";
    dot.photos = dot.dataset.photos ? dot.dataset.photos.split("|") : [];
  });

  var card = document.getElementById("life-card");
  var photoBtn = card.querySelector(".lf-card__photo");
  var img = card.querySelector("img");
  var ticks = card.querySelector(".lf-card__ticks");
  var nameEl = card.querySelector(".lf-card__name");
  var metaEl = card.querySelector(".lf-card__meta");
  var back = map.querySelector(".lf-map__back");
  var small = window.matchMedia("(max-width: 700px)");

  var current = "world", active = null, pinned = false, photos = [], index = 0, closing = null, request = 0;

  /* Where a point of the map is on screen (px inside the view) in the current frame. */
  function screen(at) {
    var f = frames[current], s = view.clientWidth / W;
    return [(W / 2 + f.z * (at[0] - f.cx)) * s, (H / 2 + f.z * (at[1] - f.cy)) * s];
  }

  /* Scale the drawing to the current frame and put every mark on its place. */
  function layout() {
    var f = frames[current], s = view.clientWidth / W;
    svg.style.transform = "translate(" + ((W / 2 - f.z * f.cx) * s) + "px," + ((H / 2 - f.z * f.cy) * s) + "px) scale(" + f.z + ")";
    dots.forEach(function (dot) {
      var p = screen(dot.at);
      dot.style.transform = "translate(" + p[0].toFixed(1) + "px," + p[1].toFixed(1) + "px)";
      dot.classList.toggle("is-named", current !== "world" && dot.frame === current);
    });
  }

  /* Without animation: the first layout and every resize. */
  function settle() {
    map.classList.add("is-still");
    layout(); placeCard();
    void map.offsetWidth;
    map.classList.remove("is-still");
  }

  /* Move to a frame: "world" or the id of a close-up. */
  function go(id) {
    if (!frames[id]) id = "world";
    if (id === current) return;
    current = id;
    map.setAttribute("data-view", id);
    Object.keys(layers).forEach(function (k) { layers[k].classList.toggle("is-on", k === id); });
    back.hidden = id === "world";
    layout(); placeCard();
  }

  /* Put the card beside the active mark, inside the map, on the side where it hides fewer of the other marks. */
  function placeCard() {
    if (!active || !photos.length || small.matches) { card.style.left = card.style.top = ""; return; }
    var vw = view.clientWidth, vh = view.clientHeight, c = screen(active.at);
    var cw = card.offsetWidth, ch = card.offsetHeight, gap = 22, pad = 14;
    var top = Math.min(Math.max(c[1] - ch / 2, -12), Math.max(vh - ch + 12, -12));
    var best = null;
    [c[0] + gap, c[0] - gap - cw].forEach(function (left) {
      if (left < 0 || left + cw > vw) return;
      var hidden = dots.filter(function (d) {
        if (d === active) return false;
        var q = screen(d.at);
        return q[0] > left - pad && q[0] < left + cw + pad && q[1] > top - pad && q[1] < top + ch + pad;
      }).length;
      if (!best || hidden < best.hidden) best = { left: left, hidden: hidden };
    });
    card.style.left = (best ? best.left : Math.min(Math.max(c[0] - cw / 2, 0), vw - cw)) + "px";
    card.style.top = top + "px";
  }

  /* A card opened by pointing lets the pointer through to the marks under it; a clicked one stays and takes clicks. */
  function pin(on) { pinned = on; card.classList.toggle("is-pinned", on); }

  function hideCard() {
    request++;
    card.classList.remove("is-open");
    window.setTimeout(function () { if (!card.classList.contains("is-open")) card.hidden = true; }, 240);
  }

  /* Show photo i of the active place, at the photo's own proportions. */
  function show(i) {
    index = (i + photos.length) % photos.length;
    var mine = ++request, place = active, src = "/images/" + photos[index], pre = new Image();
    pre.onload = function () {
      if (mine !== request) return;
      var fresh = !card.classList.contains("is-open");
      var wide = pre.naturalWidth > pre.naturalHeight * 1.08, tall = pre.naturalHeight > pre.naturalWidth * 1.08;
      if (fresh) card.classList.add("is-still");
      card.hidden = false;
      card.style.width = small.matches ? "" : (wide ? 330 : tall ? 246 : 290) + "px";
      photoBtn.style.aspectRatio = pre.naturalWidth + " / " + pre.naturalHeight;
      img.src = src;
      img.alt = place.dataset.name + ", photo " + (index + 1) + " of " + photos.length;
      ticks.innerHTML = "";
      if (photos.length > 1) photos.forEach(function (_, k) {
        var s = document.createElement("span");
        if (k === index) s.className = "is-on";
        ticks.appendChild(s);
      });
      nameEl.textContent = place.dataset.name;
      metaEl.textContent = photos.length > 1 ? (index + 1) + " / " + photos.length : place.dataset.country;
      photoBtn.style.cursor = photos.length > 1 ? "pointer" : "default";
      placeCard();
      void card.offsetWidth;
      card.classList.remove("is-still");
      card.classList.add("is-open");
      if (photos.length > 1) (new Image()).src = "/images/" + photos[(index + 1) % photos.length];
    };
    pre.src = src;
  }

  function open(dot, keep) {
    window.clearTimeout(closing);
    if (active === dot) { pin(pinned || keep); return; }
    if (active) active.classList.remove("is-active");
    active = dot; pin(keep);
    dot.classList.add("is-active");
    photos = dot.photos;
    if (photos.length) show(0); else hideCard();
  }

  function close() {
    window.clearTimeout(closing);
    if (!active) return;
    active.classList.remove("is-active");
    active = null; pin(false); photos = [];
    hideCard();
  }

  function closeSoon() {
    window.clearTimeout(closing);
    if (!pinned) closing = window.setTimeout(close, 280);
  }

  /* A click on a place: move to its close-up and keep it open. */
  function choose(dot) {
    if (active === dot && pinned && current === dot.frame) { close(); return; }
    go(dot.frame);
    open(dot, true);
    placeCard();
  }

  dots.forEach(function (dot) {
    dot.addEventListener("mouseenter", function () { if (!pinned) open(dot, false); });
    dot.addEventListener("mouseleave", closeSoon);
    dot.addEventListener("focus", function () { if (!pinned) open(dot, false); });
    dot.addEventListener("blur", closeSoon);
    dot.addEventListener("click", function (e) { e.stopPropagation(); choose(dot); });
  });

  /* The close-up whose frame holds a point of the view (px), seen from the world; null elsewhere. */
  function frameAt(x, y) {
    var s = view.clientWidth / W, found = null;
    Object.keys(frames).forEach(function (id) {
      var f = frames[id];
      if (id !== "world" && Math.abs(x / s - f.cx) < W / f.z / 2 && Math.abs(y / s - f.cy) < H / f.z / 2) found = id;
    });
    return found;
  }

  /* A click on the map beside the lights: the nearest light if one is close; from the world, the close-up under the pointer. */
  view.addEventListener("click", function (e) {
    var box = view.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
    var near = null, reach = small.matches ? 22 : 16;
    dots.forEach(function (dot) {
      var p = screen(dot.at), d = Math.hypot(p[0] - x, p[1] - y);
      if (d < reach && (!near || d < near.d)) near = { dot: dot, d: d };
    });
    if (near) { e.stopPropagation(); choose(near.dot); return; }
    var id = current === "world" ? frameAt(x, y) : null;
    if (id) { e.stopPropagation(); close(); go(id); }
  });
  view.addEventListener("mousemove", function (e) {
    var box = view.getBoundingClientRect();
    view.classList.toggle("can-zoom", current === "world" && !!frameAt(e.clientX - box.left, e.clientY - box.top));
  });
  back.addEventListener("click", function (e) { e.stopPropagation(); close(); go("world"); });
  card.addEventListener("click", function (e) { e.stopPropagation(); });
  photoBtn.addEventListener("click", function () { if (photos.length > 1) show(index + 1); });
  document.addEventListener("click", close);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { if (active) close(); else go("world"); }
    else if (active && photos.length > 1 && e.key === "ArrowRight") show(index + 1);
    else if (active && photos.length > 1 && e.key === "ArrowLeft") show(index - 1);
  });
  window.addEventListener("resize", settle);

  map.setAttribute("data-view", "world");
  settle();
  map.classList.add("is-ready");
})();
