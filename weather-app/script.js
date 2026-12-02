const form = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const locationBtn = document.getElementById("locationBtn");
const message = document.getElementById("message");
const panel = document.getElementById("weatherPanel");

const weatherCodes = {
  0:["Clear sky","☀️"], 1:["Mainly clear","🌤️"], 2:["Partly cloudy","⛅"], 3:["Overcast","☁️"],
  45:["Fog","🌫️"], 48:["Rime fog","🌫️"], 51:["Light drizzle","🌦️"], 53:["Drizzle","🌦️"],
  55:["Heavy drizzle","🌧️"], 56:["Freezing drizzle","🌧️"], 57:["Freezing drizzle","🌧️"],
  61:["Light rain","🌦️"], 63:["Rain","🌧️"], 65:["Heavy rain","🌧️"], 66:["Freezing rain","🌧️"],
  67:["Heavy freezing rain","🌧️"], 71:["Light snow","🌨️"], 73:["Snow","🌨️"], 75:["Heavy snow","❄️"],
  77:["Snow grains","🌨️"], 80:["Rain showers","🌦️"], 81:["Rain showers","🌧️"], 82:["Heavy showers","⛈️"],
  85:["Snow showers","🌨️"], 86:["Heavy snow showers","❄️"], 95:["Thunderstorm","⛈️"],
  96:["Thunderstorm with hail","⛈️"], 99:["Thunderstorm with hail","⛈️"]
};

function showMessage(text, isError = false) {
  message.textContent = text;
  message.style.color = isError ? "#ffb6a9" : "#b9c9d8";
}
function describe(code) { return weatherCodes[code] || ["Unknown conditions","🌡️"]; }
function formatDay(date) {
  return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday:"short" });
}

async function loadWeather(latitude, longitude, placeName) {
  showMessage("Getting the latest forecast…");
  panel.hidden = true;
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,surface_pressure,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=5`;
    const response = await fetch(url);
    if (!response.ok) throw new Error("Weather service is unavailable. Please try again.");
    const data = await response.json();
    const current = data.current;
    const [condition, icon] = describe(current.weather_code);
    document.getElementById("cityName").textContent = placeName;
    document.getElementById("dateText").textContent = new Date().toLocaleDateString(undefined, { weekday:"long", day:"numeric", month:"long" });
    document.getElementById("weatherIcon").textContent = current.is_day ? icon : (current.weather_code === 0 ? "🌙" : icon);
    document.getElementById("temperature").textContent = Math.round(current.temperature_2m);
    document.getElementById("condition").textContent = condition;
    document.getElementById("feelsLike").textContent = Math.round(current.apparent_temperature);
    document.getElementById("humidity").textContent = `${current.relative_humidity_2m}%`;
    document.getElementById("wind").textContent = `${Math.round(current.wind_speed_10m)} km/h`;
    document.getElementById("pressure").textContent = `${Math.round(current.surface_pressure)} hPa`;

    const forecast = document.getElementById("forecast");
    forecast.innerHTML = "";
    data.daily.time.forEach((date, index) => {
      const [label, dayIcon] = describe(data.daily.weather_code[index]);
      const card = document.createElement("article");
      card.className = "forecast-day";
      card.innerHTML = `<div class="day">${index === 0 ? "Today" : formatDay(date)}</div>
        <div class="icon" title="${label}">${dayIcon}</div>
        <div class="range">${Math.round(data.daily.temperature_2m_max[index])}° <span class="low">${Math.round(data.daily.temperature_2m_min[index])}°</span></div>
        <div class="rain">💧 ${data.daily.precipitation_probability_max[index] ?? 0}%</div>`;
      forecast.appendChild(card);
    });
    panel.hidden = false;
    showMessage(`Showing live weather for ${placeName}.`);
  } catch (error) {
    showMessage(error.message || "Something went wrong. Please try again.", true);
  }
}

async function searchCity(city) {
  if (!city.trim()) return;
  showMessage("Finding your city…");
  try {
    const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
    if (!response.ok) throw new Error("Could not search for that city.");
    const result = await response.json();
    if (!result.results?.length) throw new Error("City not found. Check the spelling and try again.");
    const place = result.results[0];
    const name = [place.name, place.admin1, place.country].filter(Boolean).join(", ");
    await loadWeather(place.latitude, place.longitude, name);
  } catch (error) {
    showMessage(error.message, true);
  }
}

form.addEventListener("submit", event => {
  event.preventDefault();
  searchCity(cityInput.value);
});
locationBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    showMessage("Location is not supported by this browser. Search for a city instead.", true);
    return;
  }
  showMessage("Requesting your location…");
  navigator.geolocation.getCurrentPosition(
    position => loadWeather(position.coords.latitude, position.coords.longitude, "Your location"),
    () => showMessage("Location permission was not granted. You can search for a city instead.", true),
    { enableHighAccuracy:false, timeout:10000 }
  );
});

// Default city shown on first visit.
searchCity("Lucknow");
