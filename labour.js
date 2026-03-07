// ============================================
// LABOUR-SPECIFIC FUNCTIONS
// ============================================

// ============================================
// GET LABOUR'S APPLICATIONS
// ============================================
async function getMyApplications() {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error('User not logged in');
        
        const snapshot = await db.collection('applications')
            .where('labourId', '==', user.uid)
            .orderBy('appliedAt', 'desc')
            .get();
        
        const applications = [];
        snapshot.forEach(doc => {
            applications.push({ id: doc.id, ...doc.data() });
        });
        
        return { success: true, applications };
    } catch (error) {
        console.error("Error getting applications:", error);
        return { success: false, error };
    }
}

// ============================================
// GET ACCEPTED JOBS
// ============================================
async function getAcceptedJobs() {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error('User not logged in');
        
        const snapshot = await db.collection('applications')
            .where('labourId', '==', user.uid)
            .where('status', '==', 'accepted')
            .get();
        
        const jobs = [];
        
        // Get full job details
        for (const doc of snapshot.docs) {
            const app = doc.data();
            const jobResult = await getJobById(app.jobId);
            if (jobResult.success) {
                jobs.push({
                    ...jobResult.job,
                    applicationId: doc.id,
                    appliedAt: app.appliedAt
                });
            }
        }
        
        return { success: true, jobs };
    } catch (error) {
        console.error("Error getting accepted jobs:", error);
        return { success: false, error };
    }
}

// ============================================
// RATE FARMER AFTER JOB COMPLETION
// ============================================
async function rateFarmer(jobId, farmerId, rating, review) {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error('User not logged in');
        
        await db.collection('ratings').add({
            jobId,
            fromUserId: user.uid,
            toUserId: farmerId,
            rating,
            review,
            type: 'farmer',
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        console.log("✅ Rating submitted");
        return { success: true };
    } catch (error) {
        console.error("Error rating farmer:", error);
        return { success: false, error };
    }
}

// ============================================
// GET LABOUR STATISTICS
// ============================================
async function getLabourStats() {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error('User not logged in');
        
        const passbookResult = await getPassbookEntries(user.uid);
        
        if (!passbookResult.success) {
            throw passbookResult.error;
        }
        
        let totalJobs = 0;
        let totalEarned = 0;
        let activeJobs = 0;
        
        passbookResult.entries.forEach(entry => {
            totalJobs++;
            
            // Extract numeric salary
            const salaryNum = parseInt(entry.salary?.toString().replace(/[^0-9]/g, '')) || 0;
            const days = entry.daysWorked || 1;
            const members = entry.membersCount || 1;
            totalEarned += salaryNum * days * members;
            
            if (entry.status === 'accepted') {
                activeJobs++;
            }
        });
        
        return {
            success: true,
            stats: {
                totalJobs,
                totalEarned,
                activeJobs
            }
        };
    } catch (error) {
        console.error("Error getting stats:", error);
        return { success: false, error };
    }
}

// ============================================
// UPDATE LABOUR SKILLS
// ============================================
async function updateSkills(skills) {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error('User not logged in');
        
        await db.collection('users').doc(user.uid).update({
            skills,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        console.log("✅ Skills updated");
        return { success: true };
    } catch (error) {
        console.error("Error updating skills:", error);
        return { success: false, error };
    }
}

// Export functions
window.getMyApplications = getMyApplications;
window.getAcceptedJobs = getAcceptedJobs;
window.rateFarmer = rateFarmer;
window.getLabourStats = getLabourStats;
window.updateSkills = updateSkills;