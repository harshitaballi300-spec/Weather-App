document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const searchInput = document.getElementById('search-input');
    const locationBtn = document.getElementById('location-btn');
    const cityNameEl = document.getElementById('city-name');
    const currentDateEl = document.getElementById('current-date');
    const loadingOverlay = document.getElementById('loading-overlay');
    const weatherContent = document.getElementById('weather-content');
    const errorMessage = document.getElementById('error-message');
    const retryBtn = document.getElementById('retry-btn');

    // Default City
    const DEFAULT_CITY = 'Haveri';

    // Initialize App
    init();

    function init() {
        // Set current date
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        currentDateEl.textContent = new Date().toLocaleDateString(undefined, options);

        // Event Listeners
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && searchInput.value.trim() !== '') {
                fetchWeather(searchInput.value.trim());
                searchInput.value = ''; // clear input
                searchInput.blur(); // hide keyboard on mobile
            }
        });

        locationBtn.addEventListener('click', () => {
            getLocation();
        });

        retryBtn.addEventListener('click', () => {
            fetchWeather(DEFAULT_CITY);
        });

        // Try getting location first, fallback to default city
        getLocation(true);
    }

    // Toggle views
    function showLoading() {
        loadingOverlay.classList.remove('hidden');
        weatherContent.classList.add('hidden');
        errorMessage.classList.add('hidden');
    }

    function showWeather() {
        loadingOverlay.classList.add('hidden');
        weatherContent.classList.remove('hidden');
        errorMessage.classList.add('hidden');
    }

    function showError() {
        loadingOverlay.classList.add('hidden');
        weatherContent.classList.add('hidden');
        errorMessage.classList.remove('hidden');
    }

    // Fetch Weather Data
    async function fetchWeather(city) {
        showLoading();
        try {
            const data = await WeatherAPI.getWeatherByCity(city);
            updateUI(data);
            showWeather();
        } catch (error) {
            console.error(error);
            showError();
        }
    }

    async function fetchWeatherByCoords(lat, lon) {
        showLoading();
        try {
            const data = await WeatherAPI.getWeatherByLocation(lat, lon);
            updateUI(data);
            showWeather();
        } catch (error) {
            console.error(error);
            showError();
        }
    }

    // Geolocation
    function getLocation(isInit = false) {
        if (navigator.geolocation) {
            // Show loading state if explicitly clicking location button
            if (!isInit) showLoading();

            navigator.geolocation.getCurrentPosition(
                (position) => {
                    fetchWeatherByCoords(position.coords.latitude, position.coords.longitude);
                },
                (error) => {
                    console.warn("Geolocation denied or error. Fallback to default city.");
                    if (isInit) {
                        fetchWeather(DEFAULT_CITY);
                    } else {
                        // User clicked location but it failed/denied
                        alert("Unable to retrieve location. Please check your settings.");
                        showWeather(); // restore previous view
                    }
                },
                { timeout: 5000 } // Don't wait forever, fallback quickly
            );
        } else {
            console.warn("Geolocation is not supported by this browser.");
            if (isInit) fetchWeather(DEFAULT_CITY);
        }
    }

    // Update UI with Data
    function updateUI(data) {
        // Main Info
        cityNameEl.textContent = data.city;
        document.getElementById('temperature').textContent = Math.round(data.current.temperature);
        document.getElementById('weather-description').textContent = data.current.condition;

        // Icon (If API doesn't provide URL, fallback to helper)
        const iconEl = document.getElementById('weather-icon-main');
        iconEl.src = data.current.icon || getWeatherIcon(data.current.condition);
        iconEl.alt = data.current.condition;

        // Details Grid
        document.getElementById('feels-like').textContent = `${Math.round(data.current.feels_like)}°`;
        document.getElementById('humidity').textContent = `${data.current.humidity}%`;
        document.getElementById('wind-speed').textContent = `${data.current.wind_speed} km/h`;
        document.getElementById('pressure').textContent = `${data.current.pressure} hPa`;
        document.getElementById('uv-index').textContent = data.current.uv_index;
        document.getElementById('rain-chance').textContent = `${data.current.rain_chance}%`;

        // Sun Path
        document.getElementById('sunrise-time').textContent = data.current.sunrise;
        document.getElementById('sunset-time').textContent = data.current.sunset;

        updateAQI(data.current.aqi);
        updateHourlyForecast(data.hourly);
        updateDailyForecast(data.forecast);
    }

    // Air Quality UI Logic
    function updateAQI(aqi) {
        const aqiElement = document.getElementById('aqi-index');
        const aqiStatus = document.getElementById('aqi-status');
        const aqiBadgeTop = document.getElementById('aqi-badge-top');

        aqiElement.textContent = aqi;
        aqiBadgeTop.textContent = `AQI: ${aqi}`;

        let statusText = "";
        let colorClass = "";
        let bgColorClass = "";

        if (aqi <= 50) {
            statusText = "Good";
            colorClass = "text-green";
            bgColorClass = "rgba(102, 187, 106, 0.3)";
        } else if (aqi <= 100) {
            statusText = "Moderate";
            colorClass = "text-yellow";
            bgColorClass = "rgba(255, 238, 88, 0.3)";
        } else if (aqi <= 150) {
            statusText = "Unhealthy for Sensitive Groups";
            colorClass = "text-orange";
            bgColorClass = "rgba(255, 167, 38, 0.3)";
        } else {
            statusText = "Unhealthy";
            colorClass = "text-red"; // Assume red exists or fallback
            bgColorClass = "rgba(255, 77, 77, 0.3)";
        }

        aqiStatus.textContent = statusText;
        aqiStatus.className = `aqi-status ${colorClass}`;
        aqiBadgeTop.style.background = bgColorClass;

        // Dynamic border color
        aqiElement.style.borderColor = (aqi <= 50) ? '#66BB6A' :
            (aqi <= 100) ? '#FFEE58' :
                (aqi <= 150) ? '#FFA726' : '#FF4D4D';
    }

    // Hourly Forecast UI
    function updateHourlyForecast(hourlyData) {
        const container = document.getElementById('hourly-container');
        container.innerHTML = ''; // Clear previous

        hourlyData.forEach(item => {
            const el = document.createElement('div');
            el.className = 'hourly-item';

            // Generate HTML
            el.innerHTML = `
                <span class="hourly-time">${item.time}</span>
                <img class="hourly-icon" src="${item.icon}" alt="Icon" loading="lazy">
                <span class="hourly-temp">${Math.round(item.temp)}°</span>
            `;
            container.appendChild(el);
        });
    }

    // Daily Forecast Preview UI
    function updateDailyForecast(forecastData) {
        const container = document.getElementById('forecast-preview');
        container.innerHTML = ''; // Clear previous

        // Display first 3 items as preview
        const previewData = forecastData.slice(0, 3);

        previewData.forEach(item => {
            const el = document.createElement('div');
            // Inline styling to mock list item behavior quickly
            el.style.display = 'flex';
            el.style.justifyContent = 'space-between';
            el.style.alignItems = 'center';
            el.style.padding = '10px 0';
            el.style.borderBottom = '1px solid var(--glass-border)';

            el.innerHTML = `
                <span style="flex: 1; font-weight: 500;">${item.day}</span>
                <img src="${item.icon}" alt="Icon" style="width: 30px; height: 30px; margin: 0 15px;">
                <span style="font-weight: 600;">${Math.round(item.temp)}°</span>
            `;
            container.appendChild(el);
        });

        // 5-Day Button handler mock
        const btn5Day = document.getElementById('btn-5day');
        // Removing old listeners
        const newBtn = btn5Day.cloneNode(true);
        btn5Day.parentNode.replaceChild(newBtn, btn5Day);

        newBtn.addEventListener('click', () => {
            alert("Extended 5-Day forecast would open here!");
        });
    }
});
