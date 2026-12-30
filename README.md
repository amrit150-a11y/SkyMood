# SkyMood — Live Weather

A clean, responsive weather web application built with vanilla HTML, CSS, and JavaScript, powered by the [Open-Meteo](https://open-meteo.com/) Geocoding and Forecast APIs. SkyMood displays current conditions, today's weather details, a 5-day forecast, °C/°F unit switching, and automatic/manual light & dark themes.

## Features

- **City Search & Geocoding:** Search any city worldwide using the Open-Meteo Geocoding API with request-race protection (`activeRequest` counter) so stale responses never overwrite newer searches.
- **Current Weather Overview:** Shows city, region/country, local date, large temperature readout, feels-like temperature, condition description, custom inline SVG weather icons, and last-updated time.
- **Today's Details:** Displays humidity, wind speed (`km/h`), maximum precipitation probability (`%`), and sunset time.
- **5-Day Forecast:** Renders daily high/low temperatures, weather summaries, and icons for **Today** through the next four days.
- **Unit Toggle (°C / °F):** Switch seamlessly between Celsius and Fahrenheit without re-fetching data.
- **Theme Persistence:** Respects system `prefers-color-scheme` on first load, supports manual light/dark switching, and saves the preference in `localStorage` under `skymood-theme`.

## Project Structure

```text
.
├── index.html      # App layout, search form, unit/theme toggles, weather & forecast containers
├── styles.css      # Styling, light/dark themes, weather icon modifiers, responsive layout
└── app.js          # API calls, formatting helpers, DOM rendering, theme & unit state
```

## Getting Started

Because the app uses `fetch()` against external APIs and is designed to be served over HTTP, run it through a local static server rather than opening `file://` directly:

1. Open the project folder in **VS Code**.
2. Start **Live Server** (or run `python -m http.server 5500` in the terminal).
3. Open `http://127.0.0.1:5500/index.html` in your browser.

## APIs Used

- **Open-Meteo Geocoding API:** `https://geocoding-api.open-meteo.com/v1/search`
- **Open-Meteo Forecast API:** `https://api.open-meteo.com/v1/forecast`
  - Query parameters used: `temperature_2m`, `relative_humidity_2m`, `apparent_temperature`, `is_day`, `weather_code`, `wind_speed_10m`, `daily` (`weather_code`, `temperature_2m_max`, `temperature_2m_min`, `sunset`, `precipitation_probability_max`), `timezone=auto`, `forecast_days=5`.

## Key Fixes Included

- **Timezone Parsing:** Replaced UTC-forced parsing (`Z` + `timeZone: "UTC"`) with local date/time parsing (`parseApiDateTime`) so `Updated` and `Sunset` align with the forecast timezone returned by `timezone=auto`.
- **Icon Class Modifiers:** Mapped weather icon types explicitly (`rainy`, `snowy`, `foggy`, `stormy`) instead of appending a raw `y` suffix.
- **Resilient Event Wiring:** Added null guards for optional toggle elements (`#theme-toggle`, `#unit-toggle`, `#search-form`).

## Troubleshooting

- **Stray number (e.g., `7`) in DevTools Console:** The app code does not log `7`. If you see a numeric badge next to a console entry, check for repeated logs, browser extensions, or Live Server injections—and test in an Incognito window to isolate extensions.

## License

Add your preferred license (for example, MIT) before publishing.
