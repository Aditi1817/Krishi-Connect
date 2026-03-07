// ============================================
// TEAM MANAGEMENT FUNCTIONS
// ============================================

// ============================================
// CREATE TEAM
// ============================================
async function createTeam(teamData) {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error('User not logged in');
        
        // Add team metadata
        teamData.leaderId = user.uid;
        teamData.createdAt = firebase.firestore.FieldValue.serverTimestamp();
        teamData.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
        teamData.members = teamData.members || [];
        teamData.memberCount = teamData.members.length;
        
        // Calculate gender counts if provided
        if (teamData.members && Array.isArray(teamData.members)) {
            teamData.maleCount = teamData.members.filter(m => m.gender === 'male').length;
            teamData.femaleCount = teamData.members.filter(m => m.gender === 'female').length;
            teamData.otherCount = teamData.members.filter(m => m.gender === 'other').length;
        }
        
        const docRef = await db.collection('teams').add(teamData);
        
        // Also update user document with team info
        await db.collection('users').doc(user.uid).update({
            teamId: docRef.id,
            labourType: 'team',
            teamName: teamData.teamName,
            membersCount: teamData.memberCount
        });
        
        console.log("✅ Team created with ID:", docRef.id);
        return { success: true, teamId: docRef.id };
    } catch (error) {
        console.error("Error creating team:", error);
        return { success: false, error };
    }
}

// ============================================
// GET TEAM DETAILS
// ============================================
async function getTeamDetails(teamId) {
    try {
        const doc = await db.collection('teams').doc(teamId).get();
        if (doc.exists) {
            return { success: true, team: { id: doc.id, ...doc.data() } };
        } else {
            return { success: false, error: 'Team not found' };
        }
    } catch (error) {
        console.error("Error getting team:", error);
        return { success: false, error };
    }
}

// ============================================
// GET USER'S TEAM
// ============================================
async function getMyTeam() {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error('User not logged in');
        
        // Get user's team ID from user document
        const userDoc = await db.collection('users').doc(user.uid).get();
        if (!userDoc.exists) throw new Error('User not found');
        
        const teamId = userDoc.data().teamId;
        if (!teamId) throw new Error('User is not part of a team');
        
        return getTeamDetails(teamId);
    } catch (error) {
        console.error("Error getting my team:", error);
        return { success: false, error };
    }
}

// ============================================
// ADD MEMBER TO TEAM
// ============================================
async function addTeamMember(teamId, memberData) {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error('User not logged in');
        
        const teamRef = db.collection('teams').doc(teamId);
        
        await teamRef.update({
            members: firebase.firestore.FieldValue.arrayUnion(memberData),
            memberCount: firebase.firestore.FieldValue.increment(1),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        // Update gender counts
        const teamDoc = await teamRef.get();
        const team = teamDoc.data();
        const maleCount = team.members?.filter(m => m.gender === 'male').length || 0;
        const femaleCount = team.members?.filter(m => m.gender === 'female').length || 0;
        const otherCount = team.members?.filter(m => m.gender === 'other').length || 0;
        
        await teamRef.update({
            maleCount,
            femaleCount,
            otherCount
        });
        
        console.log("✅ Member added to team");
        return { success: true };
    } catch (error) {
        console.error("Error adding team member:", error);
        return { success: false, error };
    }
}

// ============================================
// REMOVE MEMBER FROM TEAM
// ============================================
async function removeTeamMember(teamId, memberId) {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error('User not logged in');
        
        const teamRef = db.collection('teams').doc(teamId);
        
        await teamRef.update({
            members: members.filter(m => m.id !== memberId),
            memberCount: firebase.firestore.FieldValue.increment(-1),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        console.log("✅ Member removed from team");
        return { success: true };
    } catch (error) {
        console.error("Error removing team member:", error);
        return { success: false, error };
    }
}

// ============================================
// UPDATE TEAM DETAILS
// ============================================
async function updateTeam(teamId, updates) {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error('User not logged in');
        
        updates.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
        
        await db.collection('teams').doc(teamId).update(updates);
        
        console.log("✅ Team updated");
        return { success: true };
    } catch (error) {
        console.error("Error updating team:", error);
        return { success: false, error };
    }
}

// ============================================
// DELETE TEAM
// ============================================
async function deleteTeam(teamId) {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error('User not logged in');
        
        // Remove team reference from all members
        const teamDoc = await db.collection('teams').doc(teamId).get();
        const team = teamDoc.data();
        
        const batch = db.batch();
        
        // Update leader
        batch.update(db.collection('users').doc(team.leaderId), {
            teamId: firebase.firestore.FieldValue.delete(),
            labourType: 'individual'
        });
        
        // Update members if any
        if (team.members) {
            team.members.forEach(member => {
                batch.update(db.collection('users').doc(member.userId), {
                    teamId: firebase.firestore.FieldValue.delete(),
                    labourType: 'individual'
                });
            });
        }
        
        // Delete team
        batch.delete(db.collection('teams').doc(teamId));
        
        await batch.commit();
        
        console.log("✅ Team deleted");
        return { success: true };
    } catch (error) {
        console.error("Error deleting team:", error);
        return { success: false, error };
    }
}

