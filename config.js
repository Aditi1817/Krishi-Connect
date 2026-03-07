// ============================================
// APP CONFIGURATION - CONSTANTS AND SETTINGS
// ============================================

// App settings
const APP_CONFIG = {
    name: 'Krishi Connect',
    version: '1.0.0',
    defaultLanguage: 'hi',
    supportedLanguages: ['hi', 'mr', 'en', 'ta', 'te', 'bn', 'gu', 'kn', 'ml', 'pa'],
    offlineMode: true,
    cacheSize: 100 * 1024 * 1024, // 100MB
};

// Job settings
const JOB_CONFIG = {
    maxWorkersPerJob: 50,
    minSalary: 100,
    maxDistance: 50, // km
    defaultDistance: 5, // km
    statuses: ['open', 'in-progress', 'completed', 'cancelled'],
    jobTypes: ['tractor', 'harvest', 'irrigation', 'transport', 'general']
};

// Location settings
const LOCATION_CONFIG = {
    defaultLat: 23.2599,
    defaultLng: 77.4126,
    accuracyThreshold: 100, // meters
    maxCacheAge: 5 * 60 * 1000, // 5 minutes
    updateInterval: 10 * 60 * 1000, // 10 minutes
};

// Notification settings
const NOTIFICATION_CONFIG = {
    types: {
        JOB_POSTED: 'job_posted',
        JOB_ACCEPTED: 'job_accepted',
        JOB_COMPLETED: 'job_completed',
        PAYMENT_RECEIVED: 'payment_received',
        REMINDER: 'reminder'
    },
    icons: {
        job: 'fa-solid fa-briefcase',
        application: 'fa-regular fa-circle-check',
        payment: 'fa-solid fa-indian-rupee-sign',
        default: 'fa-regular fa-bell'
    }
};

// Speech recognition settings
const SPEECH_CONFIG = {
    languages: [
        { code: 'hi-IN', name: 'हिंदी' },
        { code: 'mr-IN', name: 'मराठी' },
        { code: 'bn-IN', name: 'বাংলা' },
        { code: 'te-IN', name: 'తెలుగు' },
        { code: 'ta-IN', name: 'தமிழ்' },
        { code: 'gu-IN', name: 'ગુજરાતી' },
        { code: 'kn-IN', name: 'ಕನ್ನಡ' },
        { code: 'ml-IN', name: 'മലയാളം' },
        { code: 'pa-IN', name: 'ਪੰਜਾਬੀ' },
        { code: 'en-IN', name: 'English' }
    ],
    defaultLanguage: 'hi-IN',
    continuous: false,
    interimResults: false
};

// Team settings
const TEAM_CONFIG = {
    maxTeamSize: 50,
    minTeamSize: 2,
    roles: ['leader', 'member']
};

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        APP_CONFIG,
        JOB_CONFIG,
        LOCATION_CONFIG,
        NOTIFICATION_CONFIG,
        SPEECH_CONFIG,
        TEAM_CONFIG
    };
}