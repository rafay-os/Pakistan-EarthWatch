const obsD = new Date();
obsD.setDate(obsD.getDate() - 2);
const nasaDate = `${obsD.getFullYear()}-${String(obsD.getMonth() + 1).padStart(2, '0')}-${String(obsD.getDate()).padStart(2, '0')}`;
document.getElementById('hdr-date').innerText = nasaDate;


const map = L.map('map').setView([30.5, 69.8], 5);

L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
  attribution: 'Esri & NASA EOSDIS'
}).addTo(map);


L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
  opacity: 0.75
}).addTo(map);

// Map View & Legend Controls
function resetPkView() {
  map.setView([30.5, 69.8], 5);
}

function toggleLegend() {
  document.getElementById('legend-box').classList.toggle('show');
}

// 3. NASA GIBS Overlay Layers
const gibsOverlays = {
  precip: L.tileLayer(`https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/IMERG_Precipitation_Rate/default/${nasaDate}/GoogleMapsCompatible_Level6/{z}/{y}/{x}.png`, { maxZoom: 6, opacity: 0.75 }),
  thermal: L.tileLayer(`https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_Land_Surface_Temp_Day/default/${nasaDate}/GoogleMapsCompatible_Level7/{z}/{y}/{x}.png`, { maxZoom: 7, opacity: 0.72 }),
  aerosol: L.tileLayer(`https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/OMPS_Aerosol_Index/default/${nasaDate}/GoogleMapsCompatible_Level6/{z}/{y}/{x}.png`, { maxZoom: 6, opacity: 0.72 })
};

function toggleGibs(key, on) {
  if (on) gibsOverlays[key].addTo(map);
  else map.removeLayer(gibsOverlays[key]);
}

// Flood / River Flow Heatflow Layer (based on real GloFAS river discharge)
let heatLayer = null;

function toggleHeatflow(visible) {
  if (!heatLayer) return;
  if (visible) heatLayer.addTo(map);
  else map.removeLayer(heatLayer);
}

// The flood model uses ~5 km grid cells, so a dam's own coordinates can land
// beside the river. For dams we check the nearby cells and keep the largest flow.
const flowCache = new Map();

async function fetchRiverFlow(lat, lon) {
  const isDam = dams.some(d => Math.abs(d.lat - lat) < 0.001 && Math.abs(d.lon - lon) < 0.001);
  const key = `${lat.toFixed(4)},${lon.toFixed(4)}`;
  if (flowCache.has(key)) return flowCache.get(key);

  const offsets = isDam ? [-0.1, -0.05, 0, 0.05, 0.1] : [0];
  const lats = [];
  const lons = [];
  offsets.forEach(dy => offsets.forEach(dx => {
    lats.push((lat + dy).toFixed(4));
    lons.push((lon + dx).toFixed(4));
  }));

  const request = fetch(`https://flood-api.open-meteo.com/v1/flood?latitude=${lats.join(',')}&longitude=${lons.join(',')}&daily=river_discharge&past_days=3&forecast_days=1`)
    .then(res => {
      if (!res.ok) throw new Error(`Flood API ${res.status}`);
      return res.json();
    })
    .then(data => {
      const latest = [].concat(data)
        .map(item => ((item.daily && item.daily.river_discharge) || []).filter(v => v !== null).pop())
        .filter(v => v !== undefined);
      return latest.length ? Math.max(...latest) : null;
    });

  flowCache.set(key, request);
  request.catch(() => flowCache.delete(key));
  return request;
}

async function buildFloodHeatflow() {
  const basinPoints = [
    { lat: 35.2, lon: 74.6 },      // Upper Indus
    { lat: 34.0886, lon: 72.6975 }, // Tarbela
    { lat: 33.1422, lon: 73.6450 }, // Mangla
    { lat: 32.4339, lon: 71.3789 }, // Chashma
    { lat: 32.0740, lon: 72.6861 }, // Sargodha / Lower Jhelum belt
    { lat: 30.1575, lon: 71.5249 }, // Multan / Central Punjab belt
    { lat: 27.6808, lon: 68.8472 }, // Sukkur
    { lat: 25.3960, lon: 68.3578 }  // Lower Indus / Kotri belt
  ];

  const heatPoints = [];

  for (const pt of basinPoints) {
    try {
      const flow = (await fetchRiverFlow(pt.lat, pt.lon)) || 0;
      heatPoints.push([pt.lat, pt.lon, Math.min(1, Math.max(0.15, flow / 2500))]);
    } catch {
      heatPoints.push([pt.lat, pt.lon, 0.15]);
    }
  }

  if (heatLayer) map.removeLayer(heatLayer);
  heatLayer = L.heatLayer(heatPoints, {
    radius: 38,
    blur: 24,
    maxZoom: 8,
    gradient: {
      0.2: '#0600C2',
      0.5: '#5A6268',
      0.75: '#3b82f6',
      1.0: '#ef4444'
    }
  }).addTo(map);
}

