// firebase-messaging-sw.js
// Ye file background mein notifications handle karega

importScripts('https://www.gstatic.com/firebasejs/9.6.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.6.1/firebase-messaging-compat.js');

// Apna Firebase config yaha bhi do - same jo pehle use kiya tha
const firebaseConfig = {
    apiKey: "AIzaSyBu8BLhIM8yx7G91ds5PE61Xeesi4T9Fzg",
    authDomain: "krishi-connect-3f792.firebaseapp.com",
    projectId: "krishi-connect-3f792",
    storageBucket: "krishi-connect-3f792.firebasestorage.app",
    messagingSenderId: "670927040797",
    appId: "1:670927040797:web:c968fd61946695550871f4"
};

// Firebase initialize karo
firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

// Background message handle karo (jab app band ho)
messaging.onBackgroundMessage((payload) => {
    console.log('[firebase-messaging-sw.js] Background message received:', payload);
    
    const notificationTitle = payload.notification?.title || 'Krishi Connect';
    const notificationOptions = {
        body: payload.notification?.body || 'New job available!',
        icon: '/icon.png',
        badge: '/badge.png',
        data: payload.data
    };
    
    self.registration.showNotification(notificationTitle, notificationOptions);
});

// Notification click handle karo
self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    
    // Click karne par app open karo
    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true })
            .then((clientList) => {
                if (clientList.length > 0) {
                    const client = clientList[0];
                    client.focus();
                } else {
                    clients.openWindow('/');
                }
            })
    );
});