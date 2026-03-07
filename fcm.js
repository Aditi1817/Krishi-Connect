// ============================================
// FIREBASE CLOUD MESSAGING (PUSH NOTIFICATIONS)
// ============================================

// VAPID key - Firebase Console se generate karna hoga
const VAPID_KEY = 'BF_VE9TC6ghYuW_jOdwuMQ4isoEwpTbXXfoOH2lCj2dlwzCUKJn0ji63tQXVMZjOgXE1b0T-YigSEn2Wgu9xTRI'; // Apni actual key yahan paste karo

// ============================================
// REQUEST NOTIFICATION PERMISSION
// ============================================
async function requestNotificationPermission() {
    try {
        if (!messaging) {
            console.log("Messaging not supported");
            return { success: false, error: 'Messaging not supported' };
        }
        
        const permission = await Notification.requestPermission();
        
        if (permission === 'granted') {
            console.log('✅ Notification permission granted');
            const token = await getFCMToken();
            return { success: true, token };
        } else {
            console.log('❌ Notification permission denied');
            return { success: false, error: 'Permission denied' };
        }
    } catch (error) {
        console.error('Permission error:', error);
        return { success: false, error };
    }
}

// ============================================
// GET FCM TOKEN
// ============================================
async function getFCMToken() {
    try {
        if (!messaging) {
            throw new Error('Messaging not supported');
        }
        
        // Register service worker
        if ('serviceWorker' in navigator) {
            await navigator.serviceWorker.register('/firebase-messaging-sw.js');
            console.log('✅ Service worker registered');
        }
        
        // Get token
        const token = await messaging.getToken({ vapidKey: VAPID_KEY });
        
        if (token) {
            console.log('✅ FCM Token generated');
            
            // Save token to database
            await saveTokenToDatabase(token);
            
            return token;
        } else {
            throw new Error('No token generated');
        }
    } catch (error) {
        console.error('Token generation error:', error);
        return null;
    }
}

// ============================================
// SAVE TOKEN TO DATABASE
// ============================================
async function saveTokenToDatabase(token) {
    const user = auth.currentUser;
    if (!user) return;
    
    try {
        await db.collection('users').doc(user.uid).update({
            fcmToken: token,
            fcmTokens: firebase.firestore.FieldValue.arrayUnion(token),
            lastTokenUpdate: firebase.firestore.FieldValue.serverTimestamp()
        });
        console.log('✅ Token saved to database');
    } catch (error) {
        console.error('Error saving token:', error);
        
        // If document doesn't exist, create it
        if (error.code === 'not-found') {
            await db.collection('users').doc(user.uid).set({
                fcmToken: token,
                fcmTokens: [token],
                lastTokenUpdate: firebase.firestore.FieldValue.serverTimestamp()
            }, { merge: true });
        }
    }
}

// ============================================
// HANDLE FOREGROUND MESSAGES
// ============================================
function onForegroundMessage(callback) {
    if (!messaging) return;
    
    messaging.onMessage((payload) => {
        console.log('📨 Foreground message received:', payload);
        callback(payload);
    });
}

// ============================================
// HANDLE BACKGROUND MESSAGES
// ============================================
function onBackgroundMessage(callback) {
    if (!messaging) return;
    
    messaging.onBackgroundMessage((payload) => {
        console.log('📨 Background message received:', payload);
        callback(payload);
    });
}

// ============================================
// DELETE TOKEN
// ============================================
async function deleteToken(token) {
    try {
        if (!messaging) throw new Error('Messaging not supported');
        
        await messaging.deleteToken(token);
        console.log('✅ Token deleted');
        
        // Remove from database
        const user = auth.currentUser;
        if (user) {
            await db.collection('users').doc(user.uid).update({
                fcmToken: firebase.firestore.FieldValue.delete(),
                fcmTokens: firebase.firestore.FieldValue.arrayRemove(token)
            });
        }
        
        return { success: true };
    } catch (error) {
        console.error('Error deleting token:', error);
        return { success: false, error };
    }
}

// ============================================
// TOKEN REFRESH HANDLER
// ============================================
function onTokenRefresh(callback) {
    if (!messaging) return;
    
    messaging.onTokenRefresh(() => {
        console.log('🔄 Token refreshed');
        getFCMToken().then(callback);
    });
}

// Initialize on page load
if (messaging && 'Notification' in window) {
    // Check if already granted
    if (Notification.permission === 'granted') {
        getFCMToken();
    }
    
    // Set up listeners
    onForegroundMessage((payload) => {
        console.log('New notification:', payload);
    });
}

// Export functions
window.requestNotificationPermission = requestNotificationPermission;
window.getFCMToken = getFCMToken;