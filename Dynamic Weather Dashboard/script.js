/**
 * Weather Dashboard Application
 * Uses ES5 JavaScript for compatibility and easy debugging
 * Integrates with OpenWeatherMap API and Browser Geolocation API
 */

// Global variables to store application state
var currentWeatherData = null;
var forecastData = null;

// OpenWeatherMap API configuration
// NOTE: You need to register at openweathermap.org and get a free API key
var API_KEY = '48c009ae856061c2aca33023fd0edc60'; // Replace with your actual API key
var BASE_URL = 'https://api.openweathermap.org/data/2.5';

/**
 * Initialize the weather application
 * This function is called when the page loads and when retry button is clicked
 */
function initializeWeatherApp() {
    // Check if API key is configured
    // Show loading state
    showLoading();
    
    // Check if geolocation is supported
    if (!navigator.geolocation) {
        showError('Geolocation is not supported by this browser. Please use a modern browser.');
        return;
    }
    
    // Get user's current position
    navigator.geolocation.getCurrentPosition(
        onLocationSuccess,
        onLocationError,
        {
            timeout: 10000,
            enableHighAccuracy: false,
            maximumAge: 300000 // 5 minutes cache
        }
    );
}

/**
 * Success callback for geolocation API
 * @param {Position} position - The position object containing coordinates
 */
function onLocationSuccess(position) {
    var latitude = position.coords.latitude;
    var longitude = position.coords.longitude;
    
    console.log('Location obtained:', latitude, longitude);
    
    // Fetch weather data for the obtained coordinates
    fetchWeatherData(latitude, longitude);
}

/**
 * Error callback for geolocation API
 * @param {PositionError} error - The error object
 */
function onLocationError(error) {
    var errorMessage;
    
    switch (error.code) {
        case error.PERMISSION_DENIED:
            errorMessage = 'Location access denied. Please enable location services and refresh the page.';
            break;
        case error.POSITION_UNAVAILABLE:
            errorMessage = 'Location information is unavailable. Please check your internet connection.';
            break;
        case error.TIMEOUT:
            errorMessage = 'Location request timed out. Please try again.';
            break;
        default:
            errorMessage = 'An unknown error occurred while retrieving your location.';
            break;
    }
    
    showError(errorMessage);
}

/**
 * Fetch weather data from OpenWeatherMap API
 * @param {number} lat - Latitude coordinate
 * @param {number} lon - Longitude coordinate
 */
function fetchWeatherData(lat, lon) {
    // Fetch current weather data
    var currentWeatherUrl = BASE_URL + '/weather?lat=' + lat + '&lon=' + lon + '&appid=' + API_KEY + '&units=metric';
    
    // Fetch 5-day forecast data
    var forecastUrl = BASE_URL + '/forecast?lat=' + lat + '&lon=' + lon + '&appid=' + API_KEY + '&units=metric';
    
    // Use XMLHttpRequest for ES5 compatibility (instead of fetch)
    var currentWeatherRequest = new XMLHttpRequest();
    var forecastRequest = new XMLHttpRequest();
    
    var requestsCompleted = 0;
    var totalRequests = 2;
    
    // Current weather request
    currentWeatherRequest.onreadystatechange = function() {
        if (this.readyState === 4) {
            if (this.status === 200) {
                try {
                    currentWeatherData = JSON.parse(this.responseText);
                    console.log('Current weather data received:', currentWeatherData);
                    requestsCompleted++;
                    checkAllRequestsComplete();
                } catch (e) {
                    showError('Error parsing current weather data. Please try again.');
                }
            } else {
                handleApiError(this.status, 'current weather');
            }
        }
    };
    
    // Forecast request
    forecastRequest.onreadystatechange = function() {
        if (this.readyState === 4) {
            if (this.status === 200) {
                try {
                    forecastData = JSON.parse(this.responseText);
                    console.log('Forecast data received:', forecastData);
                    requestsCompleted++;
                    checkAllRequestsComplete();
                } catch (e) {
                    showError('Error parsing forecast data. Please try again.');
                }
            } else {
                handleApiError(this.status, 'forecast');
            }
        }
    };
    
    // Function to check if all requests are complete
    function checkAllRequestsComplete() {
        if (requestsCompleted === totalRequests) {
            displayWeatherData();
        }
    }
    
    // Send the requests
    currentWeatherRequest.open('GET', currentWeatherUrl, true);
    currentWeatherRequest.send();
    
    forecastRequest.open('GET', forecastUrl, true);
    forecastRequest.send();
}

