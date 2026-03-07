// ============================================
// FIREBASE CONFIGURATION - MAIN CONNECTION FILE
// ============================================

// Firebase configuration - aapka exact config
const firebaseConfig = {
    apiKey: "AIzaSyBu8BLhIM8yx7G91ds5PE61Xeesi4T9Fzg",
    authDomain: "krishi-connect-3f792.firebaseapp.com",
    projectId: "krishi-connect-3f792",
    storageBucket: "krishi-connect-3f792.firebasestorage.app",
    messagingSenderId: "670927040797",
    appId: "1:670927040797:web:c968fd61946695550871f4"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize services
const auth = firebase.auth();
const db = firebase.firestore();
const storage = firebase.storage();
let messaging = null;

// Initialize messaging only if supported
if (firebase.messaging.isSupported()) {
    messaging = firebase.messaging();
}

// Enable offline persistence (rural areas ke liye)
db.enablePersistence({
    synchronizeTabs: true
}).catch((err) => {
    if (err.code === 'failed-precondition') {
        console.log('⚠️ Multiple tabs open - persistence limited to one tab');
    } else if (err.code === 'unimplemented') {
        console.log('⚠️ Browser doesn\'t support persistence');
    }
});

console.log("✅ Firebase Connected Successfully!");