// 4. Real Dams & Cities Dataset
const dams = [
  { id: 'tarbela', name: 'Tarbela Dam', river: 'Indus River', lat: 34.0886, lon: 72.6975 },
  { id: 'mangla', name: 'Mangla Dam', river: 'Jhelum River', lat: 33.1422, lon: 73.6450 },
  { id: 'chashma', name: 'Chashma Barrage', river: 'Indus River', lat: 32.4339, lon: 71.3789 },
  { id: 'sukkur', name: 'Sukkur Barrage', river: 'Indus River', lat: 27.6808, lon: 68.8472 }
];

const cities = [
  { name: 'Islamabad', lat: 33.6844, lon: 73.0479 },
  { name: 'Lahore', lat: 31.5204, lon: 74.3587 },
  { name: 'Karachi', lat: 24.8607, lon: 67.0011 },
  { name: 'Peshawar', lat: 34.0151, lon: 71.5249 },
  { name: 'Quetta', lat: 30.1798, lon: 66.9750 },
  { name: 'Multan', lat: 30.1575, lon: 71.5249 },
  { name: 'Sargodha', lat: 32.0740, lon: 72.6861 },
  { name: 'Gilgit', lat: 35.9208, lon: 74.3080 }
];

const damLayerGroup = L.layerGroup().addTo(map);
const cityLayerGroup = L.layerGroup().addTo(map);
const pinLayerGroup = L.layerGroup().addTo(map);

function toggleGroup(type, on) {
  const grp = type === 'dams' ? damLayerGroup : cityLayerGroup;
  if (on) grp.addTo(map);
  else map.removeLayer(grp);
}


const stationListEl = document.getElementById('station-list');
dams.forEach(d => {
  const m = L.circleMarker([d.lat, d.lon], {
    radius: 8, color: '#0600C2', fillColor: '#0600C2', fillOpacity: 0.92
  }).addTo(damLayerGroup);
  m.bindTooltip(d.name, { permanent: true, direction: 'right', className: 'dam-label', offset: [8, 0] });
  m.on('click', () => loadStationTelemetry(d.name, d.lat, d.lon, true));

  const btn = document.createElement('button');
  btn.className = 'station-btn';
  btn.innerHTML = `<span>${d.name}</span><span style="color:#6366f1; font-weight:700;">DAM</span>`;
  btn.onclick = () => {
    map.flyTo([d.lat, d.lon], 7);
    loadStationTelemetry(d.name, d.lat, d.lon, true);
  };
  stationListEl.appendChild(btn);
});

// Add Cities to Map
cities.forEach(c => {
  const m = L.circleMarker([c.lat, c.lon], {
    radius: 5, color: '#5A6268', fillColor: '#5A6268', fillOpacity: 0.95
  }).addTo(cityLayerGroup);
  m.bindTooltip(c.name, { permanent: true, direction: 'top', className: 'city-label', offset: [0, -6] });
  m.on('click', () => loadStationTelemetry(c.name, c.lat, c.lon, false));
});

// Custom Location Bookmarks (Saved in localStorage)
let activePoint = { name: 'Tarbela Dam', lat: 34.0886, lon: 72.6975 };
let latestExportBundle = null;
let savedBookmarks = [];
try {
  savedBookmarks = JSON.parse(localStorage.getItem('pk_earthwatch_bookmarks')) || [];
} catch {}

// Wraps text in an element so Leaflet and the page never read it as HTML.
function textEl(tag, text, className) {
  const el = document.createElement(tag);
  el.textContent = text;
  if (className) el.className = className;
  return el;
}

