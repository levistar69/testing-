// =============================================
// Fortune Secondary School — Firebase Config
// =============================================
// Using Firebase Compat SDK (loaded via CDN in HTML)

const firebaseConfig = {
    // IMPORTANT: Replace the placeholders below with your actual Firebase project keys
    // You can find these in your Firebase Console -> Project Settings -> General -> Your Apps
    apiKey: "AIzaSyCBiRepj7yTDp7t89fKDaG-e13q_X51-FQ",
    authDomain: "fortuness-ecfeb.firebaseapp.com",
    projectId: "fortuness-ecfeb",
    storageBucket: "fortuness-ecfeb.firebasestorage.app",
    messagingSenderId: "465327737632",
    appId: "1:465327737632:web:cc68f8587790a5d9e5a545"
};

// NOTE: If you haven't set up Firebase yet, the website will use static fallback 
// data for announcements and testimonials so it remains visually functional.

// Initialize Firebase (only if not already initialized)
if (!firebase.apps || !firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

const db = firebase.firestore();
const storage = firebase.storage();

// ---- Firestore Security Helper ----
// Collections: announcements, messages, appointments, testimonials, gallery, analytics
