const geocodingUrl = "https://geocoding-api.open-meteo.com/v1/search";
const forecastUrl = "https://api.open-meteo.com/v1/forecast";

const weatherDescriptions = {
  0: "Clear sky",
  1: "Mostly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Foggy",
  48: "Icy fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Heavy drizzle",
  56: "Freezing drizzle",
  57: "Freezing drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  66: "Freezing rain",
  67: "Freezing rain",
  71: "Light snow",
  73: "Snow",
  75: "Heavy snow",
  77: "Snow grains",
  80: "Rain showers",
  81: "Rain showers",
  82: "Heavy showers",
  85: "Snow showers",
  86: "Heavy snow showers",
  95: "Thunderstorm",
  96: "Thunder & hail",
  99: "Thunder & hail",
};

const iconMarkup = {
  sun: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="8.5"></circle><path d="M24 4v5m0 30v5M4 24h5m30 0h5M9.9 9.9l3.5 3.5m21.2 21.2 3.5 3.5m0-28.2-3.5 3.5M13.4 34.6l-3.5 3.5"></path></svg>',
  partly: '<svg viewBox="0 0 48 48"><path d="M32 20a10 10 0 0 0-19.2 4.2"></path><path d="M32 5v4m11 1-2.8 2.8M22 10l2.8 2.8M42 20h-4"></path><path d="M13 37h21a7 7 0 0 0 0-14 9 9 0 0 0-17-1.2A7.6 7.6 0 0 0 13 37Z"></path></svg>',
  cloud: '<svg viewBox="0 0 48 48"><path d="M12 37h23a9 9 0 0 0 .2-18A12 12 0 0 0 12 21.5 7.8 7.8 0 0 0 12 37Z"></path></svg>',
  rain: '<svg viewBox="0 0 48 48"><path d="M11 30h25a8 8 0 0 0-.2-16A11 11 0 0 0 14 15.5 7.2 7.2 0 0 0 11 30Z"></path><path d="m17 35-2 5m11-5-2 5m11-5-2 5"></path></svg>',
  snow: '<svg viewBox="0 0 48 48"><path d="M11 28h25a8 8 0 0 0-.2-16A11 11 0 0 0 14 13.5 7.2 7.2 0 0 0 11 28Z"></path><path d="M17 34v8m-3-2 6-4m0 0-6-4m17 2v8m-3-2 6-4m0 0-6-4"></path></svg>',
  storm: '<svg viewBox="0 0 48 48"><path d="M11 28h25a8 8 0 0 0-.2-16A11 11 0 0 0 14 13.5 7.2 7.2 0 0 0 11 28Z"></path><path class="bolt" d="m25 29-7 10h7l-2 7 10-12h-7l3-5Z"></path></svg>',
  fog: '<svg viewBox="0 0 48 48"><path d="M13 24h22a7 7 0 0 0-.2-14A10 10 0 0 0 14 11.5 6.5 6.5 0 0 0 13 24Zm-6 7h31M10 37h25"></path></svg>',
};

const elements = {
  form: document.querySelector("#search-form"),
  input: document.querySelector("#city-input"),
  status: document.querySelector("#status-message"),
  city: document.querySelector("#city-name"),
  location: document.querySelector("#location-detail"),
  date: document.querySelector("#current-date"),
  temperature: document.querySelector("#current-temperature"),
  icon: document.querySelector("#current-icon"),
  condition: document.querySelector("#current-condition"),
  feelsLike: document.querySelector("#feels-like"),
  updated: document.querySelector("#updated-time"),
  humidity: document.querySelector("#humidity"),
  wind: document.querySelector("#wind"),
  rain: document.querySelector("#rain"),
  sunset: document.querySelector("#sunset"),
  forecast: document.querySelector("#forecast-grid"),
  unitToggle: document.querySelector("#unit-toggle"),
};