function renderBookmarks() {
  pinLayerGroup.clearLayers();
  const box = document.getElementById('bookmarks-list');
  box.innerHTML = '';

  if (!savedBookmarks.length) {
    box.innerHTML = '<div style="font-size:11px; color:var(--muted);">No saved pins yet. Click map & press Save Pin.</div>';
    return;
  }

  savedBookmarks.forEach((bm, idx) => {
    const marker = L.circleMarker([bm.lat, bm.lon], {
      radius: 6,
      color: '#a855f7',
      fillColor: '#a855f7',
      fillOpacity: 0.92
    }).addTo(pinLayerGroup);
    const popup = document.createElement('div');
    popup.append(textEl('b', bm.name), document.createElement('br'), `${bm.lat.toFixed(3)}°N, ${bm.lon.toFixed(3)}°E`);
    marker.bindPopup(popup);
    marker.on('click', () => loadStationTelemetry(bm.name, bm.lat, bm.lon));

    const row = document.createElement('div');
    row.className = 'bookmark-entry';
    const select = textEl('button', bm.name, 'bookmark-select');
    select.type = 'button';
    select.addEventListener('click', () => openBookmark(idx));
    const remove = textEl('button', '×', 'bookmark-remove');
    remove.type = 'button';
    remove.title = 'Delete pin';
    remove.addEventListener('click', () => deleteBookmark(idx));
    row.append(select, remove);
    box.appendChild(row);
  });
}

function saveCurrentPin() {
  const fallbackName = activePoint.name || `Pin (${activePoint.lat.toFixed(2)}, ${activePoint.lon.toFixed(2)})`;
  const customName = prompt('Bookmark name likho:', fallbackName);
  if (!customName || !customName.trim()) return;

  savedBookmarks.push({
    name: customName.trim(),
    lat: Number(activePoint.lat.toFixed(4)),
    lon: Number(activePoint.lon.toFixed(4))
  });
  localStorage.setItem('pk_earthwatch_bookmarks', JSON.stringify(savedBookmarks));
  renderBookmarks();
}

function openBookmark(idx) {
  const bm = savedBookmarks[idx];
  if (!bm) return;
  map.flyTo([bm.lat, bm.lon], 7);
  loadStationTelemetry(bm.name, bm.lat, bm.lon);
}

function deleteBookmark(idx) {
  savedBookmarks.splice(idx, 1);
  localStorage.setItem('pk_earthwatch_bookmarks', JSON.stringify(savedBookmarks));
  renderBookmarks();
}

// Export Telemetry as CSV or JSON
function triggerDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function exportData(format) {
  if (!latestExportBundle || !latestExportBundle.days.length) {
    alert('Abhi telemetry data load nahi hua. Pehle kisi station ya map point par click karo.');
    return;
  }

  const slug = latestExportBundle.station.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  if (format === 'json') {
    triggerDownload(
      JSON.stringify(latestExportBundle, null, 2),
      `${slug}-earthwatch.json`,
      'application/json'
    );
    return;
  }

  const csvLines = [
    ['station', 'latitude', 'longitude', 'date', 'temp_2m_c', 'precip_mm'],
    ...latestExportBundle.days.map(d => [
      `"${latestExportBundle.station.replace(/"/g, '""')}"`,
      latestExportBundle.latitude,
      latestExportBundle.longitude,
      d.date,
      d.temp_2m_c,
      d.precip_mm
    ])
  ];
  triggerDownload(
    csvLines.map(line => line.join(',')).join('\n'),
    `${slug}-earthwatch.csv`,
    'text/csv;charset=utf-8;'
  );
}

// 5. Initialize Charts
const trendChart = new Chart(document.getElementById('trendChart'), {
  type: 'line',
  data: {
    labels: [],
    datasets: [
      { label: 'Temp (°C)', data: [], borderColor: '#5A6268', backgroundColor: 'rgba(90,98,104,0.22)', tension: 0.35, fill: true, yAxisID: 'y' },
      { label: 'Rain (mm)', data: [], borderColor: '#0600C2', backgroundColor: 'rgba(6,0,194,0.45)', type: 'bar', yAxisID: 'y1' }
    ]
  },
  options: {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { labels: { color: '#c9d1d9', font: { size: 10 } } } },
    scales: {
      x: { ticks: { color: '#8b949e', font: { size: 10 } }, grid: { color: '#1e242b' } },
      y: { position: 'left', ticks: { color: '#9aa2a8', font: { size: 10 } }, grid: { color: '#1e242b' } },
      y1: { position: 'right', ticks: { color: '#6366f1', font: { size: 10 } }, grid: { drawOnChartArea: false } }
    }
  }
});

const cityChart = new Chart(document.getElementById('cityChart'), {
  type: 'bar',
  data: {
    labels: cities.map(c => c.name),
    datasets: [{ label: 'Live Temp (°C)', data: [], backgroundColor: '#5A6268', borderRadius: 4 }]
  },
  options: {
    indexAxis: 'y',
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { ticks: { color: '#8b949e', font: { size: 10 } }, grid: { color: '#1e242b' } },
      y: { ticks: { color: '#e6edf3', font: { size: 10 } }, grid: { display: false } }
    }
  }
});

