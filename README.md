# Weather Dashboard

A small weather app built with plain JavaScript. Search for a city, see the current
weather and a seven day forecast, and save the cities you check often.

**Live demo:** https://daneehab.github.io/weather-dashboard/

## What it does

- Search any city by name and show its current temperature, condition, wind and humidity.
- Show a seven day forecast with the high and low for each day.
- Switch between Celsius and Fahrenheit without reloading.
- Save cities in the browser (`localStorage`) and open them again with one click.
- Show a loading message and a readable error when a search finds nothing or the network fails.

## Built with

- HTML, CSS and JavaScript (no framework, no build step)
- [Open-Meteo](https://open-meteo.com/) for the weather data, which is free and needs no API key

## How to run it

Open `index.html` in a browser. That is all, because there is nothing to install.

To work on it with a local server instead:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## How it works

1. `findCity(name)` calls the Open-Meteo geocoding endpoint to turn a city name into
   latitude and longitude. If nothing matches, it throws an error the page can show.
2. `fetchForecast(place)` asks the forecast endpoint for the current weather and the
   daily forecast for those coordinates.
3. Everything the screen needs lives in one `state` object: the selected place, the
   weather response, the temperature unit and the saved cities. `render()` draws the
   page from that object, so changing the unit or saving a city only means updating
   `state` and calling `render()` again.
4. Saved cities are written to `localStorage` as JSON, so they survive a refresh.

## What I would add next

- Show the weather for a saved city as soon as the page loads.
- Use the browser location API to start with the visitor's own city.
- Cache the last response so a reload still shows something when offline.
