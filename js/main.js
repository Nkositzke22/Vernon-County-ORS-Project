window.onload = function () {

// ==================================
// 1. GLOBAL CONSTANTS AND CONFIG
// ==================================

// ----------------------------------
// 1a. LOADING CONFIG 
// ----------------------------------
const CONFIG = {
  map: {
    center: [43.58, -90.79],
    zoom: 10
  },

// Loading all data layers
  layers: [
    {
      id: 'county_boundary',
      name: 'Vernon County Boundary',
      url: 'https://services.arcgis.com/HRPe58bUyBqyyiCt/arcgis/rest/services/Vernon_County_Boundary/FeatureServer/0',
      visible: true,
      legendShape: 'polygon',        
      style: { color: '#333', weight: 2, fillOpacity: 0 },
      popupFields: null              
    }
  ,
    {
      id: 'crossings',
      name: 'Crossings',
      url: 'https://services.arcgis.com/HRPe58bUyBqyyiCt/arcgis/rest/services/Crossings_to_Evaluate/FeatureServer/0',
      clipTo: 'county_boundary',     // Only load crossings inside Vernon County 
      visible: true,
      scored: true,                  
      idField: 'CID',                
      typeField: 'TYPE',             
      popupFields: { 'ID': 'CID', 'Dist to Muni Dmg Pt': 'NEAR_MUN_DMG_DIST', '2010 Land Use': 'UPST_LU_2010', 'Upstream Parcels': 'UPST___OWNERS', 'Watershed Position': 'WATERSHED_POSITION', 'Existing Uphill Infrastructure': 'EXIST_INFRASTRUCTURE_RATING' },
      popupFormats: { 'NEAR_MUN_DMG_DIST': 'miles' }  //Ensures that this distance calculation has a recorded unit of "miles"
    }
,
    {
      id: 'county_rd_dmg',
      name: 'Damaged Road Sections',
      url: 'https://services.arcgis.com/HRPe58bUyBqyyiCt/arcgis/rest/services/County_Road_Flood_Damage/FeatureServer/0',
      visible: false,
      legendShape: 'line',
      style: { color: '#b2182b', opacity: 0.9, lineCap: 'round' },   
      labelField: 'Damage_Record_Section',
      classify: {
        field: 'Damage_Record_Cost',
        breaks: [  // Breaks sourced from group's decision matrix, with default weights/scores set
          { max: 10000,    label: '$0 – $10,000',        style: { weight: 2 } },
          { max: 25000,    label: '$10,000 – $25,000',   style: { weight: 3.5 } },
          { max: 50000,    label: '$25,000 – $50,000',   style: { weight: 5 } },
          { max: 100000,   label: '$50,000 – $100,000',  style: { weight: 7 } },
          { max: Infinity, label: '$100,000+',           style: { weight: 9 } }
        ],
        noData: { color: '#999', weight: 1.5, dashArray: '4 4', label: 'No cost recorded' }   // segments with no damage cost recorded
      },
      popupFields: { 'Road Name': 'STREET', 'Damaged Section': 'Damage_Record_Section', 'Flood Damage Cost': 'Damage_Record_Cost' },
      popupFormats: { 'Damage_Record_Cost': 'currency' }
    }
    ,
    {
      id: 'muni_dmg_pts',
      name: 'Municipal Damage Points',
      url: 'https://services.arcgis.com/HRPe58bUyBqyyiCt/arcgis/rest/services/Damage_Points/FeatureServer/1',
      visible: false,
      geometry: 'point',
      legendShape: 'point',
      style: { radius: 4, color: '#fff', weight: 1, fillColor: '#4B75A3', fillOpacity: 0.9 },
      popupFields: {'Incident Name': 'IncidentName', 'Incident Type': 'IncidentType', 'Assessment Type': 'AssessmentType', 'Reporting Municipality': 'DamgSiteMuni', 'Structure Type': 'StructType', 'Description of Damage': 'DamgDesc', 'Estimated/Actual Cost of Damage Repair': 'Cost' },
      popupFormats: {'Cost': 'currency'}
    }
    ,
    {
      id: 'hydro_flowlines',
      name: 'Water Flowlines',
      url: 'https://dnrmaps.wi.gov/arcgis2/rest/services/TS_AGOL_STAGING_SERVICES/EN_AGOL_STAGING_SurfaceWater_WTM/MapServer/2',
      clipTo: 'county_boundary',
      visible: false,
      legendShape: 'line',
      legendNote: 'Arrows show flow direction (zoom in to see them).',
      style: { opacity: 1, lineCap: 'round' },   
      categorize: {
        field: 'HYDROCODE',
        values: {
          100: { color: 'rgb(80, 158, 237)', weight: 1.2, label: 'Perennial Stream' },                       
          110: { color: 'rgb(80, 158, 237)', weight: 1, dashArray: '10 6', label: 'Intermittent Stream' },    
          200: { color: 'rgb(18, 99, 204)',  weight: 1, label: 'Perennial In-Flow' },                       
          210: { color: 'rgb(18, 99, 204)',  weight: 1,   dashArray: '1 6', label: 'Intermittent In-Flow' }      
        },
        default: { color: 'rgb(74, 255, 222)', weight: 1.5, label: 'Other' }                      
      },
      arrows: {  //sets up the directional arrows for streamlines
        minZoom: 13,     
        byValue: {
          100: { offsets: ['40%', '100%'], size: 10, color: 'rgb(80, 158, 237)' },
          110: { offsets: ['35%', '70%'],  size: 10, color: 'rgb(80, 158, 237)' },
          200: { offsets: ['40%', '100%'], size: 7,  color: 'rgb(18, 99, 204)' },
          210: { repeat: 32,               size: 6,  color: 'rgb(18, 99, 204)' }   
        }
      },
      popupFields: {'River System Name': 'RIVER_SYS_NAME', 'Flow Type': 'HYDROCODE', 'Hydro Type': 'HYDROTYPE' }
    }
    ,
    {
      id: 'land_use_2010',
      name: '2010 Land Use',
      url: 'https://services.arcgis.com/HRPe58bUyBqyyiCt/arcgis/rest/services/VC_LandUse_2010/FeatureServer/0',
      visible: false,
      legendShape: 'polygon',
      style: { stroke: false, fillOpacity: 0.4 },
      categorize: {
        field: 'LU_Prim_De',
        field2: 'LU_Sec_Des',      // 
        values: {
          'Agriculture':              { fillColor: 'rgb(255, 255, 0)', label: 'Agriculture/Grassland' },
          'Grassland':                { fillColor: 'rgb(255, 255, 0)', label: 'Agriculture/Grassland' },
          'Developed':                { fillColor: 'rgb(230, 0, 0)',   label: 'Developed' },
          'Forest':                   { fillColor: 'rgb(56, 168, 0)',  label: 'Forest' },
          'Open Water':               { fillColor: 'rgb(0, 197, 255)', label: 'Open Water' },
          'Wetland':                  { fillColor: 'rgb(0, 255, 197)', label: 'Wetland' },
          'Barren,Active Quarry':     { fillColor: 'rgb(255, 0, 197)', label: 'Active Quarry' },
          'Barren,Non-Active Quarry': { fillColor: 'rgb(169, 0, 230)', label: 'Inactive Quarry' }
        },
        default: { fillOpacity: 0 }
      }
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
      id: 'huc10_watersheds',
      name: 'Watersheds',
      url: 'https://services5.arcgis.com/Ul9AyFFeFTjf08DW/arcgis/rest/services/EN_WBD_HUC10_AR_VAR_gdb/FeatureServer/0',
      visible: false,
      legendShape: 'polygon',
      where: "HUC10_NAME IN ('Coon Creek', 'West Fork Kickapoo River')",
      style: { fill: false, color: '#1f4e79', weight: 2.5, dashArray: '8 4' },
      popupFields: { 'Watershed': 'HUC10_NAME', 'HUC10 Code': 'HUC10_CODE' }
    }
  ]
};
                                            //Setting format for currency and distance (miles) value popups
const FORMATTERS = {
  currency: v => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(v),
  number:   v => new Intl.NumberFormat('en-US').format(v),
  miles:    v => v < 0.001
    ? '< 0.001 mi'                                                                                        // In case of rounding to 0.000, show "< 0.001" instead
    : `${new Intl.NumberFormat('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }).format(v)} mi`   
};

// ----------------------------------
// 1b. SCORING CONFIG (crossings)
// ----------------------------------
// Default points and breakpoints drawn from team decision matrix
// Users edit the points in the Adjust Points tab; actual breakpoints never change.

const SCORING = {
  categories: [
    {
      id: 'damage',
      name: 'Road Section Flood Damage',
      field: 'SEGMENT_DAMAGE_DOLLARS',
      rule: 'below',
      blankSub: 'dmg_1',             // Blank damage dollars get the lowest damage class
      subs: [
        { id: 'dmg_1', label: 'Under $10,000 (or blank)',  max: 10000,    points: 1 },
        { id: 'dmg_2', label: '$10,000 – $25,000',         max: 25000,    points: 20 },
        { id: 'dmg_3', label: '$25,000 – $50,000',         max: 50000,    points: 25 },
        { id: 'dmg_4', label: '$50,000 – $100,000',        max: 100000,   points: 30 },
        { id: 'dmg_5', label: '$100,000 and over',         max: Infinity, points: 30 }
      ]
    },
    {
      id: 'parcels',
      name: '# of Parcels Uphill',
      field: 'UPST___OWNERS',        
      rule: 'atMost',
      subs: [
        { id: 'par_1', label: '1 Parcel Uphill',           max: 1,        points: 5 },
        { id: 'par_2', label: '2 or More Parcels Uphill',  max: Infinity, points: 1 }
      ]
    },
    {
      id: 'landuse',
      name: 'Uphill Land Use',
      field: 'UPST_LU_2010',
      rule: 'match',
      subs: [
        { id: 'lu_ag',       label: 'Agriculture',     value: 'Agriculture',     points: 4 },
        { id: 'lu_dev',      label: 'Developed',       value: 'Developed',       points: 6 },
        { id: 'lu_forest',   label: 'Forest',          value: 'Forest',          points: 10 },
        { id: 'lu_wetland',  label: 'Wetland',         value: 'Wetland',         points: 10 },
        { id: 'lu_water',    label: 'Open Water',      value: 'Open Water',      points: 9 },
        { id: 'lu_aquarry',  label: 'Active Quarry',   value: 'Active Quarry',   points: 0 },
        { id: 'lu_iquarry',  label: 'Inactive Quarry', value: 'Inactive Quarry', points: 10 },
        { id: 'lu_barren',   label: 'Barren',          value: 'Barren',          points: 5 }
      ]
    },
    {
      id: 'distance',
      name: 'Dist. to Muni Reported Damage',
      field: 'NEAR_MUN_DMG_DIST',    // Dist in miles
      rule: 'atMost',
      subs: [
        { id: 'dist_1', label: '0 – 0.23 mi',              max: 0.23,     points: 5 },
        { id: 'dist_2', label: 'Over 0.23 – 0.46 mi',      max: 0.46,     points: 4 },
        { id: 'dist_3', label: 'Over 0.46 – 0.69 mi',      max: 0.69,     points: 3 },
        { id: 'dist_4', label: 'Over 0.69 – 0.92 mi',      max: 0.92,     points: 2 },
        { id: 'dist_5', label: 'Over 0.92 mi',             max: Infinity, points: 1 }
      ]
    },
    {
      id: 'watershed',
      name: 'Watershed Position',
      field: 'WATERSHED_POSITION',
      rule: 'match',
      subs: [
        { id: 'ws_low',  label: 'Low/Valley',              value: 'Low',      points: 1 },
        { id: 'ws_mod',  label: 'Moderate/Hillslope',      value: 'Moderate', points: 25 },
        { id: 'ws_high', label: 'High/Ridges',             value: 'High',     points: 40 }
      ]
    },
    {
      id: 'infra',
      name: 'Uphill Existing Structures',
      field: 'EXIST_INFRASTRUCTURE_RATING',
      rule: 'match',
      subs: [
        { id: 'inf_low',  label: 'Low/No Visible Structures',        value: 'Low',      points: 10 },
        { id: 'inf_mod',  label: 'Moderate/Some Visible Structures', value: 'Moderate', points: 4 },
        { id: 'inf_high', label: 'High/Lots of Visible Structures',  value: 'High',     points: 1 }
      ]
    }
  ]
};

// Defines score classes so that CSS can style them
const SCORE_CLASSES = [
  { min: 80, cssClass: 'score-5', label: '80 – 100' },
  { min: 60, cssClass: 'score-4', label: '60 – 79' },
  { min: 40, cssClass: 'score-3', label: '40 – 59' },
  { min: 20, cssClass: 'score-2', label: '20 – 39' },
  { min: 0,  cssClass: 'score-1', label: '0 – 19' }
];

// ----------------------------------
// 1c. SHARED VALUES
// ----------------------------------
// Defines values used throughout the code in one unified/single place
const CROSSINGS_CFG = CONFIG.layers.find(l => l.scored);      

const DEFAULT_POINTS = {};                                     
SCORING.categories.forEach(cat => cat.subs.forEach(sub => { DEFAULT_POINTS[sub.id] = sub.points; }));

let appliedPoints = { ...DEFAULT_POINTS };                     
let popupMode = 'full';                                        
let topSitesN = null;                                          

// ==================================
// 2. MAP SETUP
// ==================================

const map = L.map('map-container').setView(CONFIG.map.center, CONFIG.map.zoom);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {  // Adds basemap from OSM
  attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);



function loadWithinBoundary(targetLayer, cfg, onDone) {  // Loads only features within Vernon County  
  const boundaryUrl = CONFIG.layers.find(l => l.id === cfg.clipTo).url;

  L.esri.query({ url: boundaryUrl }).run((err, boundary) => {
    if (err) return console.warn(`${cfg.name}: boundary failed`, err);
    const area = boundary.features[0];
    const pageSize = 1000;

    function getPage(offset) {
      L.esri.query({ url: cfg.url })
        .where(cfg.where || '1=1')
        .intersects(area)
        .orderBy('OBJECTID')
        .limit(pageSize)
        .offset(offset)
        .run((err, fc, raw) => {
          if (err) return console.warn(`${cfg.name} failed:`, err.message);
          targetLayer.addData(fc);
          if (raw && raw.exceededTransferLimit) getPage(offset + pageSize);   
          else if (onDone) onDone();                                          
        });
    }
    getPage(0);
  });
}

// Draws direction arrows on hydro flowlines
function addArrows(parentLayer, cfg) {
  const arrowGroup = L.layerGroup();
  const a = cfg.arrows;

  parentLayer.on('layeradd', e => {
    const line = e.layer;
    const v = line.feature?.properties[cfg.categorize.field];
    const spec = a.byValue[v];
    if (!spec) return;                               

    const symbol = L.Symbol.arrowHead({
      pixelSize: spec.size,
      polygon: true,
      pathOptions: { stroke: false, fillOpacity: 1, color: spec.color }
    });
    const patterns = spec.repeat
      ? [{ offset: spec.repeat / 2, repeat: spec.repeat, symbol }]
      : spec.offsets.map(o => ({ offset: o, repeat: 0, symbol }));

    arrowGroup.addLayer(L.polylineDecorator(line, { patterns }));
  });

  // Shows arrows only when layer is zoomed in
  function update() {
    const show = map.hasLayer(parentLayer) && map.getZoom() >= (a.minZoom ?? 0);
    if (show && !map.hasLayer(arrowGroup)) arrowGroup.addTo(map);
    if (!show && map.hasLayer(arrowGroup)) map.removeLayer(arrowGroup);
  }
  parentLayer.on('add remove', update);
  map.on('zoomend', update);
}

// ==================================
// 3. BUILD LAYERS FROM CONFIG
// ==================================

const overlays = {};   
const layers = {};     

CONFIG.layers.forEach(cfg => {
  let layer;

  if (cfg.type === 'tiled') {  // Creates the tiled hillshade layer
    
    layer = L.esri.tiledMapLayer({ url: cfg.url, opacity: cfg.opacity ?? 1 });

  } else {  // Focuses on all feature layers
    
    const options = {
      url: cfg.url,
      where: cfg.where || '1=1'
    };

    if (cfg.scored) {  // Used for Crossing layer
      options.pointToLayer = (feature, latlng) => createCrossingMarker(feature, latlng);

    } else if (cfg.geometry === 'point') {  // Used for damage point layer
      options.pointToLayer = (feature, latlng) => L.circleMarker(latlng, cfg.style);

    } else if (cfg.classify) {  // Used for damaged road sections
      options.style = feature => {
        const v = feature.properties[cfg.classify.field];
        const cls = (v == null || v === '') ? null : cfg.classify.breaks.find(b => v < b.max);
        return { ...cfg.style, ...(cls ? cls.style : cfg.classify.noData) };
      };

    } else if (cfg.categorize) {  // Used for flowlines and land use (split into categories)
      options.style = feature => {
        const p = feature.properties;
        const v = p[cfg.categorize.field];
        const v2 = cfg.categorize.field2 ? `${v},${p[cfg.categorize.field2]}` : null;            // "Primary,Secondary" key
        const match = (v2 && cfg.categorize.values[v2]) || cfg.categorize.values[v] || cfg.categorize.default;
        return { ...cfg.style, ...match };
      };

    } else if (cfg.style) {  // Used for county boundary and watersheds, since they are both single-style items
      options.style = () => cfg.style;
    }

    if (cfg.labelField) {  // Creates the permanent labels                                           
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

    if (cfg.clipTo) {  // Ensures that all layers are loaded/filled at once, rather than feature by feature
      layer = L.geoJSON(null, options);   
      loadWithinBoundary(layer, cfg, cfg.scored ? onCrossingsLoaded : null);   
    } else {
      layer = L.esri.featureLayer(options);
    }

        if (cfg.arrows) addArrows(layer, cfg);  // Draws the hydro flowline arrows

    if (cfg.popupFields && !cfg.scored) {                           // Creates non-crossign popups (they have their own section)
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

L.control.layers(null, overlays, { collapsed: false }).addTo(map);  // Creates layer on/off tick boxes

const crossingsLayer = layers[CROSSINGS_CFG.id];                     

// ==================================
// 4. SCORING
// ==================================

// Finds the sub-category a site falls into for a category 
function findSubcategory(cat, value) {
  const blank = (value == null || value === '');

  if (blank) {
    return cat.blankSub ? cat.subs.find(s => s.id === cat.blankSub) : null;
  }

  if (cat.rule === 'match') {
    const text = String(value).trim();
    return cat.subs.find(s => s.value === text) || null;
  }

  const num = Number(value);
  if (Number.isNaN(num)) return null;                                
  if (cat.rule === 'below')  return cat.subs.find(s => num < s.max) || null;
  if (cat.rule === 'atMost') return cat.subs.find(s => num <= s.max) || null;
  return null;
}

// Returns each category's max/highest sub-category points
function getCategoryMax(cat, points) {
  return Math.max(...cat.subs.map(s => points[s.id]));
}

// Scores each site- total score plus a per-category breakdown 
function scoreSite(props, points) {
  let total = 0;
  const breakdown = [];

  SCORING.categories.forEach(cat => {
    const sub = findSubcategory(cat, props[cat.field]);
    const earned = sub ? points[sub.id] : 0;                          
    total += earned;
    breakdown.push({ cat, sub, earned, max: getCategoryMax(cat, points) });
  });

  return { total, breakdown };
}

// Slots each total score into one of the 5 score classes (for symbolization purposes)
function getScoreClass(total) {
  return SCORE_CLASSES.find(c => total >= c.min) || SCORE_CLASSES[SCORE_CLASSES.length - 1];
}

// Re-scores every loaded crossing with the applied points, then refreshes markers and any open popups. Used when Apply New Scores is run
function rescoreAllCrossings() {
  crossingsLayer.eachLayer(marker => {
    marker.feature.properties._result = scoreSite(marker.feature.properties, appliedPoints);
    refreshCrossingIcon(marker);
    if (marker.isPopupOpen()) marker.getPopup().update();
  });
}

//Validation check- currently unused, but kept around in case the Crossings web layer changes and I need to re-validate that everything's being read correctly
function onCrossingsLoaded() {
  const expected = window.VALIDATION_SCORES;
  if (!expected) {
    console.info('Crossings accuracy check skipped (no validation_scores.js loaded).');
    return;
  }

  const mismatches = [];
  crossingsLayer.eachLayer(marker => {
    const p = marker.feature.properties;
    const id = p[CROSSINGS_CFG.idField];
    if (!(id in expected)) return;                                     // site not in the spreadsheet
    const calculated = scoreSite(p, DEFAULT_POINTS).total;
    if (calculated !== expected[id]) mismatches.push({ CID: id, calculated, spreadsheet: expected[id] });
  });

  if (mismatches.length) {
    console.warn(`Crossings accuracy check: ${mismatches.length} mismatch(es)`);
    console.table(mismatches);
  } else {
    console.info(`Crossings accuracy check passed (${crossingsLayer.getLayers().length} sites).`);
  }
}

// ==================================
// 5. CROSSINGS MARKERS AND POPUPS
// ==================================

// Builds each crossing marker- each one an HTML marker whose size, color and shape come from CSS classes
function createCrossingMarker(feature, latlng) {
  feature.properties._result = scoreSite(feature.properties, appliedPoints);

  const marker = L.marker(latlng, { keyboard: false });
  marker.feature = feature;
  marker._rank = null;                                               
  marker._selected = false;                                          
  marker.setIcon(buildCrossingIcon(marker));

  marker.bindPopup(() => buildCrossingPopup(marker), { maxWidth: 340, minWidth: 240 });
  marker.on('popupopen',  () => { marker._selected = true;  refreshCrossingIcon(marker); });
  marker.on('popupclose', () => { marker._selected = false; refreshCrossingIcon(marker); });

  return marker;
}

// Symbolizes each marker's icon by type (shape) and score class
function buildCrossingIcon(marker) {
  const p = marker.feature.properties;
  const isBridge = String(p[CROSSINGS_CFG.typeField]).trim() === 'Bridge';
  const scoreClass = getScoreClass(p._result.total);

  let classes = `crossing ${isBridge ? 'crossing--bridge' : 'crossing--culvert'} ${scoreClass.cssClass}`;
  if (marker._rank)     classes += ' crossing--top';
  if (marker._selected) classes += ' crossing--selected';

  const badge = marker._rank ? `<span class="crossing-rank">${marker._rank}</span>` : '';  // Builds the rank badge for Top 5 or Top 10 sites

  return L.divIcon({
    className: 'crossing-icon',                                      
    html: `<div class="${classes}"></div>${badge}`,
    iconSize: [0, 0],
    popupAnchor: [0, -10]
  });
}

// Redraws a marker's icon after something is changed
function refreshCrossingIcon(marker) {
  marker.setIcon(buildCrossingIcon(marker));
  marker.setZIndexOffset(marker._rank ? 1000 : 0);                    
}

// Formats popup values (ex. distance in miles)
function formatCrossingValue(field, value) {
  const format = CROSSINGS_CFG.popupFormats?.[field];
  if (value != null && value !== '' && format && FORMATTERS[format]) return FORMATTERS[format](value);
  return value ?? '—';
}

// Builds popup's contents
function buildCrossingPopup(marker) {
  const p = marker.feature.properties;
  const result = p._result;

  let html = `
    <div class="crossing-popup">
      <div class="crossing-popup__score">Score: ${result.total} / 100</div>
      <div class="crossing-popup__id">Site ID: ${p[CROSSINGS_CFG.idField]} · ${p[CROSSINGS_CFG.typeField] ?? ''}</div>`;

  if (popupMode === 'full') {  //If popup mode is set to show full details, then these are added to the popup in addition to the site ID and score
    const rows = result.breakdown.map(b => `
        <tr>
          <th>${b.cat.name}</th>
          <td>${b.sub ? b.sub.label : '<em>No data</em>'}</td>
          <td class="crossing-popup__pts">${b.earned} / ${b.max} pts</td>
        </tr>`).join('');

    const details = Object.entries(CROSSINGS_CFG.popupFields)
      .map(([label, field]) => `<b>${label}:</b> ${formatCrossingValue(field, p[field])}`)
      .join('<br>');

    html += `
      <table class="crossing-popup__table">${rows}</table>
      <div class="crossing-popup__details">${details}</div>`;
  }

  html += `</div>`;
  return html;
}

// ==================================
// 6. TOP-RANKED SITES
// ==================================

const topSitesBox     = document.getElementById('top-sites');
const topSitesTitle   = document.getElementById('top-sites-title');
const topSitesList    = document.getElementById('top-sites-list');
const topSitesMessage = document.getElementById('top-sites-message');

// Shows the top 5 or top 10 sites (button handlers)
function showTopSites(n) {
  topSitesMessage.textContent = '';

  if (!map.hasLayer(crossingsLayer)) {
    topSitesMessage.textContent = 'Turn on the Crossings layer to see the top sites.';
    return;
  }
  if (crossingsLayer.getLayers().length === 0) {
    topSitesMessage.textContent = 'Crossings are still loading. Try again in a moment.';
    return;
  }

  topSitesN = n;
  renderTopSites();
}

// Ranks sites by score. Ties share a rank and the next rank skips ahead (1, 1, 1, 4...).
// Every site tied at the cutoff is included.
function renderTopSites() {
  const markers = crossingsLayer.getLayers();
  markers.forEach(m => { m._rank = null; });

  // Highest score first; ties listed by site ID (display order only)
  markers.sort((a, b) =>
    (b.feature.properties._result.total - a.feature.properties._result.total) ||
    (a.feature.properties[CROSSINGS_CFG.idField] - b.feature.properties[CROSSINGS_CFG.idField]));

  const shown = [];
  let rank = 0;
  let previousScore = null;
  markers.forEach((m, i) => {
    const score = m.feature.properties._result.total;
    if (score !== previousScore) { rank = i + 1; previousScore = score; }
    if (rank <= topSitesN) { m._rank = rank; shown.push(m); }
  });

  crossingsLayer.eachLayer(refreshCrossingIcon);

  // Header, e.g. "Top 5: 6 sites shown (tied at 100)"
  const lastScore = shown.length ? shown[shown.length - 1].feature.properties._result.total : null;
  topSitesTitle.textContent = shown.length > topSitesN
    ? `Top ${topSitesN}: ${shown.length} sites shown (tied at ${lastScore})`
    : `Top ${topSitesN}`;

  // Ranked list: clicking an entry zooms to the site and opens its popup
  topSitesList.innerHTML = '';
  shown.forEach(m => {
    const p = m.feature.properties;
    const item = document.createElement('li');
    const link = document.createElement('button');
    link.className = 'top-site-link';
    link.innerHTML = `<span class="top-site-rank">#${m._rank}</span> Site ${p[CROSSINGS_CFG.idField]} (${p[CROSSINGS_CFG.typeField] ?? ''}) <span class="top-site-score">${p._result.total} pts</span>`;
    link.addEventListener('click', () => {
      map.setView(m.getLatLng(), Math.max(map.getZoom(), 15));
      m.openPopup();
    });
    item.appendChild(link);
    topSitesList.appendChild(item);
  });

  topSitesBox.classList.remove('hidden');
}

// Clears the highlights and the list (stop button, and when the crossings layer is switched off)
function clearTopSites() {
  topSitesN = null;
  crossingsLayer.eachLayer(m => { m._rank = null; refreshCrossingIcon(m); });
  topSitesList.innerHTML = '';
  topSitesBox.classList.add('hidden');
}

document.getElementById('show-top-5').addEventListener('click', () => showTopSites(5));
document.getElementById('show-top-10').addEventListener('click', () => showTopSites(10));
document.getElementById('clear-top-sites').addEventListener('click', clearTopSites);
crossingsLayer.on('remove', clearTopSites);                           // stays cleared when switched back on

// ==================================
// 7. SIDEBAR: TABS, POPUP TOGGLE AND LEGEND
// ==================================

// Tabs: "Legend" and "Adjust Points"
document.querySelectorAll('.tab-button').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.tab-button').forEach(b => b.classList.toggle('active', b === button));
    document.querySelectorAll('.tab-panel').forEach(panel =>
      panel.classList.toggle('active', panel.id === button.dataset.tab));
  });
});

// Popup display toggle: full details (default) or score and site ID only
document.querySelectorAll('input[name="popup-mode"]').forEach(radio => {
  radio.addEventListener('change', () => {
    popupMode = radio.value;
    crossingsLayer.eachLayer(m => { if (m.isPopupOpen()) m.getPopup().update(); });
  });
});

// Draws a small legend symbol (SVG) for a line, polygon or point style
function legendSwatch(shape, s) {
  const stroke = s.color || '#3388ff';
  const dash = s.dashArray ? `stroke-dasharray="${s.dashArray}"` : '';

  if (shape === 'line') {
    const width = Math.min(Math.max(s.weight ?? 3, 1), 9);
    return `<svg class="legend-swatch" width="32" height="14"><line x1="2" y1="7" x2="30" y2="7" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" ${dash}/></svg>`;
  }
  if (shape === 'point') {
    const r = Math.min(s.radius ?? 5, 6);
    return `<svg class="legend-swatch" width="32" height="14"><circle cx="16" cy="7" r="${r}" fill="${s.fillColor || stroke}" fill-opacity="${s.fillOpacity ?? 1}" stroke="${stroke}" stroke-width="1"/></svg>`;
  }
  // polygon
  const fill = s.fill === false ? 'none' : (s.fillColor || stroke);
  const outline = s.stroke === false ? 'none' : stroke;
  return `<svg class="legend-swatch" width="32" height="14"><rect x="2" y="1" width="28" height="12" fill="${fill}" fill-opacity="${s.fillOpacity ?? 0.2}" stroke="${outline}" stroke-width="${Math.min(s.weight ?? 2, 2.5)}" ${dash}/></svg>`;
}

// One legend row: symbol + label
function legendRow(swatchHtml, label) {
  return `<div class="legend-row">${swatchHtml}<span>${label}</span></div>`;
}

// Legend entries for one layer, built from the same CONFIG settings that draw it
function legendEntriesFor(cfg) {
  if (cfg.type === 'tiled') return '';                               // name only

  if (cfg.scored) {
    const classRows = SCORE_CLASSES.map(c =>
      legendRow(`<span class="legend-crossing"><span class="crossing crossing--culvert crossing--static ${c.cssClass}"></span></span>`, `Score ${c.label}`)).join('');
    const shapeRows =
      legendRow('<span class="legend-crossing"><span class="crossing crossing--culvert crossing--static score-5"></span></span>', 'Culvert') +
      legendRow('<span class="legend-crossing"><span class="crossing crossing--bridge crossing--static score-5"></span></span>', 'Bridge');
    return classRows + shapeRows;
  }

  if (cfg.classify) {
    const rows = cfg.classify.breaks.map(b => legendRow(legendSwatch(cfg.legendShape, { ...cfg.style, ...b.style }), b.label));
    if (cfg.classify.noData) rows.push(legendRow(legendSwatch(cfg.legendShape, { ...cfg.style, ...cfg.classify.noData }), cfg.classify.noData.label || 'No data'));
    return rows.join('');
  }

  if (cfg.categorize) {
    const seen = new Set();                                          // land use lists Agriculture and Grassland under one label
    const rows = [];
    Object.values(cfg.categorize.values).forEach(v => {
      if (!v.label || seen.has(v.label)) return;
      seen.add(v.label);
      rows.push(legendRow(legendSwatch(cfg.legendShape, { ...cfg.style, ...v }), v.label));
    });
    if (cfg.categorize.default?.label) rows.push(legendRow(legendSwatch(cfg.legendShape, { ...cfg.style, ...cfg.categorize.default }), cfg.categorize.default.label));
    return rows.join('');
  }

  return legendRow(legendSwatch(cfg.legendShape || 'polygon', cfg.style || {}), cfg.name);
}

// Rebuilds the legend: only layers that are currently switched on, in CONFIG order
function renderLegend() {
  const container = document.getElementById('legend-content');
  const sections = CONFIG.layers
    .filter(cfg => map.hasLayer(layers[cfg.id]))
    .map(cfg => `
      <div class="legend-layer">
        <div class="legend-layer__name">${cfg.name}</div>
        ${legendEntriesFor(cfg)}
        ${cfg.legendNote ? `<div class="legend-note">${cfg.legendNote}</div>` : ''}
      </div>`);

  container.innerHTML = sections.length ? sections.join('') : '<p class="helper-text">No layers are switched on.</p>';
}

map.on('overlayadd overlayremove', renderLegend);                     // layer checkboxes
renderLegend();                                                        // run once at load

// ==================================
// 8. SIDEBAR: ADJUST POINTS TAB
// ==================================

const pointsForm     = document.getElementById('points-form');
const pointsTotal    = document.getElementById('points-total');
const pointsError    = document.getElementById('points-error');
const unappliedNote  = document.getElementById('unapplied-note');
const applyButton    = document.getElementById('apply-points');

// Builds one collapsible section per category, with a "points" box per sub-category
function buildPointsForm() {
  pointsForm.innerHTML = '';

  SCORING.categories.forEach(cat => {
    const section = document.createElement('details');
    section.className = 'points-category';

    const rows = cat.subs.map(sub => `
      <div class="points-row">
        <label for="pts-${sub.id}">${sub.label}</label>
        <input type="number" id="pts-${sub.id}" data-sub="${sub.id}" min="0" step="1" inputmode="numeric" value="${appliedPoints[sub.id]}">
        <span class="points-unit">points</span>
      </div>`).join('');

    section.innerHTML = `
      <summary>
        <span class="points-category__name">${cat.name}</span>
        <span class="points-category__max" id="max-${cat.id}">Max ${getCategoryMax(cat, appliedPoints)} pts</span>
      </summary>
      ${rows}`;

    pointsForm.appendChild(section);
  });

  // Number-only: block characters that would allow negatives, decimals or exponents
  pointsForm.querySelectorAll('input').forEach(input => {
    input.addEventListener('keydown', e => {
      if (['-', '+', 'e', 'E', '.', ','].includes(e.key)) e.preventDefault();
    });
    input.addEventListener('input', validatePointsForm);
  });
}

// Checks every box, updates each category's max, the running total, errors and the "not yet applied" note.
// Returns the entered points when everything is valid, otherwise null.
function validatePointsForm() {
  const draft = {};
  let hasEmpty = false;
  let hasInvalid = false;
  let differsFromMap = false;

  pointsForm.querySelectorAll('input').forEach(input => {
    const raw = input.value.trim();
    input.classList.remove('input-error');

    if (raw !== String(appliedPoints[input.dataset.sub])) differsFromMap = true;

    if (raw === '') { hasEmpty = true; input.classList.add('input-error'); return; }
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 0) { hasInvalid = true; input.classList.add('input-error'); return; }
    draft[input.dataset.sub] = n;
  });

  // Category maxes (from filled boxes) and the total of maxes
  let total = 0;
  SCORING.categories.forEach(cat => {
    const values = cat.subs.map(s => draft[s.id]).filter(v => v !== undefined);
    const max = values.length ? Math.max(...values) : 0;
    document.getElementById(`max-${cat.id}`).textContent = `Max ${max} pts`;
    total += max;
  });

  pointsTotal.textContent = `${total} / 100`;

  // Error message (first problem only)
  let message = '';
  if (hasEmpty)          message = 'One or more sub-category boxes are empty.';
  else if (hasInvalid)   message = 'Points must be whole numbers, 0 or greater.';
  else if (total !== 100) message = `Must total 100 (currently ${Math.abs(total - 100)} ${total > 100 ? 'over' : 'under'}).`;

  const valid = message === '';
  pointsError.textContent = message;
  pointsTotal.classList.toggle('points-total--ok', valid);
  pointsTotal.classList.toggle('points-total--bad', !valid);
  applyButton.disabled = !valid;
  unappliedNote.classList.toggle('hidden', !differsFromMap);

  return valid ? draft : null;
}

// Applies the entered points: re-score, restyle, refresh popups, legend and the top-sites list
function applyPoints() {
  const draft = validatePointsForm();
  if (!draft) return;

  appliedPoints = draft;
  rescoreAllCrossings();
  if (topSitesN) renderTopSites();
  renderLegend();
  validatePointsForm();                                               // clears the "not yet applied" note
}

// Restores the Decision_Matrix defaults and applies them
function resetPoints() {
  pointsForm.querySelectorAll('input').forEach(input => { input.value = DEFAULT_POINTS[input.dataset.sub]; });
  applyPoints();
}

applyButton.addEventListener('click', applyPoints);
document.getElementById('reset-points').addEventListener('click', resetPoints);

// Expand / collapse every category section
document.getElementById('expand-all').addEventListener('click', () =>
  pointsForm.querySelectorAll('details').forEach(d => { d.open = true; }));
document.getElementById('collapse-all').addEventListener('click', () =>
  pointsForm.querySelectorAll('details').forEach(d => { d.open = false; }));

// "How scoring works" info box (ⓘ button)
const infoButton = document.getElementById('points-info-btn');
const infoBox = document.getElementById('points-info');
infoButton.addEventListener('click', () => {
  const opening = infoBox.classList.contains('hidden');
  infoBox.classList.toggle('hidden', !opening);
  infoButton.setAttribute('aria-expanded', String(opening));
});

buildPointsForm();
validatePointsForm();                                                 // run once at load

// ==================================
// 9. SPLASH / METHODOLOGY SCREENS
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
