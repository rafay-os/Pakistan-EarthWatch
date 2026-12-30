# Pakistan-EarthWatch

Pakistan EarthWatch is a web-based hydrological and satellite observation dashboard focused on Pakistan's river basins, reservoirs, and weather telemetry. It runs entirely in the browser: no backend, no build step, and no API keys.

> [!<img width="1344" height="756" alt="image_a109155f-6530-4530-9dce-138abdc93248" src="https://github.com/user-attachments/assets/81c800ad-74cc-43ef-98da-4ef34848fc83" />
]

https://github.com/user-attachments/assets/781f163d-5d3d-4cf7-ab96-be36bd847f5d

![Pakistan EarthWatch dashboard](Media/Screenshot.jpg)

##  This is an educational and informational project, **not a flood warning system**. River discharge values are model estimates from GloFAS, not gauge readings, and satellite data is delayed by a few days. For official alerts, follow [PMD](https://www.pmd.gov.pk/), [FFD Lahore](https://ffd.pmd.gov.pk/) and [NDMA](https://www.ndma.gov.pk/).


**Live demo:** https://rafay-os.github.io/Pakistan-EarthWatch/


## Contents

- [Features](#features)
- [Running Locally](#running-locally)
- [How to Use](#how-to-use)
- [Tech Stack & Data Sources](#tech-stack--data-sources)
- [Project Files](#project-files)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [Contributors](#contributors)

## Features

**Map**
- Satellite basemap with boundaries and place names
- Markers for Tarbela Dam, Mangla Dam, Chashma Barrage and Sukkur Barrage
- Markers for Islamabad, Lahore, Karachi, Peshawar, Quetta, Multan, Sargodha and Gilgit
- River flow heat layer built from eight points along the Indus and Jhelum
- Map legend and a **PK View** button to reset the view

**Satellite layers (NASA GIBS)**
- Precipitation rate
- Daytime land surface temperature
- Aerosol index (smoke, dust and smog)

**Telemetry and charts**
- Click a dam, city or any point on the map to load air temperature, rainfall, solar irradiance and river discharge
- Temperature and rainfall trend for the past week
- Current temperature comparison across eight cities
- River discharge at the four dam and barrage locations

**Tools**
- Regional hazard log and map markers from NASA EONET
- Bookmarks saved in your browser
- Export of daily temperature and rainfall as CSV or JSON

## Running Locally

### Requirements

- A modern browser (Chrome, Edge or Firefox)
- An internet connection, for map tiles, libraries and data
- [Git](https://git-scm.com/downloads) (optional, you can download the ZIP instead)

### 1. Get the code

```bash
git clone https://github.com/rafay-os/Pakistan-EarthWatch.git
cd Pakistan-EarthWatch
```

Without Git: on the repository page, choose **Code → Download ZIP**, then extract it.

### 2. Start it

Pick one of these:

**Option A: open the file.** Double-click `index.html`.

**Option B: VS Code Live Server (recommended for development).** Install the *Live Server* extension, open the folder, right-click `index.html` and choose **Open with Live Server**.

**Option C: Python's built-in server.**

```bash
python -m http.server 8000
```

Then open <http://localhost:8000>. On macOS or Linux, use `python3`.

There is nothing to install and nothing to configure.

## How to Use

1. The dashboard opens with Tarbela Dam selected.
2. Use **Satellite & Map Layers** on the left to switch layers on or off.
3. Click a station in **Key Dams & Stations**, or any point on the map.
4. Read the values under **Live Satellite Telemetry** and the trend chart below the map.
5. Press **Save Pin** to bookmark the selected location.
6. Press **CSV** or **JSON** to download its daily temperature and rainfall.

Bookmarks stay in your browser's `localStorage`. Clearing site data removes them.

## Tech Stack & Data Sources

- **Frontend:** HTML5, CSS3 and vanilla JavaScript
- **Mapping and charts:** [Leaflet](https://leafletjs.com/), [leaflet.heat](https://github.com/Leaflet/Leaflet.heat), [Chart.js](https://www.chartjs.org/)

| Source | Used for |
|---|---|
| [NASA GIBS](https://earthdata.nasa.gov/eosdis/science-system-description/eosdis-components/gibs) | Satellite overlay tiles |
| [NASA POWER API](https://power.larc.nasa.gov/) | Daily temperature, precipitation and solar irradiance |
| [Open-Meteo Weather API](https://open-meteo.com/) | Current city temperatures |
| [Open-Meteo Flood API (GloFAS)](https://open-meteo.com/en/docs/flood-api) | River discharge |
| [NASA EONET](https://eonet.gsfc.nasa.gov/) | Natural hazard events |
| Esri World Imagery | Basemap and boundary labels |

Each provider has its own terms of use and rate limits.

## Project Files

```text
Pakistan-EarthWatch/
├── index.html    # Dashboard layout and map containers
├── styles.css    # Styling and responsive rules
├── app.js        # Map layers, API requests, charts, bookmarks and export
├── Media/        # Screenshot and screen recording
└── README.md
```

## Troubleshooting

| Problem | What to try |
|---|---|
| Blank map or missing charts | Check your connection, and whether an ad blocker or firewall blocks `unpkg.com` or `jsdelivr.net` |
| A satellite layer shows nothing | The imagery may not be published yet for that date, or may not cover the area |
| Values stay at `--` | Open the browser console (`F12`) and look for failed requests |
| River discharge shows `N/A` | The Flood API has no river value for that point |

## Contributing

Contributions are welcome, from fixing a typo to adding a new data layer.

1. **Fork** this repository.
2. Clone your fork and create a branch:
   ```bash
   git clone https://github.com/YOUR_USERNAME/Pakistan-EarthWatch.git
   cd Pakistan-EarthWatch
   git checkout -b feature/short-description
   ```
3. Make your change and test it in the browser with the console open.
4. Commit and push:
   ```bash
   git add .
   git commit -m "Add short description of the change"
   git push origin feature/short-description
   ```
5. Open a **Pull Request**. Say what changed and why, and attach a screenshot for visual changes.

For larger changes, please [open an issue](https://github.com/rafay-os/Pakistan-EarthWatch/issues) first so we can discuss the idea.


**Live demo:** https://rafay-os.github.io/Pakistan-EarthWatch/

### Ideas to start with

- Show a clear error message when the EONET feed fails to load
- Make the "no events" message independent of the season
- Add solar irradiance and river discharge to the CSV and JSON export
- Escape bookmark names before inserting them into the page
- Add an English / Urdu language option
- Add more dams, barrages and cities
- Improve the layout on phones

### Reporting a bug

[Open an issue](https://github.com/rafay-os/Pakistan-EarthWatch/issues) with your browser, the steps to reproduce the problem, what you expected, and any console errors.

## Contributors

Thanks to everyone who helps improve Pakistan EarthWatch.

[![Contributors](https://contrib.rocks/image?repo=rafay-os/Pakistan-EarthWatch)](https://github.com/rafay-os/Pakistan-EarthWatch/graphs/contributors)
