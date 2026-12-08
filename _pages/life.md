---
layout: archive
title: "Life"
permalink: /life/
author_profile: true
---

<p class="lf-hobbies">Hiking &middot; Travel &middot; Photography &middot; Puppy parent</p>

<h2 class="rs-h" id="hello-world">Hello, World!</h2>

<p class="rs-lede">The places I have been are lit. Click the map to move closer; the lights with a ring have photos.</p>

<!-- The map is a drawing (_includes/worldmap.svg, made from _data/places.yml): dots of land, dim where I have not been, lit
     in the provinces and around the places I have been; a world layer and one layer per close-up. Each place is also a
     light laid over the drawing. assets/js/life.js places the lights, moves between the world and the close-ups, and
     shows the photos. -->
<div class="lf-map" id="life-map">
  <div class="lf-map__view">
    {% include worldmap.svg %}
    <div class="lf-map__marks">
      {% for c in site.data.places %}{% for p in c.places %}
        <button type="button" id="place-{{ p.name | slugify }}" class="lf-dot lf-dot--{{ p.label | default: 'right' }}{% if p.photos %} lf-dot--photos{% endif %}" data-lat="{{ p.lat }}" data-lon="{{ p.lon }}" data-name="{{ p.name }}" data-country="{{ c.country }}" data-zoom="{{ p.zoom | default: c.zoom }}" data-photos="{{ p.photos | join: '|' }}" aria-label="{{ p.name }}{% if p.photos %}, {{ p.photos | size }} {% if p.photos.size == 1 %}photo{% else %}photos{% endif %}{% endif %}">
          <span class="lf-dot__mark" aria-hidden="true"></span><span class="lf-dot__name" aria-hidden="true">{{ p.name }}</span>
        </button>
      {% endfor %}{% endfor %}
    </div>
    <button type="button" class="lf-map__back" hidden>{% include icon.html name='arrow' %} World</button>
  </div>
  <figure class="lf-card" id="life-card" hidden>
    <button type="button" class="lf-card__photo" aria-label="Next photo">
      <img alt="">
      <span class="lf-card__ticks" aria-hidden="true"></span>
    </button>
    <figcaption><span class="lf-card__name"></span><span class="lf-card__meta"></span></figcaption>
  </figure>
</div>

<h2 class="rs-h" id="meet-luka">Meet Luka</h2>

<div class="lf-luka">
  <figure>
    <img id="luka-photo" width="1050" height="1400" alt="Luka" data-photos="{% for l in site.data.luka %}{{ l.file }}={{ l.age }}{% unless forloop.last %}|{% endunless %}{% endfor %}">
    <noscript><img src="/images/Luka/{{ site.data.luka.last.file }}" width="1050" height="1400" alt="Luka at {{ site.data.luka.last.age }}"></noscript>
    <figcaption id="luka-age">Luka</figcaption>
  </figure>
  <div>
    <p>This is <strong>Luka</strong>, my golden retriever and my favorite research break.</p>
    <p>Born March 20, 2026, and based in Atlanta. If you have a pup too, let's set up a <strong>playdate with Luka</strong>!</p>
    <p class="lf-luka__note">He has a different photo here on every visit.</p>
  </div>
</div>

<script src="/assets/js/life.js?v=3" defer></script>
