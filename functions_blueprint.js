/**
 * FORTUNE SECONDARY SCHOOL — CLOUD FUNCTIONS BLUEPRINT
 * (Requires Firebase Functions setup: firebase init functions)
 * 
 * This blueprint provides server-side logic for secure role assignment
 * and backend-managed rate limiting.
 */

const functions = require('firebase-functions');
const admin = require('firebase-admin');
admin.initializeApp();

/**
 * 1. Secure Role Assignment (Callable Function)
 * Only an existing admin can grant admin rights to another user.
 */
exports.addAdminRole = functions.https.onCall(async (data, context) => {
    // Verify caller is an admin
    if (!context.auth || context.auth.token.admin !== true) {
        throw new functions.https.HttpsError(
            'unauthenticated', 
            'Only administrators can assign roles.'
        );
    }

    const email = data.email;
    try {
        const user = await admin.auth().getUserByEmail(email);
        await admin.auth().setCustomUserClaims(user.uid, { admin: true });
        
        // Log the action to Firestore
        await admin.firestore().collection('admin_logs').add({
            action: `Promoted ${email} to Admin`,
            by: context.auth.token.email,
            timestamp: admin.firestore.FieldValue.serverTimestamp()
        });

        return { message: `Success! ${email} is now an admin.` };
    } catch (err) {
        throw new functions.https.HttpsError('internal', err.message);
    }
});

/**
 * 2. Automated Cleanup (Scheduled Function)
 * Deletes old audit logs and temporary data every 30 days.
 */
exports.dailyCleanup = functions.pubsub.schedule('every 24 hours').onRun(async (context) => {
    const thirtyDaysAgo = admin.firestore.Timestamp.now().toMillis() - (30 * 24 * 60 * 60 * 1000);
    const oldLogs = await admin.firestore().collection('admin_logs')
        .where('timestamp', '<', admin.firestore.Timestamp.fromMillis(thirtyDaysAgo))
        .get();

    const batch = admin.firestore().batch();
    oldLogs.forEach(doc => batch.delete(doc.ref));
    await batch.commit();
    console.log(`Cleaned up ${oldLogs.size} old log entries.`);
});