// ============================================
// GET TEAM STATISTICS
// ============================================
async function getTeamStats(teamId) {
    try {
        const teamResult = await getTeamDetails(teamId);
        if (!teamResult.success) throw teamResult.error;
        
        const team = teamResult.team;
        
        // Get team's jobs
        const jobsSnapshot = await db.collection('applications')
            .where('teamId', '==', teamId)
            .where('status', '==', 'accepted')
            .get();
        
        let totalJobs = 0;
        let totalEarned = 0;
        
        for (const doc of jobsSnapshot.docs) {
            const app = doc.data();
            const jobResult = await getJobById(app.jobId);
            if (jobResult.success) {
                totalJobs++;
                const salaryNum = parseInt(jobResult.job.salary?.toString().replace(/[^0-9]/g, '')) || 0;
                totalEarned += salaryNum * (team.memberCount || 1);
            }
        }
        
        return {
            success: true,
            stats: {
                teamName: team.teamName,
                memberCount: team.memberCount || 0,
                maleCount: team.maleCount || 0,
                femaleCount: team.femaleCount || 0,
                otherCount: team.otherCount || 0,
                totalJobs,
                totalEarned,
                skills: team.skills || []
            }
        };
    } catch (error) {
        console.error("Error getting team stats:", error);
        return { success: false, error };
    }
}

// ============================================
// APPLY FOR JOB AS TEAM
// ============================================
async function applyTeamForJob(jobId, teamId) {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error('User not logged in');
        
        const teamResult = await getTeamDetails(teamId);
        if (!teamResult.success) throw teamResult.error;
        
        const team = teamResult.team;
        
        // Create application
        await db.collection('applications').add({
            jobId,
            teamId,
            labourId: user.uid,
            labourName: team.teamName,
            labourType: 'team',
            membersCount: team.memberCount || 1,
            maleCount: team.maleCount || 0,
            femaleCount: team.femaleCount || 0,
            otherCount: team.otherCount || 0,
            status: 'pending',
            appliedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        console.log("✅ Team application submitted");
        return { success: true };
    } catch (error) {
        console.error("Error applying as team:", error);
        return { success: false, error };
    }
}

// Export functions
window.createTeam = createTeam;
window.getTeamDetails = getTeamDetails;
window.getMyTeam = getMyTeam;
window.addTeamMember = addTeamMember;
window.removeTeamMember = removeTeamMember;
window.updateTeam = updateTeam;
window.deleteTeam = deleteTeam;
window.getTeamStats = getTeamStats;
window.applyTeamForJob = applyTeamForJob;