/**
 * Handle API errors
 * @param {number} status - HTTP status code
 * @param {string} dataType - Type of data being requested
 */
function handleApiError(status, dataType) {
    var errorMessage;
    
    switch (status) {
        case 401:
            errorMessage = 'Invalid API key. Please check your OpenWeatherMap API key configuration.';
            break;
        case 404:
            errorMessage = 'Location not found. Please try again.';
            break;
        case 429:
            errorMessage = 'Too many requests. Please wait a moment and try again.';
            break;
        default:
            errorMessage = 'Error fetching ' + dataType + ' data (Status: ' + status + '). Please try again.';
            break;
    }
    
    showError(errorMessage);
}

/**
 * Display weather data in the UI
 */
function displayWeatherData() {
    if (!currentWeatherData || !forecastData) {
        showError('Error: Missing weather data. Please try again.');
        return;
    }
    
    // Hide loading and show weather content
    hideLoading();
    showWeatherContent();
    
    // Display current weather
    displayCurrentWeather();
    
    // Display 5-day forecast
    displayForecast();
}

/**
 * Display current weather data
 */
function displayCurrentWeather() {
    var current = currentWeatherData;
    
    // Temperature data
    document.getElementById('current-temp').textContent = Math.round(current.main.temp) + '°C';
    document.getElementById('feels-like').textContent = 'Feels like ' + Math.round(current.main.feels_like) + '°C';
    document.getElementById('temp-range').textContent = 'H: ' + Math.round(current.main.temp_max) + '° L: ' + Math.round(current.main.temp_min) + '°';
    
    // Weather condition
    document.getElementById('weather-condition').textContent = current.weather[0].description;
    
    // Location
    document.getElementById('location').textContent = current.name + ', ' + current.sys.country;
    
    // Weather details
    document.getElementById('humidity').textContent = current.main.humidity + '%';
    document.getElementById('wind-speed').textContent = Math.round(current.wind.speed * 2.237) + ' mph'; // Convert m/s to mph
    document.getElementById('pressure').textContent = current.main.pressure + ' hPa';
}

/**
 * Display 5-day forecast
 */
function displayForecast() {
    var forecast = forecastData;
    var forecastContainer = document.getElementById('forecast-container');
    
    // Clear existing forecast items
    forecastContainer.innerHTML = '';
    
    // Group forecasts by date (we'll take one forecast per day)
    var dailyForecasts = {};
    
    for (var i = 0; i < forecast.list.length; i++) {
        var item = forecast.list[i];
        var date = new Date(item.dt * 1000);
        var dateKey = date.toDateString();
        
        // Take the forecast closest to noon for each day
        if (!dailyForecasts[dateKey] || Math.abs(date.getHours() - 12) < Math.abs(new Date(dailyForecasts[dateKey].dt * 1000).getHours() - 12)) {
            dailyForecasts[dateKey] = item;
        }
    }
    
    // Convert to array and take first 5 days
    var dailyForecastArray = [];
    for (var dateKey in dailyForecasts) {
        if (dailyForecasts.hasOwnProperty(dateKey)) {
            dailyForecastArray.push(dailyForecasts[dateKey]);
        }
    }
    
    // Sort by date and take first 5
    dailyForecastArray.sort(function(a, b) {
        return a.dt - b.dt;
    });
    
    dailyForecastArray = dailyForecastArray.slice(0, 5);
    
    // Create forecast items
    for (var j = 0; j < dailyForecastArray.length; j++) {
        var dayForecast = dailyForecastArray[j];
        var forecastItem = createForecastItem(dayForecast, j === 0);
        forecastContainer.appendChild(forecastItem);
    }
}

