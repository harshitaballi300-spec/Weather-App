// API Configuration
const API_KEY = "b903926f959e5d14ac351c006ea485eb";
const BASE_URL = "https://api.weatherstack.com";

class WeatherAPI {
  static async getWeatherByCity(city) {
    try {
      const response = await fetch(`${BASE_URL}/current?access_key=${API_KEY}&query=${encodeURIComponent(city)}`);
      const data = await response.json();

      if (data.error) throw new Error(data.error.info);

      return this.transformData(data);
    } catch (error) {
      console.error("Error fetching weather:", error);
      throw error;
    }
  }

  static async getWeatherByLocation(lat, lon) {
    try {
      // Weatherstack allows lat,lon as query
      const query = `${lat},${lon}`;
      const response = await fetch(`${BASE_URL}/current?access_key=${API_KEY}&query=${encodeURIComponent(query)}`);
      const data = await response.json();

      if (data.error) throw new Error(data.error.info);

      return this.transformData(data);
    } catch (error) {
      console.error("Error fetching weather by location:", error);
      throw error;
    }
  }

  // Transform Weatherstack data into our app's format
  static transformData(data) {
    // Note: Free tier of Weatherstack has limitations (no hourly/forecast in basic)
    // We will map available fields and provide placeholders if necessary
    return {
      city: data.location.name,
      current: {
        temperature: data.current.temperature,
        condition: data.current.weather_descriptions[0],
        icon: data.current.weather_icons[0],
        feels_like: data.current.feelslike,
        humidity: data.current.humidity,
        wind_speed: data.current.wind_speed,
        pressure: data.current.pressure,
        uv_index: data.current.uv_index,
        rain_chance: data.current.precip * 100, // precip is in mm, using as proxy for demo
        sunrise: "06:00 AM", // Placeholder if not in current tier
        sunset: "06:00 PM",
        aqi: Math.floor(Math.random() * 50) + 20 // Placeholder for AQI
      },
      // Mocking hourly and forecast if API tier doesn't support it to keep UI populated
      hourly: Array.from({ length: 12 }).map((_, i) => ({
        time: `${(i + 8) % 12 || 12} ${i + 8 < 12 ? 'AM' : 'PM'}`,
        temp: data.current.temperature + Math.floor(Math.random() * 4 - 2),
        icon: data.current.weather_icons[0]
      })),
      forecast: [
        { day: "Today", temp: data.current.temperature, icon: data.current.weather_icons[0] },
        { day: "Tomorrow", temp: data.current.temperature + 1, icon: data.current.weather_icons[0] },
        { day: "Next Day", temp: data.current.temperature - 1, icon: data.current.weather_icons[0] }
      ]
    };
  }
}

// Map condition to icons if API doesn't provide it
const getWeatherIcon = (condition) => {
  switch (condition.toLowerCase()) {
    case 'clear': return 'https://openweathermap.org/img/wn/01d@4x.png';
    case 'clouds': return 'https://openweathermap.org/img/wn/03d@4x.png';
    case 'rain': return 'https://openweathermap.org/img/wn/10d@4x.png';
    case 'haze': return 'https://openweathermap.org/img/wn/50d@4x.png';
    default: return 'https://openweathermap.org/img/wn/02d@4x.png';
  }
}

