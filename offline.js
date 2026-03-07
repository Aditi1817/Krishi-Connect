// ============================================
// OFFLINE MANAGEMENT FUNCTIONS
// ============================================

// Queue for offline actions
let offlineQueue = [];
let syncInProgress = false;

// ============================================
// INITIALIZE OFFLINE SUPPORT
// ============================================
async function initOfflineSupport() {
    try {
        // Enable Firestore persistence (already done in firebase-config.js)
        console.log("📴 Offline support initialized");
        
        // Load queue from localStorage
        const savedQueue = localStorage.getItem('offlineQueue');
        if (savedQueue) {
            offlineQueue = JSON.parse(savedQueue);
            console.log(`📦 Loaded ${offlineQueue.length} offline actions`);
        }
        
        // Set up online/offline listeners
        setupNetworkListeners();
        
        // Try to sync if online
        if (navigator.onLine) {
            syncOfflineData();
        }
        
        return { success: true };
    } catch (error) {
        console.error("Error initializing offline support:", error);
        return { success: false, error };
    }
}

// ============================================
// SETUP NETWORK LISTENERS
// ============================================
function setupNetworkListeners() {
    window.addEventListener('online', () => {
        console.log('🌐 Internet connected - syncing...');
        showOfflineNotification(false);
        syncOfflineData();
    });
    
    window.addEventListener('offline', () => {
        console.log('📴 Internet disconnected');
        showOfflineNotification(true);
    });
}

// ============================================
// SHOW OFFLINE NOTIFICATION
// ============================================
function showOfflineNotification(isOffline) {
    const existingToast = document.getElementById('offline-toast');
    if (existingToast) existingToast.remove();
    
    const toast = document.createElement('div');
    toast.id = 'offline-toast';
    toast.style.cssText = `
        position: fixed;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: ${isOffline ? '#f44336' : '#4CAF50'};
        color: white;
        padding: 10px 20px;
        border-radius: 50px;
        font-size: 14px;
        z-index: 9999;
        box-shadow: 0 2px 10px rgba(0,0,0,0.2);
        display: flex;
        align-items: center;
        gap: 10px;
        animation: slideUp 0.3s ease;
    `;
    
    toast.innerHTML = isOffline 
        ? '<i class="fa-solid fa-wifi-slash"></i> Offline Mode - Data will sync when online'
        : '<i class="fa-solid fa-wifi"></i> Back Online - Syncing...';
    
    document.body.appendChild(toast);
    
    if (!isOffline) {
        setTimeout(() => {
            if (toast.parentNode) toast.remove();
        }, 3000);
    }
}

// ============================================
// ADD ACTION TO OFFLINE QUEUE
// ============================================
async function addToOfflineQueue(action) {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error('User not logged in');
        
        const queueItem = {
            id: Date.now() + Math.random().toString(36).substr(2, 9),
            userId: user.uid,
            action: action.type,
            collection: action.collection,
            data: action.data,
            docId: action.docId,
            timestamp: new Date().toISOString(),
            retries: 0
        };
        
        offlineQueue.push(queueItem);
        saveQueue();
        
        console.log(`📦 Added to offline queue: ${action.type}`, queueItem);
        
        // Show indicator
        showOfflineIndicator(offlineQueue.length);
        
        return { success: true, queueId: queueItem.id };
    } catch (error) {
        console.error("Error adding to queue:", error);
        return { success: false, error };
    }
}

// ============================================
// SAVE QUEUE TO LOCAL STORAGE
// ============================================
function saveQueue() {
    localStorage.setItem('offlineQueue', JSON.stringify(offlineQueue));
}

// ============================================
// SYNC OFFLINE DATA
// ============================================
async function syncOfflineData() {
    if (syncInProgress || offlineQueue.length === 0 || !navigator.onLine) {
        return;
    }
    
    syncInProgress = true;
    console.log(`🔄 Syncing ${offlineQueue.length} offline actions...`);
    
    const failedItems = [];
    
    for (const item of offlineQueue) {
        try {
            await processOfflineItem(item);
            console.log(`✅ Synced: ${item.action}`);
        } catch (error) {
            console.error(`❌ Failed to sync: ${item.action}`, error);
            item.retries++;
            
            if (item.retries < 3) {
                failedItems.push(item); // Retry later
            } else {
                console.log(`🚫 Dropping item after 3 retries:`, item);
                // Could notify user here
            }
        }
    }
    
    offlineQueue = failedItems;
    saveQueue();
    syncInProgress = false;
    
    showOfflineIndicator(offlineQueue.length);
    
    if (offlineQueue.length === 0) {
        console.log('✅ All offline data synced');
    } else {
        console.log(`⏳ ${offlineQueue.length} items remaining`);
    }
}

// ============================================
// PROCESS OFFLINE ITEM
// ============================================
async function processOfflineItem(item) {
    switch (item.action) {
        case 'create':
            if (item.collection === 'jobs') {
                await db.collection(item.collection).add(item.data);
            } else {
                await db.collection(item.collection).doc(item.docId).set(item.data);
            }
            break;
            
        case 'update':
            await db.collection(item.collection).doc(item.docId).update(item.data);
            break;
            
        case 'delete':
            await db.collection(item.collection).doc(item.docId).delete();
            break;
            
        default:
            throw new Error(`Unknown action: ${item.action}`);
    }
}

// ============================================
// SHOW OFFLINE INDICATOR
// ============================================
function showOfflineIndicator(count) {
    const indicator = document.getElementById('offline-indicator');
    
    if (count === 0) {
        if (indicator) indicator.remove();
        return;
    }
    
    if (!indicator) {
        const newIndicator = document.createElement('div');
        newIndicator.id = 'offline-indicator';
        newIndicator.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #ff9800;
            color: white;
            padding: 8px 16px;
            border-radius: 40px;
            font-size: 14px;
            z-index: 9999;
            box-shadow: 0 2px 10px rgba(0,0,0,0.2);
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 8px;
        `;
        newIndicator.innerHTML = `
            <i class="fa-solid fa-cloud-arrow-down"></i>
            <span>${count} offline changes</span>
        `;
        newIndicator.onclick = syncOfflineData;
        document.body.appendChild(newIndicator);
    } else {
        indicator.querySelector('span').textContent = `${count} offline changes`;
    }
}

// ============================================
// CHECK NETWORK STATUS
// ============================================
function isOnline() {
    return navigator.onLine;
}

// ============================================
// GET QUEUE STATUS
// ============================================
function getQueueStatus() {
    return {
        count: offlineQueue.length,
        items: offlineQueue
    };
}

// Initialize on load
initOfflineSupport();

// Export functions
window.addToOfflineQueue = addToOfflineQueue;
window.syncOfflineData = syncOfflineData;
window.isOnline = isOnline;
window.getQueueStatus = getQueueStatus;