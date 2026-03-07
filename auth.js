// ============================================
// AUTHENTICATION FUNCTIONS
// ============================================

// ============================================
// SIGN UP FUNCTION - 100% WORKING
// ============================================
async function signUp(email, password, userData) {
    try {
        // 1. User create karo Firebase Auth mein
        const userCredential = await firebase.auth().createUserWithEmailAndPassword(email, password);
        const user = userCredential.user;
        
        console.log("✅ User created:", user.uid);
        
        // 2. Date abhi ki abhi bana lo (simple JavaScript date)
        const abhi = new Date();
        const dateString = abhi.toISOString(); // "2025-03-07T10:30:00.000Z"
        
        // 3. User data prepare karo - NO Firebase Timestamp!
        const userDocData = {
            uid: user.uid,
            email: email,
            name: userData.name || '',
            phone: userData.phone || '',
            role: userData.role || 'labour',
            createdAt: dateString,  // 👈 Simple string
            updatedAt: dateString    // 👈 Simple string
        };
        
        // Role-specific fields
        if (userData.role === 'farmer') {
            userDocData.village = userData.village || '';
        } else if (userData.labourType === 'team') {
            userDocData.labourType = 'team';
            userDocData.teamName = userData.teamName || '';
            userDocData.membersCount = userData.membersCount || 1;
            userDocData.members = userData.members || [];
        } else {
            userDocData.labourType = 'individual';
            userDocData.skills = userData.skills || [];
        }
        
        // 4. Firestore mein save karo
        await firebase.firestore().collection('users').doc(user.uid).set(userDocData);
        
        console.log("✅ User data saved to Firestore");
        
        // Success message
        alert('✅ Account created successfully!');
        
        // Redirect based on role
        if (userData.role === 'farmer') {
            window.location.href = 'pages/farmer-dashboard.html';
        } else if (userData.labourType === 'team') {
            window.location.href = 'pages/team-dashboard.html';
        } else {
            window.location.href = 'pages/labour-dashboard.html';
        }
        
        return { success: true, user };
        
    } catch (error) {
        console.error("❌ Signup error:", error);
        
        // Error message in Hindi
        let message = '❌ Error: ';
        if (error.code === 'auth/email-already-in-use') {
            message += 'यह ईमेल पहले से registered है!';
        } else if (error.code === 'auth/weak-password') {
            message += 'Password कम से कम 6 characters का होना चाहिए!';
        } else if (error.code === 'auth/invalid-email') {
            message += 'ईमेल सही नहीं है!';
        } else {
            message += error.message;
        }
        
        alert(message);
        return { success: false, error };
    }
}
// ============================================
// LOGIN FUNCTION
// ============================================
async function login(email, password) {
    try {
        const userCredential = await auth.signInWithEmailAndPassword(email, password);
        const user = userCredential.user;
        
        console.log("✅ Login successful:", user.email);
        return { success: true, user };
        
    } catch (error) {
        console.error("❌ Login error:", error);
        return { success: false, error };
    }
}

// ============================================
// LOGOUT FUNCTION
// ============================================
async function logout() {
    try {
        await auth.signOut();
        console.log("✅ Logout successful");
        return { success: true };
    } catch (error) {
        console.error("❌ Logout error:", error);
        return { success: false, error };
    }
}

// ============================================
// GET CURRENT USER
// ============================================
function getCurrentUser() {
    return auth.currentUser;
}

// ============================================
// CHECK AUTH STATE (with callback)
// ============================================
function onAuthStateChanged(callback) {
    return auth.onAuthStateChanged(callback);
}

// ============================================
// GET USER DATA FROM FIRESTORE
// ============================================
async function getUserData(uid) {
    try {
        const doc = await db.collection('users').doc(uid).get();
        if (doc.exists) {
            return { success: true, data: doc.data() };
        } else {
            return { success: false, error: 'User not found' };
        }
    } catch (error) {
        console.error("Error getting user data:", error);
        return { success: false, error };
    }
}

// ============================================
// UPDATE USER DATA
// ============================================
async function updateUserData(uid, data) {
    try {
        data.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
        await db.collection('users').doc(uid).update(data);
        console.log("✅ User data updated");
        return { success: true };
    } catch (error) {
        console.error("Error updating user:", error);
        return { success: false, error };
    }
}

// ============================================
// SEND PASSWORD RESET EMAIL
// ============================================
async function sendPasswordResetEmail(email) {
    try {
        await auth.sendPasswordResetEmail(email);
        console.log("✅ Password reset email sent");
        return { success: true };
    } catch (error) {
        console.error("Error sending password reset:", error);
        return { success: false, error };
    }
}

// ============================================
// CHECK IF USER HAS ROLE
// ============================================
async function userHasRole(uid, role) {
    const result = await getUserData(uid);
    if (result.success) {
        return result.data.role === role;
    }
    return false;
}

// Export functions for use in HTML
window.signUp = signUp;
window.login = login;
window.logout = logout;
window.getCurrentUser = getCurrentUser;
window.onAuthStateChanged = onAuthStateChanged;
window.getUserData = getUserData;
window.updateUserData = updateUserData;
window.sendPasswordResetEmail = sendPasswordResetEmail;
window.userHasRole = userHasRole;