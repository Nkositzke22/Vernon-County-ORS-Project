window.onload = function () {

// ==================================
// 1. GLOBAL CONSTANTS AND CONFIG
// ==================================

const CONFIG = {
  map: {
    center: [43.58, -90.79],
    zoom: 10
  },

  layers: [
    {
      id: 'county_boundary',
      name: 'Vernon County Boundary',
      url: 'https://services.arcgis.com/HRPe58bUyBqyyiCt/arcgis/rest/services/Vernon_County_Boundary/FeatureServer/0',
      visible: true,
      style: { color: '#333', weight: 2, fillOpacity: 0 },
      popupFields: null              // no popup
    },
    //ADD CULVERTS LAYER WHEN DONE
    //{
      //id: 'culverts',
      //name: 'Culverts',
      //url: 'https://services.arcgis.com/XXXX/arcgis/rest/services/Culverts/FeatureServer/0',
      //visible: true,
      //geometry: 'point',             // tells the loop to draw circle markers
      //style: { radius: 5, color: '#fff', weight: 1, fillColor: '#2b7bba', fillOpacity: 0.9 },
      //popupFields: { 'Structure ID': 'STRUCT_ID', 'Condition': 'CONDITION' },
      //where: '1=1'                   // optional filter, e.g. "CONDITION = 'Poor'"
    //},
    {
      id: 'county_rd',
      name: 'County Roads',
      url: 'https://services.arcgis.com/HRPe58bUyBqyyiCt/arcgis/rest/services/Vernon_County_Roads/FeatureServer/0',
      visible: true,
      //style,
      popupFields: {'Road Name': 'STREET' }
    }
    ,
    {
      id: 'county_rd_dmg',
      name: 'Damage Road Sections',
      url: 'https://services.arcgis.com/HRPe58bUyBqyyiCt/arcgis/rest/services/County_Road_Flood_Damage/FeatureServer/0',
      visible: false,                // available in the layer control but off at start
      style: { color: '#888', weight: 1.5 },
      popupFields: { 'Road Name': 'STREET', 'Damaged Section': 'DAMAGE_RECORD_SECTION', 'Flood Damage Cost': 'DAMAGE_RECORD_COST' }
    }
    ,
    {
      id: 'muni_dmg_pts',
      name: 'Municipal Damage Points',
      url: 'https://services.arcgis.com/HRPe58bUyBqyyiCt/arcgis/rest/services/Damage_Points/FeatureServer/0',
      visible: false,
       geometry: 'point',
      //style,
      popupFields: {'Incident Name': 'IncidentName', 'Incident Type': 'IncidentType', 'Assessment Type': 'AssessmentType', 'Reporting Municipality': 'DamgSiteMuni', 'Structure Type': 'StructType', 'Description of Damage': 'DamgDesc', 'Estimated/Actual Cost of Damage Repair': 'Cost' }
    }
    ,
    {
      id: 'hydro_flowlines',
      name: 'Water Flowlines',
      url: 'https://dnrmaps.wi.gov/arcgis2/rest/services/TS_AGOL_STAGING_SERVICES/EN_AGOL_STAGING_SurfaceWater_WTM/MapServer/2',
      visible: true,
      //style,
      popupFields: {'River System Name': 'RIVER_SYS_NAME', 'Flow Type': 'HYDROCODE', 'Hydro Type': 'HYDROTYPE' }
    }
    ,
    {
      id: 'water_bodies',
      name: 'Water Bodies',
      url: 'https://dnrmaps.wi.gov/arcgis2/rest/services/TS_AGOL_STAGING_SERVICES/EN_AGOL_STAGING_SurfaceWater_WTM/MapServer/1',
      visible: true,
      //style,
      popupFields: {'Water Body Name': 'WATERBODY_NAME' }
    }
    ,
    {
      id: 'hydro_shorelines',
      name: 'Shorelines/Banks',
      url: 'https://dnrmaps.wi.gov/arcgis2/rest/services/TS_AGOL_STAGING_SERVICES/EN_AGOL_STAGING_SurfaceWater_WTM/MapServer/0',
      visible: true,
      //style,
    }
    ,
    {
      id: 'land_use_2010',
      name: '2010 Land Use',
      url: 'https://services.arcgis.com/HRPe58bUyBqyyiCt/arcgis/rest/services/VC_LandUse_2010/FeatureServer/0',
      visible: false,
      //style,
      popupFields: {'Land Use': 'LU_Prim_De' }
    }
    ,
    {
      id: 'hillshade',
      name: 'Hillshade',
      type: 'tiled',
      url: 'https://services.arcgisonline.com/arcgis/rest/services/Elevation/World_Hillshade/MapServer',
      visible: false,
      opacity: 0.5
    }
    ,
    {
      id: 'hus_10_watersheds',
      name: 'Watersheds',
      url: 'https://services5.arcgis.com/Ul9AyFFeFTjf08DW/arcgis/rest/services/EN_WBD_HUC10_AR_VAR_gdb/FeatureServer/0',
      visible: false,
      //style,
      popupFields: {'Name': 'Name'}
    }
  ]
};

// ==================================
// 2. MAP SETUP
// ==================================

const map = L.map('map-container').setView(CONFIG.map.center, CONFIG.map.zoom);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

// ==================================
// 3. BUILD LAYERS FROM CONFIG
// ==================================

const overlays = {};   // name → layer, for the layer control
const layers = {};     // id → layer, for use elsewhere in your code

CONFIG.layers.forEach(cfg => {
  let layer;

  if (cfg.type === 'tiled') {
    // Image tiles (e.g. hillshade): no styling or popups
    layer = L.esri.tiledMapLayer({ url: cfg.url, opacity: cfg.opacity ?? 1 });

  } else {
    // Feature layers
    const options = {
      url: cfg.url,
      where: cfg.where || '1=1'
    };

    if (cfg.geometry === 'point') {
      options.pointToLayer = (feature, latlng) => L.circleMarker(latlng, cfg.style);
    } else if (cfg.style) {
      options.style = () => cfg.style;
    }

    layer = L.esri.featureLayer(options);

    if (cfg.popupFields) {
      layer.bindPopup(l => {
        const p = l.feature.properties;
        return Object.entries(cfg.popupFields)
          .map(([label, field]) => `<b>${label}:</b> ${p[field] ?? '—'}`)
          .join('<br>');
      });
    }
  }

  if (cfg.visible) layer.addTo(map);
  overlays[cfg.name] = layer;
  layers[cfg.id] = layer;
});

L.control.layers(null, overlays, { collapsed: false }).addTo(map);

// ==================================
// 4. SPLASH / METHODOLOGY SCREENS
// ==================================

const splash = document.getElementById('splash-screen');
const methodology = document.getElementById('methodology-screen');

document.getElementById('close-splash').addEventListener('click', () => splash.classList.add('hidden'));
document.getElementById('open-splash').addEventListener('click', () => splash.classList.remove('hidden'));

document.getElementById('open-methodology').addEventListener('click', () => methodology.classList.remove('hidden'));
document.getElementById('close-methodology').addEventListener('click', () => methodology.classList.add('hidden'));

// Optional: clicking the dark backdrop (outside the box) also closes it
[splash, methodology].forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay) overlay.classList.add('hidden');
  });
});

}; // end window.onload