let temperatureUnit = "c";
let latestWeather = null;
let activeRequest = 0;

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const themeToggle = document.querySelector("#theme-toggle");
  if (!themeToggle) return;
  const isDark = theme === "dark";
  themeToggle.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} mode`);
  themeToggle.setAttribute("title", `Switch to ${isDark ? "light" : "dark"} mode`);
  document.querySelector('meta[name="theme-color"]')?.setAttribute(
    "content",
    isDark ? "#0d1320" : "#f3f6fb",
  );
}

const savedTheme = localStorage.getItem("skymood-theme");
const preferredTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
applyTheme(savedTheme || preferredTheme);

document.querySelector("#theme-toggle")?.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem("skymood-theme", nextTheme);
  applyTheme(nextTheme);
});

function iconType(code, isDay = true) {
  if (code === 0) return isDay ? "sun" : "cloud";
  if (code === 1 || code === 2) return "partly";
  if (code === 3) return "cloud";
  if ([45, 48].includes(code)) return "fog";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "snow";
  if ([95, 96, 99].includes(code)) return "storm";
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "rain";
  return "partly";
}

function description(code) {
  return weatherDescriptions[code] || "Variable conditions";
}

function renderIcon(element, code, isDay = true) {
  const type = iconType(code, isDay);
  const modifierMap = {
    rain: "rainy",
    snow: "snowy",
    fog: "foggy",
    storm: "stormy",
  };
  const modifier = modifierMap[type] || "";
  element.className = `weather-icon ${modifier}`.trim();
  element.innerHTML = iconMarkup[type];
}

function temperature(value) {
  const converted = temperatureUnit === "f" ? (value * 9) / 5 + 32 : value;
  return `${Math.round(converted)}°`;
}

function dayName(dateString, index) {
  if (index === 0) return "Today";
  const [year, month, day] = dateString.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(
    new Date(year, month - 1, day, 12, 0, 0),
  );
}

function parseApiDateTime(dateTime) {
  if (!dateTime) return new Date(NaN);
  const normalized = dateTime.replace(" ", "T");
  const [datePart, timePart = "00:00"] = normalized.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  const [hour = 0, minute = 0, second = 0] = timePart.replace(/Z$/, "").split(":").map(Number);
  return new Date(year, month - 1, day, hour, minute, second);
}

function formatTime(dateString) {
  const parsed = parseApiDateTime(dateString);
  if (Number.isNaN(parsed.getTime())) return "--";
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
}

function renderForecast(days) {
  elements.forecast.replaceChildren();
  days.forEach((day, index) => {
    const card = document.createElement("article");
    card.className = "forecast-day";

    const name = document.createElement("span");
    name.className = "forecast-day-name";
    name.textContent = dayName(day.date, index);

    const icon = document.createElement("span");
    renderIcon(icon, day.code);
    icon.setAttribute("aria-label", description(day.code));

    const summary = document.createElement("span");
    summary.className = "forecast-description";
    summary.textContent = description(day.code);

    const temperatures = document.createElement("span");
    temperatures.className = "forecast-temps";

    const high = document.createElement("span");
    high.className = "forecast-high";
    high.textContent = temperature(day.high);

    const low = document.createElement("span");
    low.className = "forecast-low";
    low.textContent = temperature(day.low);

    temperatures.append(high, low);
    card.append(name, icon, summary, temperatures);
    elements.forecast.append(card);
  });
}

function renderWeather(weather) {
  latestWeather = weather;
  const { place, current, daily } = weather;
  const currentDate = parseApiDateTime(current.time);

  elements.city.textContent = place.name;
  elements.location.textContent = [place.admin1, place.country]
    .filter((part, index, all) => part && all.indexOf(part) === index)
    .join(", ");

  elements.date.textContent = Number.isNaN(currentDate.getTime())
    ? ""
    : new Intl.DateTimeFormat(undefined, {
        weekday: "long",
        month: "long",
        day: "numeric",
      }).format(currentDate);

  elements.temperature.innerHTML = `${temperature(current.temperature_2m).replace("°", "")}<span>°</span>`;
  elements.feelsLike.textContent = temperature(current.apparent_temperature);
  elements.condition.textContent = description(current.weather_code);
  renderIcon(elements.icon, current.weather_code, current.is_day === 1);

  elements.humidity.textContent = `${current.relative_humidity_2m}%`;
  elements.wind.textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  elements.rain.textContent = `${daily.precipitation_probability_max[0] ?? 0}%`;
  elements.sunset.textContent = formatTime(daily.sunset[0]);
  elements.updated.textContent = formatTime(current.time);

  const days = daily.time.map((date, index) => ({
    date,
    code: daily.weather_code[index],
    high: daily.temperature_2m_max[index],
    low: daily.temperature_2m_min[index],
  }));
  renderForecast(days);
}

async function fetchWeather(place, requestId) {
  const params = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,sunset,precipitation_probability_max",
    timezone: "auto",
    forecast_days: "5",
  });
  const response = await fetch(`${forecastUrl}?${params}`);
  if (!response.ok) throw new Error("Weather data is temporarily unavailable. Please try again.");
  const data = await response.json();
  if (!data.current || !data.daily || !data.daily.time?.length) {
    throw new Error("We couldn't find a forecast for this location. Try another city.");
  }
  if (requestId === activeRequest) {
    renderWeather({
      place,
      current: data.current,
      daily: data.daily,
      timezone: data.timezone,
    });
  }
}

async function searchCity(query) {
  const requestId = ++activeRequest;
  elements.status.textContent = "";
  elements.forecast.innerHTML = '<div class="forecast-placeholder">Gathering your forecast<span>...</span></div>';
  elements.condition.textContent = "Loading weather...";
  try {
    const params = new URLSearchParams({ name: query, count: "1", language: "en", format: "json" });
    const response = await fetch(`${geocodingUrl}?${params}`);
    if (!response.ok) throw new Error("City search is temporarily unavailable. Please try again.");
    const data = await response.json();
    if (!data.results?.length) throw new Error(`We couldn't find “${query}”. Check the spelling and try again.`);
    await fetchWeather(data.results[0], requestId);
  } catch (error) {
    if (requestId !== activeRequest) return;
    elements.status.textContent = error instanceof Error
      ? error.message
      : "Something went wrong while loading the weather. Please try again.";
    elements.condition.textContent = latestWeather
      ? description(latestWeather.current.weather_code)
      : "Weather unavailable";
    if (!latestWeather) {
      elements.forecast.innerHTML = '<div class="forecast-placeholder">Your forecast will appear here.</div>';
    }
  }
}

function refreshTemperatures() {
  if (latestWeather) renderWeather(latestWeather);
  document.querySelectorAll(".unit-option").forEach((option) => {
    option.classList.toggle("active", option.dataset.unit === temperatureUnit);
  });
  elements.unitToggle?.setAttribute(
    "aria-label",
    `Temperature unit: ${temperatureUnit === "c" ? "Celsius" : "Fahrenheit"}. Switch unit`,
  );
}

elements.form?.addEventListener("submit", (event) => {
  event.preventDefault();
  const query = elements.input.value.trim();
  if (!query) {
    elements.status.textContent = "Enter a city to see its weather.";
    elements.input.focus();
    return;
  }
  searchCity(query);
});

elements.unitToggle?.addEventListener("click", () => {
  temperatureUnit = temperatureUnit === "c" ? "f" : "c";
  refreshTemperatures();
});

refreshTemperatures();
searchCity("London");