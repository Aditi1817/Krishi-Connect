// ============================================
// FARMER-SPECIFIC FUNCTIONS
// ============================================

// ============================================
// POST A NEW JOB
// ============================================
async function postJob(jobData) {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error('User not logged in');
        
        // Add farmer details
        jobData.farmerId = user.uid;
        jobData.status = 'open';
        jobData.workersAccepted = 0;
        jobData.workersList = [];
        jobData.createdAt = firebase.firestore.FieldValue.serverTimestamp();
        jobData.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
        
        // Save to Firestore
        const docRef = await db.collection('jobs').add(jobData);
        
        console.log("✅ Job posted with ID:", docRef.id);
        
        // Create notification for nearby labours
        await notifyNearbyLabours(jobData);
        
        return { success: true, jobId: docRef.id };
        
    } catch (error) {
        console.error("Error posting job:", error);
        return { success: false, error };
    }
}

// ============================================
// GET FARMER'S POSTED JOBS
// ============================================
async function getMyPostedJobs() {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error('User not logged in');
        
        const snapshot = await db.collection('jobs')
            .where('farmerId', '==', user.uid)
            .orderBy('createdAt', 'desc')
            .get();
        
        const jobs = [];
        snapshot.forEach(doc => {
            jobs.push({ id: doc.id, ...doc.data() });
        });
        
        return { success: true, jobs };
        
    } catch (error) {
        console.error("Error getting jobs:", error);
        return { success: false, error };
    }
}

// ============================================
// GET JOB APPLICATIONS
// ============================================
async function getJobApplications(jobId) {
    try {
        const snapshot = await db.collection('applications')
            .where('jobId', '==', jobId)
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
// ACCEPT WORKER APPLICATION
// ============================================
async function acceptWorker(jobId, labourId) {
    try {
        await db.runTransaction(async (transaction) => {
            const jobRef = db.collection('jobs').doc(jobId);
            const jobDoc = await transaction.get(jobRef);
            
            if (!jobDoc.exists) throw new Error('Job not found');
            
            const job = jobDoc.data();
            const newAccepted = (job.workersAccepted || 0) + 1;
            
            if (newAccepted > job.workersNeeded) {
                throw new Error('Cannot accept more workers');
            }
            
            transaction.update(jobRef, {
                workersAccepted: newAccepted,
                workersList: firebase.firestore.FieldValue.arrayUnion(labourId)
            });
            
            // Update application status
            const appQuery = await db.collection('applications')
                .where('jobId', '==', jobId)
                .where('labourId', '==', labourId)
                .get();
            
            if (!appQuery.empty) {
                const appDoc = appQuery.docs[0];
                transaction.update(appDoc.ref, {
                    status: 'accepted',
                    acceptedAt: firebase.firestore.FieldValue.serverTimestamp()
                });
            }
        });
        
        console.log("✅ Worker accepted");
        return { success: true };
        
    } catch (error) {
        console.error("Error accepting worker:", error);
        return { success: false, error };
    }
}

// ============================================
// MARK JOB AS COMPLETED
// ============================================
async function completeJob(jobId) {
    try {
        const jobRef = db.collection('jobs').doc(jobId);
        
        await jobRef.update({
            status: 'completed',
            completedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        console.log("✅ Job marked as completed");
        return { success: true };
        
    } catch (error) {
        console.error("Error completing job:", error);
        return { success: false, error };
    }
}

// ============================================
//GET FARMER STATISTICS
// ============================================
async function getFarmerStats() {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error('User not logged in');
        
        const jobsSnapshot = await db.collection('jobs')
            .where('farmerId', '==', user.uid)
            .get();
        
        let totalJobs = 0;
        let activeJobs = 0;
        let completedJobs = 0;
        let totalWorkers = 0;
        
        jobsSnapshot.forEach(doc => {
            const job = doc.data();
            totalJobs++;
            
            if (job.status === 'open' || job.status === 'in-progress') {
                activeJobs++;
            } else if (job.status === 'completed') {
                completedJobs++;
            }
            
            totalWorkers += job.workersAccepted || 0;
        });
        
        return {
            success: true,
            stats: {
                totalJobs,
                activeJobs,
                completedJobs,
                totalWorkers
            }
        };
        
    } catch (error) {
        console.error("Error getting stats:", error);
        return { success: false, error };
    }
}

// Export functions
window.postJob = postJob;
window.getMyPostedJobs = getMyPostedJobs;
window.getJobApplications = getJobApplications;
window.acceptWorker = acceptWorker;
window.completeJob = completeJob;
window.getFarmerStats = getFarmerStats;