const miniBarChart = new Chart(document.getElementById('miniBarChart'), {
  type: 'bar',
  data: {
    labels: ['Tarbela', 'Mangla', 'Chashma', 'Sukkur'],
    datasets: [{ label: 'River Flow (m³/s)', data: [0, 0, 0, 0], backgroundColor: ['#0600C2', '#5A6268', '#10b981', '#3b82f6'], borderRadius: 4 }]
  },
  options: {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { ticks: { color: '#8b949e', font: { size: 10 } }, grid: { display: false } },
      y: { ticks: { color: '#8b949e', font: { size: 9 } }, grid: { color: '#1e242b' } }
    }
  }
});

// 6. Load Real NASA POWER + GloFAS River Discharge for Selected Station
async function loadStationTelemetry(name, lat, lon) {
  const point = { name, lat, lon };
  activePoint = point;
  document.getElementById('hdr-station').innerText = name;
  document.getElementById('trend-label').innerText = name;
  document.getElementById('map-banner').innerText = `Syncing NASA POWER & GloFAS River Discharge for ${name}...`;

  const endD = new Date(); endD.setDate(endD.getDate() - 2);
  const startD = new Date(); startD.setDate(startD.getDate() - 9);
  const fmt = dt => `${dt.getFullYear()}${String(dt.getMonth() + 1).padStart(2, '0')}${String(dt.getDate()).padStart(2, '0')}`;

  try {
    const pRes = await fetch(`https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M,PRECTOTCORR,ALLSKY_SFC_SW_DWN&community=RE&longitude=${lon.toFixed(4)}&latitude=${lat.toFixed(4)}&start=${fmt(startD)}&end=${fmt(endD)}&format=JSON`);
    const pJson = await pRes.json();
    if (activePoint !== point) return;
    const params = pJson.properties.parameter;

    const dates = Object.keys(params.T2M).filter(k => params.T2M[k] !== -999);
    const temps = dates.map(k => params.T2M[k]);
    const rains = dates.map(k => params.PRECTOTCORR[k] < 0 ? 0 : params.PRECTOTCORR[k]);
    const solars = dates.map(k => params.ALLSKY_SFC_SW_DWN[k]).filter(v => v !== -999);

    const latestTemp = temps[temps.length - 1] ?? '--';
    const latestSolar = solars[solars.length - 1] ?? '--';
    const totalRain = rains.reduce((a, b) => a + b, 0).toFixed(1);

    document.getElementById('kpi-temp').innerText = `${latestTemp} °C`;
    document.getElementById('kpi-rain').innerText = `${totalRain} mm`;
    document.getElementById('kpi-solar').innerText = `${latestSolar} kWh/m²`;

    latestExportBundle = {
      station: name,
      latitude: Number(lat.toFixed(4)),
      longitude: Number(lon.toFixed(4)),
      exportedAt: new Date().toISOString(),
      days: dates.map((k, i) => ({
        date: k,
        temp_2m_c: temps[i],
        precip_mm: rains[i]
      }))
    };

    trendChart.data.labels = dates.map(d => `${d.slice(4, 6)}/${d.slice(6, 8)}`);
    trendChart.data.datasets[0].data = temps;
    trendChart.data.datasets[1].data = rains;
    trendChart.update();

    const latestFlow = await fetchRiverFlow(lat, lon);
    if (activePoint !== point) return;
    document.getElementById('kpi-river').innerText = latestFlow !== null ? `${latestFlow.toFixed(1)} m³/s` : 'N/A (Land)';
    document.getElementById('map-banner').innerText = `${name} (${lat.toFixed(2)}°N, ${lon.toFixed(2)}°E) — NASA Satellite Data Active`;
  } catch (e) {
    if (activePoint !== point) return;
    document.getElementById('map-banner').innerText = `Error syncing telemetry for ${name}`;
  }
}

// 7. Load Real River Discharge for All 4 Major Dams
async function loadAllDamsFlow() {
  const flowVals = [];
  for (const d of dams) {
    const el = document.getElementById(`st-${d.id}`);
    try {
      const val = await fetchRiverFlow(d.lat, d.lon);
      if (val === null) throw new Error('No data');
      flowVals.push(val);
      el.innerText = `${val.toFixed(0)} m³/s`;
      if (val > 3000) el.className = 'pill-warn';
    } catch {
      flowVals.push(null);
      el.innerText = 'N/A';
    }
  }
  miniBarChart.data.datasets[0].data = flowVals;
  miniBarChart.update();
}

