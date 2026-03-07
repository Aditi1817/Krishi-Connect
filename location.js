// ============================================
// LOCATION AND GPS FUNCTIONS
// ============================================

let currentLocation = null;
let watchId = null;
let locationCallbacks = [];

// ============================================
// GET CURRENT LOCATION (ONE TIME)
// ============================================
async function getCurrentLocation(options = {}) {
    const defaultOptions = {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
    };
    
    const opts = { ...defaultOptions, ...options };
    
    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
            reject(new Error('Geolocation not supported'));
            return;
        }
        
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const location = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude,
                    accuracy: position.coords.accuracy,
                    timestamp: position.timestamp
                };
                currentLocation = location;
                resolve({ success: true, location });
            },
            (error) => {
                console.error('Location error:', error);
                let message = 'Location error';
                if (error.code === 1) message = 'Permission denied';
                if (error.code === 2) message = 'Position unavailable';
                if (error.code === 3) message = 'Timeout';
                
                reject({ success: false, error: message });
            },
            opts
        );
    });
}

// ============================================
// WATCH LOCATION (CONTINUOUS)
// ============================================
function watchLocation(callback, options = {}) {
    const defaultOptions = {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
    };
    
    const opts = { ...defaultOptions, ...options };
    
    if (!navigator.geolocation) {
        callback({ success: false, error: 'Geolocation not supported' });
        return null;
    }
    
    watchId = navigator.geolocation.watchPosition(
        (position) => {
            const location = {
                lat: position.coords.latitude,
                lng: position.coords.longitude,
                accuracy: position.coords.accuracy,
                timestamp: position.timestamp
            };
            currentLocation = location;
            callback({ success: true, location });
            
            // Notify all registered callbacks
            locationCallbacks.forEach(cb => cb(location));
        },
        (error) => {
            console.error('Watch error:', error);
            callback({ success: false, error: error.message });
        },
        opts
    );
    
    return watchId;
}

// ============================================
// STOP WATCHING LOCATION
// ============================================
function stopWatching() {
    if (watchId && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId);
        watchId = null;
    }
}

// ============================================
// REGISTER LOCATION CALLBACK
// ============================================
function onLocationChange(callback) {
    locationCallbacks.push(callback);
    
    // Return function to remove callback
    return () => {
        locationCallbacks = locationCallbacks.filter(cb => cb !== callback);
    };
}

// ============================================
// GET CURRENT LOCATION (CACHED)
// ============================================
function getCachedLocation() {
    return currentLocation;
}

// ============================================
// CALCULATE DISTANCE BETWEEN TWO POINTS
// ============================================
function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
        Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

// ============================================
// FILTER JOBS BY DISTANCE
// ============================================
function filterJobsByDistance(jobs, lat, lng, maxDistance) {
    return jobs.filter(job => {
        if (!job.latitude || !job.longitude) return false;
        
        const distance = calculateDistance(
            lat, lng,
            job.latitude, job.longitude
        );
        
        job.distance = distance;
        return distance <= maxDistance;
    }).sort((a, b) => a.distance - b.distance);
}

// ============================================
// GET ADDRESS FROM COORDINATES (Reverse Geocoding)
// ============================================
async function getAddressFromCoordinates(lat, lng) {
    try {
        // Using OpenStreetMap Nominatim API (free, no key required)
        const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
        );
        const data = await response.json();
        
        return {
            success: true,
            address: data.display_name,
            village: data.address?.village || data.address?.town || data.address?.city || '',
            district: data.address?.district || '',
            state: data.address?.state || ''
        };
    } catch (error) {
        console.error('Reverse geocoding error:', error);
        return { success: false, error };
    }
}

// ============================================
// GET LOCATION FROM IP (FALLBACK)
// ============================================
async function getLocationFromIP() {
    try {
        const response = await fetch('https://ipapi.co/json/');
        const data = await response.json();
        
        return {
            success: true,
            location: {
                lat: data.latitude,
                lng: data.longitude,
                city: data.city,
                region: data.region,
                country: data.country_name
            }
        };
    } catch (error) {
        console.error('IP geolocation error:', error);
        return { success: false, error };
    }
}

// Export functions
window.getCurrentLocation = getCurrentLocation;
window.watchLocation = watchLocation;
window.stopWatching = stopWatching;
window.onLocationChange = onLocationChange;
window.getCachedLocation = getCachedLocation;
window.calculateDistance = calculateDistance;
window.filterJobsByDistance = filterJobsByDistance;
window.getAddressFromCoordinates = getAddressFromCoordinates;
window.getLocationFromIP = getLocationFromIP;