/**
 * Create a forecast item element
 * @param {Object} dayData - Forecast data for a single day
 * @param {boolean} isToday - Whether this forecast is for today
 * @returns {HTMLElement} - The created forecast item element
 */
function createForecastItem(dayData, isToday) {
    var date = new Date(dayData.dt * 1000);
    var dayName = isToday ? 'Today' : getDayName(date.getDay());
    
    // Create forecast item container
    var forecastItem = document.createElement('div');
    forecastItem.className = 'forecast-item';
    
    // Create and populate forecast content
    var forecastDay = document.createElement('div');
    forecastDay.className = 'forecast-day';
    forecastDay.textContent = dayName;
    
    var forecastIcon = document.createElement('div');
    forecastIcon.className = 'forecast-icon';
    forecastIcon.textContent = getWeatherEmoji(dayData.weather[0].icon);
    
    var forecastTemps = document.createElement('div');
    forecastTemps.className = 'forecast-temps';
    
    var forecastHigh = document.createElement('span');
    forecastHigh.className = 'forecast-high';
    forecastHigh.textContent = Math.round(dayData.main.temp_max) + '°';
    
    var forecastLow = document.createElement('span');
    forecastLow.className = 'forecast-low';
    forecastLow.textContent = Math.round(dayData.main.temp_min) + '°';
    
    var forecastDescription = document.createElement('div');
    forecastDescription.className = 'forecast-description';
    forecastDescription.textContent = dayData.weather[0].description;
    
    // Assemble the forecast item
    forecastTemps.appendChild(forecastHigh);
    forecastTemps.appendChild(forecastLow);
    
    forecastItem.appendChild(forecastDay);
    forecastItem.appendChild(forecastIcon);
    forecastItem.appendChild(forecastTemps);
    forecastItem.appendChild(forecastDescription);
    
    return forecastItem;
}

/**
 * Get day name from day number
 * @param {number} dayNumber - Day number (0-6, Sunday is 0)
 * @returns {string} - Day name
 */
function getDayName(dayNumber) {
    var days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return days[dayNumber];
}

/**
 * Get weather emoji based on weather icon code
 * @param {string} iconCode - OpenWeatherMap icon code
 * @returns {string} - Weather emoji
 */
function getWeatherEmoji(iconCode) {
    var iconMap = {
        '01d': '☀️', // clear sky day
        '01n': '🌙', // clear sky night
        '02d': '⛅', // few clouds day
        '02n': '☁️', // few clouds night
        '03d': '☁️', // scattered clouds
        '03n': '☁️',
        '04d': '☁️', // broken clouds
        '04n': '☁️',
        '09d': '🌦️', // shower rain
        '09n': '🌦️',
        '10d': '🌧️', // rain day
        '10n': '🌧️', // rain night
        '11d': '⛈️', // thunderstorm
        '11n': '⛈️',
        '13d': '❄️', // snow
        '13n': '❄️',
        '50d': '🌫️', // mist
        '50n': '🌫️'
    };
    
    return iconMap[iconCode] || '🌤️';
}

/**
 * UI State Management Functions
 */

function showLoading() {
    document.getElementById('loading').style.display = 'flex';
    document.getElementById('error').style.display = 'none';
    document.getElementById('weather-content').style.display = 'none';
}

function hideLoading() {
    document.getElementById('loading').style.display = 'none';
}

function showError(message) {
    document.getElementById('error-message').textContent = message;
    document.getElementById('loading').style.display = 'none';
    document.getElementById('error').style.display = 'block';
    document.getElementById('weather-content').style.display = 'none';
}

function showWeatherContent() {
    document.getElementById('loading').style.display = 'none';
    document.getElementById('error').style.display = 'none';
    document.getElementById('weather-content').style.display = 'block';
}

/**
 * Initialize the application when the page loads
 */
document.addEventListener('DOMContentLoaded', function() {
    initializeWeatherApp();
});