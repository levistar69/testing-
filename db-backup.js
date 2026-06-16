/**
 * FORTUNE SECONDARY SCHOOL — FIRESTORE BACKUP UTILITY
 * Usage: node db-backup.js
 * 
 * This script exports all major collections into a timestamped JSON file.
 */

const admin = require('firebase-admin');
const fs = require('fs');
const serviceAccount = require('./service-account.json');

// --- CONFIG ---
const COLLECTIONS = [
    'sms_students', 'sms_fees', 'sms_marks', 'sms_attendance', 
    'sms_timetable', 'announcements', 'testimonials', 'gallery',
    'messages', 'appointments', 'admin_logs'
];

admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

async function runBackup() {
    console.log("🚀 Starting Full Database Backup...");
    const backupData = {};
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `fsn_backup_${timestamp}.json`;

    for (const colName of COLLECTIONS) {
        console.log(`📄 Exporting collection: ${colName}...`);
        const snapshot = await db.collection(colName).get();
        backupData[colName] = [];
        
        snapshot.forEach(doc => {
            backupData[colName].push({
                id: doc.id,
                data: doc.data()
            });
        });
        console.log(`   - Saved ${snapshot.size} documents.`);
    }

    fs.writeFileSync(filename, JSON.stringify(backupData, null, 2));
    console.log(`\n✅ Backup complete! File saved as: ${filename}`);
    process.exit(0);
}

runBackup().catch(err => {
    console.error("❌ Backup failed:", err.message);
    process.exit(1);
});