// 8. Load Live Temperatures for All 8 Pakistan Cities
async function loadCityComparison() {
  const lats = cities.map(c => c.lat).join(',');
  const lons = cities.map(c => c.lon).join(',');
  try {
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m`);
    const arr = await res.json();
    const temps = arr.map(item => item.current.temperature_2m);
    cityChart.data.datasets[0].data = temps;
    cityChart.update();
  } catch {}
}

// 9. NASA EONET Regional Events Log
const eonetLog = document.getElementById('eonet-log');

fetch('https://eonet.gsfc.nasa.gov/api/v3/events?limit=150&status=open')
  .then(r => {
    if (!r.ok) throw new Error(`EONET ${r.status}`);
    return r.json();
  })
  .then(data => {
    const rows = [];
    (data.events || []).forEach(ev => {
      // The last entry is the most recent position of a moving event.
      const geo = ev.geometry && ev.geometry[ev.geometry.length - 1];
      if (!geo || !Array.isArray(geo.coordinates)) return;
      const [lon, lat] = geo.coordinates;
      if (lat < 20 || lat > 40 || lon < 58 || lon > 80) return;

      const row = textEl('div', '• ');
      const type = textEl('strong', `${ev.categories[0].title}: `);
      type.style.color = '#ef4444';
      row.append(type, ev.title);
      rows.push(row);
      L.circleMarker([lat, lon], { radius: 8, color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.8 }).addTo(map).bindPopup(textEl('span', ev.title));
    });

    document.getElementById('hdr-eonet').innerText = rows.length;
    if (rows.length) eonetLog.replaceChildren(...rows);
    else eonetLog.textContent = 'NASA EONET lists no open events in this region. This does not check river levels; see PMD and NDMA for official alerts.';
  })
  .catch(() => {
    document.getElementById('hdr-eonet').innerText = '--';
    eonetLog.textContent = "Couldn't load the NASA EONET feed. Please reload to try again.";
  });

// Map arbitrary click
map.on('click', e => loadStationTelemetry(`Point (${e.latlng.lat.toFixed(2)}, ${e.latlng.lng.toFixed(2)})`, e.latlng.lat, e.latlng.lng));

// Initial Boot
renderBookmarks();
loadStationTelemetry('Tarbela Dam', 34.0886, 72.6975);
loadAllDamsFlow();
loadCityComparison();
buildFloodHeatflow();


// GitHub contributors panel: names and avatars come from the GitHub API.
(() => {
  const REPO = 'rafay-os/Pakistan-EarthWatch';
  const CACHE_KEY = 'pk_earthwatch_contributors';
  const OWNER = [{ login: 'rafay-os', avatar_url: 'https://github.com/rafay-os.png', html_url: 'https://github.com/rafay-os' }];

  const button = document.getElementById('gh-button');
  const panel = document.getElementById('gh-panel');
  const list = document.getElementById('gh-list');
  let loaded = false;

  function render(people) {
    list.replaceChildren(...people.map(p => {
      const row = document.createElement('a');
      row.className = 'gh-person';
      row.href = p.html_url;
      row.target = '_blank';
      row.rel = 'noopener';

      const img = document.createElement('img');
      img.src = p.avatar_url;
      img.alt = '';

      const name = document.createElement('span');
      name.textContent = p.login;

      row.append(img, name);
      if (p.contributions) {
        const count = document.createElement('small');
        count.textContent = `${p.contributions} commit${p.contributions === 1 ? '' : 's'}`;
        row.append(count);
      }
      return row;
    }));
  }

  async function load() {
    if (loaded) return;
    loaded = true;
    try {
      // Cached per tab, because GitHub limits requests without a login.
      let people = null;
      try { people = JSON.parse(sessionStorage.getItem(CACHE_KEY)); } catch {}

      if (!people) {
        const res = await fetch(`https://api.github.com/repos/${REPO}/contributors?per_page=100`);
        if (!res.ok) throw new Error(res.status);
        people = (await res.json()).filter(p => p.type !== 'Bot');
        try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(people)); } catch {}
      }
      render(people);
    } catch {
      loaded = false; // try again next time the panel opens
      render(OWNER);
      const note = document.createElement('div');
      note.className = 'gh-note';
      note.textContent = "Couldn't load the full list. See it on GitHub below.";
      list.append(note);
    }
  }

  function setOpen(open) {
    panel.hidden = !open;
    button.setAttribute('aria-expanded', open);
    if (open) load();
  }

  button.addEventListener('click', () => setOpen(panel.hidden));
  document.addEventListener('click', e => {
    if (!e.target.closest('.gh-wrap')) setOpen(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') setOpen(false);
  });
})();
