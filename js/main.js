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
      id: 'countyBoundary',
      name: 'Vernon County Boundary',
      url: 'https://services.arcgis.com/XXXX/arcgis/rest/services/County_Boundary/FeatureServer/0',
      visible: true,
      style: { color: '#333', weight: 2, fillOpacity: 0 },
      popupFields: null              // no popup
    },
    {
      id: 'culverts',
      name: 'Culverts',
      url: 'https://services.arcgis.com/XXXX/arcgis/rest/services/Culverts/FeatureServer/0',
      visible: true,
      geometry: 'point',             // tells the loop to draw circle markers
      style: { radius: 5, color: '#fff', weight: 1, fillColor: '#2b7bba', fillOpacity: 0.9 },
      popupFields: { 'Structure ID': 'STRUCT_ID', 'Condition': 'CONDITION' },
      where: '1=1'                   // optional filter, e.g. "CONDITION = 'Poor'"
    },
    {
      id: 'roads',
      name: 'Roads',
      url: 'https://services.arcgis.com/XXXX/arcgis/rest/services/Roads/FeatureServer/0',
      visible: false,                // available in the layer control but off at start
      style: { color: '#888', weight: 1.5 },
      popupFields: { 'Road Name': 'ROAD_NAME' }
    }
  ]
};