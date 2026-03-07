// ============================================
// JOB MANAGEMENT FUNCTIONS
// ============================================

// ============================================
// GET ALL OPEN JOBS
// ============================================
async function getAllOpenJobs() {
    try {
        const snapshot = await db.collection('jobs')
            .where('status', '==', 'open')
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
// GET JOB BY ID
// ============================================
async function getJobById(jobId) {
    try {
        const doc = await db.collection('jobs').doc(jobId).get();
        if (doc.exists) {
            return { success: true, job: { id: doc.id, ...doc.data() } };
        } else {
            return { success: false, error: 'Job not found' };
        }
    } catch (error) {
        console.error("Error getting job:", error);
        return { success: false, error };
    }
}

// ============================================
// APPLY FOR JOB
// ============================================
async function applyForJob(jobId, labourData) {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error('User not logged in');
        
        // Check if already applied
        const existingQuery = await db.collection('applications')
            .where('jobId', '==', jobId)
            .where('labourId', '==', user.uid)
            .get();
        
        if (!existingQuery.empty) {
            throw new Error('Already applied');
        }
        
        // Create application
        await db.collection('applications').add({
            jobId,
            labourId: user.uid,
            labourName: labourData.name || user.email,
            labourType: labourData.labourType || 'individual',
            membersCount: labourData.membersCount || 1,
            status: 'pending',
            appliedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        console.log("✅ Application submitted");
        return { success: true };
        
    } catch (error) {
        console.error("Error applying:", error);
        return { success: false, error };
    }
}

// ============================================
// GET JOBS NEAR LOCATION
// ============================================
async function getJobsNearLocation(lat, lng, maxDistance = 5) {
    try {
        const snapshot = await db.collection('jobs')
            .where('status', '==', 'open')
            .get();
        
        const nearbyJobs = [];
        
        snapshot.forEach(doc => {
            const job = doc.data();
            if (job.latitude && job.longitude) {
                const distance = calculateDistance(
                    lat, lng,
                    job.latitude, job.longitude
                );
                
                if (distance <= maxDistance) {
                    nearbyJobs.push({
                        id: doc.id,
                        ...job,
                        distance
                    });
                }
            }
        });
        
        // Sort by distance
        nearbyJobs.sort((a, b) => a.distance - b.distance);
        
        return { success: true, jobs: nearbyJobs };
        
    } catch (error) {
        console.error("Error getting nearby jobs:", error);
        return { success: false, error };
    }
}

// ============================================
// UPDATE JOB STATUS
// ============================================
async function updateJobStatus(jobId, status) {
    try {
        await db.collection('jobs').doc(jobId).update({
            status,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        console.log("✅ Job status updated");
        return { success: true };
    } catch (error) {
        console.error("Error updating job:", error);
        return { success: false, error };
    }
}

// ============================================
// DELETE JOB
// ============================================
async function deleteJob(jobId) {
    try {
        await db.collection('jobs').doc(jobId).delete();
        console.log("✅ Job deleted");
        return { success: true };
    } catch (error) {
        console.error("Error deleting job:", error);
        return { success: false, error };
    }
}

// ============================================
// CALCULATE DISTANCE (Haversine Formula)
// ============================================
function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
        Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

// Export functions
window.getAllOpenJobs = getAllOpenJobs;
window.getJobById = getJobById;
window.applyForJob = applyForJob;
window.getJobsNearLocation = getJobsNearLocation;
window.updateJobStatus = updateJobStatus;
window.deleteJob = deleteJob;
window.calculateDistance = calculateDistance;