// ============================================
// PASSBOOK (WORK HISTORY) FUNCTIONS
// ============================================

// ============================================
// ADD ENTRY TO PASSBOOK
// ============================================
async function addPassbookEntry(entryData) {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error('User not logged in');
        
        entryData.labourId = user.uid;
        entryData.createdAt = firebase.firestore.FieldValue.serverTimestamp();
        
        const docRef = await db.collection('passbook').add(entryData);
        
        console.log("✅ Passbook entry added:", docRef.id);
        return { success: true, id: docRef.id };
    } catch (error) {
        console.error("Error adding passbook entry:", error);
        return { success: false, error };
    }
}

// ============================================
// GET PASSBOOK ENTRIES
// ============================================
async function getPassbookEntries(userId = null) {
    try {
        const uid = userId || auth.currentUser?.uid;
        if (!uid) throw new Error('User not logged in');
        
        const snapshot = await db.collection('passbook')
            .where('labourId', '==', uid)
            .orderBy('createdAt', 'desc')
            .get();
        
        const entries = [];
        snapshot.forEach(doc => {
            entries.push({ id: doc.id, ...doc.data() });
        });
        
        return { success: true, entries };
    } catch (error) {
        console.error("Error getting passbook:", error);
        return { success: false, error };
    }
}

// ============================================
// UPDATE PASSBOOK ENTRY
// ============================================
async function updatePassbookEntry(entryId, data) {
    try {
        await db.collection('passbook').doc(entryId).update({
            ...data,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        console.log("✅ Passbook entry updated");
        return { success: true };
    } catch (error) {
        console.error("Error updating passbook:", error);
        return { success: false, error };
    }
}

// ============================================
// DELETE PASSBOOK ENTRY
// ============================================
async function deletePassbookEntry(entryId) {
    try {
        await db.collection('passbook').doc(entryId).delete();
        console.log("✅ Passbook entry deleted");
        return { success: true };
    } catch (error) {
        console.error("Error deleting passbook:", error);
        return { success: false, error };
    }
}

// ============================================
// GET PASSBOOK STATISTICS
// ============================================
async function getPassbookStats() {
    try {
        const result = await getPassbookEntries();
        
        if (!result.success) throw result.error;
        
        let totalJobs = result.entries.length;
        let totalEarned = 0;
        let activeJobs = 0;
        let completedJobs = 0;
        
        result.entries.forEach(entry => {
            // Calculate earnings
            const salaryNum = parseInt(entry.salary?.toString().replace(/[^0-9]/g, '')) || 0;
            const daysWorked = entry.daysWorked || 
                (entry.startDate && entry.endDate ? 
                    Math.ceil((new Date(entry.endDate) - new Date(entry.startDate)) / (1000*60*60*24)) + 1 : 1);
            const members = entry.membersCount || 1;
            
            totalEarned += salaryNum * daysWorked * members;
            
            // Count by status
            if (entry.status === 'accepted') {
                activeJobs++;
            } else if (entry.status === 'completed') {
                completedJobs++;
            }
        });
        
        return {
            success: true,
            stats: {
                totalJobs,
                totalEarned,
                activeJobs,
                completedJobs,
                entries: result.entries
            }
        };
    } catch (error) {
        console.error("Error getting stats:", error);
        return { success: false, error };
    }
}

// ============================================
// FILTER PASSBOOK BY STATUS
// ============================================
function filterPassbookByStatus(entries, status) {
    if (status === 'all') return entries;
    return entries.filter(entry => entry.status === status);
}

// ============================================
// GET PASSBOOK BY DATE RANGE
// ============================================
async function getPassbookByDateRange(startDate, endDate) {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error('User not logged in');
        
        const snapshot = await db.collection('passbook')
            .where('labourId', '==', user.uid)
            .where('createdAt', '>=', startDate)
            .where('createdAt', '<=', endDate)
            .orderBy('createdAt', 'desc')
            .get();
        
        const entries = [];
        snapshot.forEach(doc => {
            entries.push({ id: doc.id, ...doc.data() });
        });
        
        return { success: true, entries };
    } catch (error) {
        console.error("Error getting passbook by date:", error);
        return { success: false, error };
    }
}

// ============================================
// EXPORT PASSBOOK AS CSV
// ============================================
function exportPassbookAsCSV(entries) {
    const headers = ['Job Title', 'Farmer', 'Start Date', 'End Date', 'Salary', 'Status', 'Earned'];
    const rows = entries.map(entry => [
        entry.jobTitle || 'Farm Work',
        entry.farmerName || 'Farmer',
        entry.startDate || 'N/A',
        entry.endDate || 'N/A',
        entry.salary || 'N/A',
        entry.status || 'pending',
        calculateEarnings(entry)
    ]);
    
    const csvContent = [
        headers.join(','),
        ...rows.map(row => row.join(','))
    ].join('\n');
    
    return csvContent;
}

function calculateEarnings(entry) {
    const salaryNum = parseInt(entry.salary?.toString().replace(/[^0-9]/g, '')) || 0;
    const daysWorked = entry.daysWorked || 
        (entry.startDate && entry.endDate ? 
            Math.ceil((new Date(entry.endDate) - new Date(entry.startDate)) / (1000*60*60*24)) + 1 : 1);
    const members = entry.membersCount || 1;
    return salaryNum * daysWorked * members;
}

// Export functions
window.addPassbookEntry = addPassbookEntry;
window.getPassbookEntries = getPassbookEntries;
window.updatePassbookEntry = updatePassbookEntry;
window.deletePassbookEntry = deletePassbookEntry;
window.getPassbookStats = getPassbookStats;
window.filterPassbookByStatus = filterPassbookByStatus;
window.getPassbookByDateRange = getPassbookByDateRange;
window.exportPassbookAsCSV = exportPassbookAsCSV;