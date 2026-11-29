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
      id: 'county_rd_dmg',
      name: 'Damage Road Sections',
      url: 'https://services.arcgis.com/HRPe58bUyBqyyiCt/arcgis/rest/services/County_Road_Flood_Damage/FeatureServer/0',
      visible: false,
      style: { color: '#b2182b', opacity: 0.9, lineCap: 'round' },   // shared by every class
      classify: {
        field: 'Damage_Record_Cost',
        breaks: [
          { max: 10000,    label: '$0 – $10,000',        style: { weight: 2 } },
          { max: 25000,    label: '$10,000 – $25,000',   style: { weight: 3.5 } },
          { max: 50000,    label: '$25,000 – $50,000',   style: { weight: 5 } },
          { max: 100000,   label: '$50,000 – $100,000',  style: { weight: 7 } },
          { max: Infinity, label: '$100,000+',           style: { weight: 9 } }
        ],
        noData: { color: '#999', weight: 1.5, dashArray: '4 4' }   // segments with no cost recorded
      },
      popupFields: { 'Road Name': 'STREET', 'Damaged Section': 'Damage_Record_Section', 'Flood Damage Cost': 'Damage_Record_Cost' },
      popupFormats: { 'Damage_Record_Cost': 'currency' }
    }
    ,
    {
      id: 'muni_dmg_pts',
      name: 'Municipal Damage Points',
      url: 'https://services.arcgis.com/HRPe58bUyBqyyiCt/arcgis/rest/services/Damage_Points/FeatureServer/0',
      visible: false,
       geometry: 'point',
      //style,
      popupFields: {'Incident Name': 'IncidentName', 'Incident Type': 'IncidentType', 'Assessment Type': 'AssessmentType', 'Reporting Municipality': 'DamgSiteMuni', 'Structure Type': 'StructType', 'Description of Damage': 'DamgDesc', 'Estimated/Actual Cost of Damage Repair': 'Cost' },
      popupFormats: {'Cost': 'currency'}
    }
    ,
    {
      id: 'hydro_flowlines',
      name: 'Water Flowlines',
      url: 'https://dnrmaps.wi.gov/arcgis2/rest/services/TS_AGOL_STAGING_SERVICES/EN_AGOL_STAGING_SurfaceWater_WTM/MapServer/2',
      visible: false,
      //style,
      popupFields: {'River System Name': 'RIVER_SYS_NAME', 'Flow Type': 'HYDROCODE', 'Hydro Type': 'HYDROTYPE' }
    }
    ,
    {
      id: 'water_bodies',
      name: 'Water Bodies',
      url: 'https://dnrmaps.wi.gov/arcgis2/rest/services/TS_AGOL_STAGING_SERVICES/EN_AGOL_STAGING_SurfaceWater_WTM/MapServer/1',
      visible: false,
      //style,
      popupFields: {'Water Body Name': 'WATERBODY_NAME' }
    }
    ,
    {
      id: 'hydro_shorelines',
      name: 'Shorelines/Banks',
      url: 'https://dnrmaps.wi.gov/arcgis2/rest/services/TS_AGOL_STAGING_SERVICES/EN_AGOL_STAGING_SurfaceWater_WTM/MapServer/0',
      visible: false,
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
                                            //Setting format for currency value popups
const FORMATTERS = {
  currency: v => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(v),
  number:   v => new Intl.NumberFormat('en-US').format(v)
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

    } else if (cfg.classify) {
      options.style = feature => {
        const v = feature.properties[cfg.classify.field];
        const cls = (v == null || v === '') ? null : cfg.classify.breaks.find(b => v < b.max);
        return { ...cfg.style, ...(cls ? cls.style : cfg.classify.noData) };
      };

    } else if (cfg.style) {
      options.style = () => cfg.style;
    }

    if (cfg.labelField) {                                           //This block creates permanent labels (necessar, or no?) 
  options.onEachFeature = (feature, l) => {
    const text = feature.properties[cfg.labelField];
    if (text) {
      l.bindTooltip(text, {
        permanent: true,
        direction: 'center',
        className: `map-label label-${cfg.id}`
      });
    }
  };
}

    layer = L.esri.featureLayer(options);

    if (cfg.popupFields) {
      layer.bindPopup(l => {
        const p = l.feature.properties;
        return Object.entries(cfg.popupFields)
          .map(([label, field]) => {
            let value = p[field];
            const format = cfg.popupFormats?.[field];
            if (value != null && value !== '' && format && FORMATTERS[format]) {
              value = FORMATTERS[format](value);
            }
            return `<b>${label}:</b> ${value ?? '—'}`;
          })
          .join('<br>');
      });
    }
  }

  if (cfg.visible) layer.addTo(map);
  overlays[cfg.name] = layer;
  layers[cfg.id] = layer;
});

L.control.layers(null, overlays, { collapsed: false }).addTo(map);

function updateLabelVisibility() {                                   // This block handles the zoom control labelling for perma-labels (necessary, or no?)
  const zoom = map.getZoom();
  CONFIG.layers.forEach(cfg => {
    if (cfg.labelField) {
      map.getContainer().classList.toggle(`hide-label-${cfg.id}`, zoom < (cfg.labelMinZoom ?? 0));
    }
  });
}
map.on('zoomend', updateLabelVisibility);
updateLabelVisibility();   // run once at load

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
