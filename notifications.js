// ============================================
// NOTIFICATIONS MANAGEMENT
// ============================================

// ============================================
// CREATE NOTIFICATION
// ============================================
async function createNotification(notificationData) {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error('User not logged in');
        
        // Add metadata
        notificationData.createdAt = firebase.firestore.FieldValue.serverTimestamp();
        notificationData.read = false;
        
        const docRef = await db.collection('notifications').add(notificationData);
        
        console.log("✅ Notification created:", docRef.id);
        return { success: true, id: docRef.id };
    } catch (error) {
        console.error("Error creating notification:", error);
        return { success: false, error };
    }
}

// ============================================
// GET USER NOTIFICATIONS
// ============================================
async function getUserNotifications(userId = null) {
    try {
        const uid = userId || auth.currentUser?.uid;
        if (!uid) throw new Error('User not logged in');
        
        const snapshot = await db.collection('notifications')
            .where('userId', '==', uid)
            .orderBy('createdAt', 'desc')
            .limit(50)
            .get();
        
        const notifications = [];
        snapshot.forEach(doc => {
            notifications.push({ id: doc.id, ...doc.data() });
        });
        
        return { success: true, notifications };
    } catch (error) {
        console.error("Error getting notifications:", error);
        return { success: false, error };
    }
}

// ============================================
// MARK NOTIFICATION AS READ
// ============================================
async function markAsRead(notificationId) {
    try {
        await db.collection('notifications').doc(notificationId).update({
            read: true,
            readAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        console.log("✅ Notification marked as read");
        return { success: true };
    } catch (error) {
        console.error("Error marking as read:", error);
        return { success: false, error };
    }
}

// ============================================
// MARK ALL AS READ
// ============================================
async function markAllAsRead() {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error('User not logged in');
        
        const snapshot = await db.collection('notifications')
            .where('userId', '==', user.uid)
            .where('read', '==', false)
            .get();
        
        const batch = db.batch();
        snapshot.docs.forEach(doc => {
            batch.update(doc.ref, {
                read: true,
                readAt: firebase.firestore.FieldValue.serverTimestamp()
            });
        });
        
        await batch.commit();
        
        console.log("✅ All notifications marked as read");
        return { success: true };
    } catch (error) {
        console.error("Error marking all as read:", error);
        return { success: false, error };
    }
}

// ============================================
// DELETE NOTIFICATION
// ============================================
async function deleteNotification(notificationId) {
    try {
        await db.collection('notifications').doc(notificationId).delete();
        console.log("✅ Notification deleted");
        return { success: true };
    } catch (error) {
        console.error("Error deleting notification:", error);
        return { success: false, error };
    }
}

// ============================================
// DELETE ALL NOTIFICATIONS
// ============================================
async function deleteAllNotifications() {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error('User not logged in');
        
        const snapshot = await db.collection('notifications')
            .where('userId', '==', user.uid)
            .get();
        
        const batch = db.batch();
        snapshot.docs.forEach(doc => {
            batch.delete(doc.ref);
        });
        
        await batch.commit();
        
        console.log("✅ All notifications deleted");
        return { success: true };
    } catch (error) {
        console.error("Error deleting all notifications:", error);
        return { success: false, error };
    }
}

// ============================================
// GET UNREAD COUNT
// ============================================
async function getUnreadCount() {
    try {
        const user = auth.currentUser;
        if (!user) return 0;
        
        const snapshot = await db.collection('notifications')
            .where('userId', '==', user.uid)
            .where('read', '==', false)
            .get();
        
        return snapshot.size;
    } catch (error) {
        console.error("Error getting unread count:", error);
        return 0;
    }
}

// ============================================
// SUBSCRIBE TO NEW NOTIFICATIONS (REAL-TIME)
// ============================================
function subscribeToNotifications(callback) {
    const user = auth.currentUser;
    if (!user) return null;
    
    return db.collection('notifications')
        .where('userId', '==', user.uid)
        .orderBy('createdAt', 'desc')
        .limit(50)
        .onSnapshot((snapshot) => {
            const notifications = [];
            snapshot.docChanges().forEach(change => {
                if (change.type === 'added') {
                    notifications.push({
                        id: change.doc.id,
                        ...change.doc.data()
                    });
                }
            });
            callback(notifications);
        });
}

// ============================================
// CREATE JOB NOTIFICATION
// ============================================
async function createJobNotification(jobData) {
    const user = auth.currentUser;
    if (!user) return;
    
    return createNotification({
        userId: user.uid,
        title: 'New Job Posted',
        message: `${jobData.jobTitle} - ${jobData.salary}/day`,
        type: 'job',
        icon: 'fa-solid fa-briefcase',
        data: { jobId: jobData.id }
    });
}

// ============================================
// CREATE APPLICATION NOTIFICATION
// ============================================
async function createApplicationNotification(jobData, status) {
    const user = auth.currentUser;
    if (!user) return;
    
    const title = status === 'accepted' ? 'Job Accepted!' : 'Application Status';
    const message = status === 'accepted' 
        ? `Your application for ${jobData.jobTitle} has been accepted!`
        : `Your application for ${jobData.jobTitle} has been ${status}`;
    
    return createNotification({
        userId: user.uid,
        title,
        message,
        type: 'application',
        icon: status === 'accepted' ? 'fa-regular fa-circle-check' : 'fa-regular fa-clock',
        data: { jobId: jobData.id, status }
    });
}

// Export functions
window.createNotification = createNotification;
window.getUserNotifications = getUserNotifications;
window.markAsRead = markAsRead;
window.markAllAsRead = markAllAsRead;
window.deleteNotification = deleteNotification;
window.deleteAllNotifications = deleteAllNotifications;
window.getUnreadCount = getUnreadCount;
window.subscribeToNotifications = subscribeToNotifications;