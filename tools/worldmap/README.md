# The map of the Life page

`gen.mjs` draws `_includes/worldmap.svg`: dots of land, dim where I have not been, lit in the provinces and around
the places listed in `_data/places.yml`; one layer for the world and a finer one for each close-up of
`_data/map_regions.json`. Run it again after changing either file.

```
cd tools/worldmap
npm install
mkdir -p data
curl -L -o data/admin1_50m.geojson https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@v5.1.2/geojson/ne_50m_admin_1_states_provinces.geojson
node gen.mjs
```

Land and province outlines are Natural Earth data (public domain). The outlines only decide which dots are lit; no
border is drawn. `node_modules/` and `data/` are not kept in the repository, and Jekyll leaves this folder out of
the site.
