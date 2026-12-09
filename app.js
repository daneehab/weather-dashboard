// Weather dashboard.
// Two free Open-Meteo endpoints are used: one turns a city name into
// coordinates, the other returns the weather for those coordinates.

const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const SAVED_KEY = "weather-dashboard.saved.v1";

const form = document.getElementById("search-form");
const input = document.getElementById("city-input");
const status = document.getElementById("status");
const currentCard = document.getElementById("current");
const currentTitle = document.getElementById("current-title");
const currentSub = document.getElementById("current-sub");
const currentTemp = document.getElementById("current-temp");
const currentCondition = document.getElementById("current-condition");
const currentWind = document.getElementById("current-wind");
const currentHumidity = document.getElementById("current-humidity");
const forecastList = document.getElementById("forecast");
const saveButton = document.getElementById("save-btn");
const savedList = document.getElementById("saved-list");
const savedEmpty = document.getElementById("saved-empty");
const unitButtons = document.querySelectorAll(".unit-toggle__btn");

// The app keeps everything it needs to draw the screen in this one object.
const state = {
  unit: "c", // "c" or "f"
  place: null, // { name, country, latitude, longitude }
  weather: null, // the forecast response
  saved: loadSaved(),
};

/* ---------- Saved cities ---------- */

function loadSaved() {
  try {
    const raw = localStorage.getItem(SAVED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn("Could not read saved cities:", error);
    return [];
  }
}

function persistSaved() {
  localStorage.setItem(SAVED_KEY, JSON.stringify(state.saved));
}

function isSaved(place) {
  return state.saved.some(
    (item) => item.latitude === place.latitude && item.longitude === place.longitude
  );
}

function toggleSaved(place) {
  if (isSaved(place)) {
    state.saved = state.saved.filter(
      (item) => !(item.latitude === place.latitude && item.longitude === place.longitude)
    );
  } else {
    state.saved = [...state.saved, place];
  }
  persistSaved();
  renderSaved();
  renderSaveButton();
}

function renderSaved() {
  savedList.innerHTML = "";

  state.saved.forEach((place) => {
    const item = document.createElement("li");

    const openButton = document.createElement("button");
    openButton.type = "button";
    openButton.className = "chip";
    openButton.textContent = place.name;
    openButton.addEventListener("click", () => loadWeather(place));

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "chip__remove";
    removeButton.textContent = "\u00d7";
    removeButton.setAttribute("aria-label", "Remove " + place.name);
    removeButton.addEventListener("click", () => toggleSaved(place));

    item.append(openButton, removeButton);
    savedList.appendChild(item);
  });

  savedEmpty.hidden = state.saved.length > 0;
}

/* ---------- Weather code helpers ---------- */

function describeWeather(code) {
  if (code === 0) return { label: "Clear sky", icon: "\u2600\ufe0f" };
  if (code <= 3) return { label: "Partly cloudy", icon: "\u26c5" };
  if (code === 45 || code === 48) return { label: "Fog", icon: "\ud83c\udf2b\ufe0f" };
  if (code >= 51 && code <= 57) return { label: "Drizzle", icon: "\ud83c\udf26\ufe0f" };
  if (code >= 61 && code <= 67) return { label: "Rain", icon: "\ud83c\udf27\ufe0f" };
  if (code >= 71 && code <= 77) return { label: "Snow", icon: "\u2744\ufe0f" };
  if (code >= 80 && code <= 82) return { label: "Rain showers", icon: "\ud83c\udf26\ufe0f" };
  if (code >= 85 && code <= 86) return { label: "Snow showers", icon: "\ud83c\udf28\ufe0f" };
  if (code >= 95) return { label: "Thunderstorm", icon: "\u26c8\ufe0f" };
  return { label: "Unknown", icon: "\ud83c\udf21\ufe0f" };
}

// Open-Meteo always answers in Celsius. Fahrenheit is converted here.
function toDisplayUnit(celsius) {
  if (celsius === null || celsius === undefined) return "--";
  const value = state.unit === "f" ? (celsius * 9) / 5 + 32 : celsius;
  return Math.round(value) + "\u00b0";
}

function formatDay(isoDate) {
  const date = new Date(isoDate + "T12:00:00");
  return date.toLocaleDateString(undefined, { weekday: "short" });
}

/* ---------- Talking to the API ---------- */

async function findCity(name) {
  const url = GEO_URL + "?name=" + encodeURIComponent(name) + "&count=1&language=en&format=json";
  const response = await fetch(url);
  if (!response.ok) throw new Error("The city search failed. Try again.");
  const data = await response.json();
  const match = data.results && data.results[0];
  if (!match) throw new Error("No city called \"" + name + "\" was found.");
  return {
    name: match.name,
    country: match.country || "",
    latitude: match.latitude,
    longitude: match.longitude,
  };
}

async function fetchForecast(place) {
  const params = new URLSearchParams({
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    current: "temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    timezone: "auto",
    forecast_days: "7",
  });

  const response = await fetch(FORECAST_URL + "?" + params.toString());
  if (!response.ok) throw new Error("The weather service did not answer. Try again.");
  return response.json();
}

async function loadWeather(place) {
  setStatus("Loading weather for " + place.name + "...");

  try {
    const weather = await fetchForecast(place);
    state.place = place;
    state.weather = weather;
    render();
    setStatus("");
  } catch (error) {
    setStatus(error.message, true);
  }
}

/* ---------- Drawing the screen ---------- */

function setStatus(message, isError) {
  status.textContent = message;
  status.classList.toggle("is-error", Boolean(isError));
}

function renderSaveButton() {
  if (!state.place) return;
  const saved = isSaved(state.place);
  saveButton.textContent = saved ? "Saved" : "Save";
  saveButton.disabled = saved;
}

function render() {
  const { place, weather } = state;
  if (!place || !weather) return;

  currentCard.hidden = false;

  currentTitle.textContent = place.name;
  currentSub.textContent = place.country;

  const current = weather.current;
  const info = describeWeather(current.weather_code);

  currentTemp.textContent = toDisplayUnit(current.temperature_2m);
  currentCondition.textContent = info.icon + " " + info.label;
  currentWind.textContent = "Wind " + Math.round(current.wind_speed_10m) + " km/h";
  currentHumidity.textContent = "Humidity " + Math.round(current.relative_humidity_2m) + "%";

  forecastList.innerHTML = "";

  const days = weather.daily.time.slice(0, 7);
  days.forEach((day, index) => {
    const dayInfo = describeWeather(weather.daily.weather_code[index]);

    const item = document.createElement("li");

    const dayName = document.createElement("span");
    dayName.className = "day";
    dayName.textContent = index === 0 ? "Today" : formatDay(day);

    const icon = document.createElement("span");
    icon.className = "icon";
    icon.textContent = dayInfo.icon;
    icon.setAttribute("aria-hidden", "true");

    const high = document.createElement("span");
    high.className = "hi";
    high.textContent = toDisplayUnit(weather.daily.temperature_2m_max[index]);

    const low = document.createElement("span");
    low.className = "lo";
    low.textContent = " " + toDisplayUnit(weather.daily.temperature_2m_min[index]);

    item.append(dayName, icon, high, low);
    item.setAttribute("title", dayInfo.label);
    forecastList.appendChild(item);
  });

  renderSaveButton();
}

/* ---------- Events ---------- */

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = input.value.trim();
  if (!name) return;

  setStatus("Searching for " + name + "...");

  try {
    const place = await findCity(name);
    await loadWeather(place);
    input.value = "";
  } catch (error) {
    setStatus(error.message, true);
  }
});

saveButton.addEventListener("click", () => {
  if (state.place) toggleSaved(state.place);
});

unitButtons.forEach((button) => {
  button.addEventListener("click", () => {
    state.unit = button.dataset.unit;
    unitButtons.forEach((other) => {
      const active = other === button;
      other.classList.toggle("is-active", active);
      other.setAttribute("aria-pressed", String(active));
    });
    render();
  });
});

/* ---------- Start ---------- */

renderSaved();
