const EMAIL_STORAGE_KEY = 'fs_admin_email';

// ---- Theme Management ----
function toggleDarkMode() {
    const isDark = document.body.classList.toggle('dark-mode');
    localStorage.setItem('admin-theme', isDark ? 'dark' : 'light');
    const toggleBtn = document.getElementById('themeToggle');
    if (toggleBtn) {
        toggleBtn.innerHTML = isDark ? '☀️' : '🌓';
    }
}

function initTheme() {
    const saved = localStorage.getItem('admin-theme');
    if (saved === 'dark') {
        document.body.classList.add('dark-mode');
        const toggleBtn = document.getElementById('themeToggle');
        if (toggleBtn) toggleBtn.innerHTML = '☀️';
    }
}

// 🔥 STRICTOR SECURITY PROTOCOL: Zero Persistence
firebase.auth().setPersistence(firebase.auth.Auth.Persistence.NONE)
    .catch(err => console.error("Persistence Error:", err));

function doLogout() {
    firebase.auth().signOut().then(() => {
        window.location.reload(); // Hard reset
    });
}

window.addEventListener('DOMContentLoaded', () => {
    initTheme();
    const dashboard = document.getElementById('dashboard');
    const loginPage = document.getElementById('loginPage');

    // 👇 1. Check if returning from an Email Link
    if (firebase.auth().isSignInWithEmailLink(window.location.href)) {
        loginPage.style.display = 'none';
        dashboard.style.display = 'flex';
        dashboard.innerHTML = `
            <div style="width:100%; height:100vh; display:flex; align-items:center; justify-content:center; background:var(--bg); flex-direction:column; padding:20px; text-align:center;">
                <div class="loader"></div>
                <h1 style="color:var(--gold); margin:20px 0; font-size:2rem;">Securing your session...</h1>
                <p>Verifying access link with protocol standards.</p>
            </div>
        `;

        const email = window.localStorage.getItem(EMAIL_STORAGE_KEY);
        if (!email) {
            showToast('⚠️ Security Session Expired. Please login with password again.', 'error');
            setTimeout(() => window.location.href = 'admin.html', 2000);
            return;
        }

        firebase.auth().signInWithEmailLink(email, window.location.href)
            .then(async (result) => {
                window.localStorage.removeItem(EMAIL_STORAGE_KEY);
                // Auth Observer will handle the rest (Admin check + Dashboard show)
            })
            .catch((error) => {
                showToast('❌ Link Error: ' + error.message, 'error');
                setTimeout(() => window.location.href = 'admin.html', 3000);
            });
        return;
    }

    // 👇 2. Normal Auth Observer
    firebase.auth().onAuthStateChanged(async (user) => {
        if (user) {
            currentUser = user;
            
            // SECURITY CHECK: Is this user on the Authorized Admin List?
            try {
                const adminRef = db.collection('admins').doc(user.email.toLowerCase());
                const adminSnap = await adminRef.get();
                
                if (adminSnap.exists) {
                    // SUCCESS: Authorized Access
                    
                    // Final Check: Email Verification Status
                    if (!user.emailVerified) {
                        loginPage.style.display = 'none';
                        dashboard.style.display = 'flex';
                        dashboard.innerHTML = `
                            <div style="width:100%; height:100vh; display:flex; align-items:center; justify-content:center; background:var(--bg); flex-direction:column; padding:20px; text-align:center;">
                                <div style="font-size:4.5rem; margin-bottom:20px;">🛡️</div>
                                <h1 style="color:var(--gold); margin-bottom:15px; font-size:2.4rem;">Final Step: Verify Email</h1>
                                <p style="font-size:1.1rem; opacity:0.8; max-width:600px; line-height:1.6;">
                                    Your account is verified for access, but Firebase still requires your email to be officially marked as verified.
                                </p>
                                <div style="display:flex; justify-content:center; gap:15px; margin-top:30px; flex-wrap:wrap;">
                                    <button onclick="resendVerificationEmail()" class="btn-primary-admin" id="resendBtn" style="padding:12px 25px;">📩 Send Final Verification</button>
                                    <button onclick="window.location.reload()" class="btn-primary-admin" style="padding:12px 25px; background:rgba(255,255,255,0.05); border-color:rgba(255,255,255,0.1);">🔄 I've Verified - Refresh</button>
                                </div>
                                <p id="resendStatus" style="margin-top:15px; font-size:0.9rem; color:#4ade80; font-weight:600; display:none;">✅ Final verification sent!</p>
                            </div>
                        `;
                        return; // Stop here until they verify
                    }

                    loginPage.style.display = 'none';
                    dashboard.style.display = 'flex';
                    
                    // If layout was wiped, reload once
                    if (!document.querySelector('.sidebar')) {
                         window.location.reload(); 
                         return;
                    }

                    const nameEl = document.getElementById('adminShowName');
                    const nameTopEl = document.getElementById('adminShowNameTop');
                    const userName = (user.displayName || user.email.split('@')[0]) + ' (Admin)';
                    if (nameEl) nameEl.textContent = userName;
                    if (nameTopEl) nameTopEl.textContent = userName;
                    
                    initDashboard();
                    logAdminAction('🔑', 'Protocol Level-2 Access Granted', 'success');
                } else {
                    // NOT Authorized - kick out
                    showToast('🚫 Unauthorized Account', 'error');
                    doLogout();
                }
            } catch (err) {
                showToast('❌ Security Error: ' + err.message, 'error');
                doLogout();
            }
        } else {
            currentUser = null;
            loginPage.style.display = 'flex';
            dashboard.style.display = 'none';
        }
    });
});

/**
 * PHASE 1: Password Login & Trigger Link
 */
function doLogin(e) {
    e.preventDefault();
    const email = document.getElementById('username').value.trim();
    const pass = document.getElementById('password').value;
    const err = document.getElementById('loginError');
    const btn = document.getElementById('loginBtn');

    err.classList.remove('show');
    btn.querySelector('.btn-text').style.display = 'none';
    btn.querySelector('.btn-spinner').style.display = 'inline';
    btn.disabled = true;

    // Login with Email/Password locally first
    firebase.auth().signInWithEmailAndPassword(email, pass)
        .then(async (userCredential) => {
            const user = userCredential.user;
            
            // Trigger Phase 2: Send Session Link
            const actionCodeSettings = {
                url: window.location.href.split('?')[0], 
                handleCodeInApp: true
            };

            await firebase.auth().sendSignInLinkToEmail(email, actionCodeSettings);
            window.localStorage.setItem(EMAIL_STORAGE_KEY, email);

            // Show 'Link Sent' UI
            document.getElementById('loginPage').style.display = 'none';
            document.getElementById('dashboard').style.display = 'flex';
            document.getElementById('dashboard').innerHTML = `
                <div style="width:100%; height:100vh; display:flex; align-items:center; justify-content:center; background:var(--bg); flex-direction:column; padding:20px; text-align:center;">
                    <div style="font-size:4.5rem; margin-bottom:20px;">📧</div>
                    <h1 style="color:var(--gold); margin-bottom:15px; font-size:2.4rem;">Check Your Email</h1>
                    <p style="font-size:1.1rem; opacity:0.8; max-width:550px; line-height:1.6;">
                        Your credentials are verified. To complete this protocol, please click the <b>Access Link</b> we just sent to your inbox.
                    </p>
                    <div style="display:flex; justify-content:center; gap:15px; margin-top:30px; flex-wrap:wrap;">
                        <button onclick="window.location.reload()" class="btn-primary-admin" style="padding:12px 25px; background:rgba(255,255,255,0.05); border-color:rgba(255,255,255,0.1);">🔄 Back to Login</button>
                    </div>
                </div>
            `;
            showToast('📩 Security link sent to email!');
        })
        .catch((error) => {
            err.textContent = "❌ " + error.message;
            err.classList.add('show');
            btn.querySelector('.btn-text').style.display = 'inline';
            btn.querySelector('.btn-spinner').style.display = 'none';
            btn.disabled = false;
        });
}

/**
 * Manually triggered verification link
 */
async function resendVerificationEmail() {
    if (!currentUser) return;
    const btn = document.getElementById('resendBtn');
    const status = document.getElementById('resendStatus');
    btn.disabled = true;
    btn.textContent = '⏳ Sending link...';
    try {
        await currentUser.sendEmailVerification();
        status.style.display = 'block';
        btn.textContent = '📩 Sent Successfully';
        setTimeout(() => { btn.disabled = false; btn.textContent = '📩 Resend Verification link'; }, 5000);
    } catch (err) {
        showToast('❌ Error: ' + err.message, 'error');
        btn.disabled = false;
        btn.textContent = '📩 Try again in 60s';
    }
}

// ---- Dashboard Init ----
function initDashboard() {
    listenAnnouncements();
    listenMessages();
    listenTestimonials();
    listenGallery();
    listenAnalytics();
    trackVisitors();
    if (typeof initSMS === 'function') initSMS();
}

// ---- Tab Switching ----
// ---- Mobile Sidebar Toggle ----
function toggleSidebar() {
    const sb = document.getElementById('sidebar');
    sb.classList.toggle('active');
    document.body.classList.toggle('sidebar-open');
}

// Close sidebar on navigation (mobile)
function closeSidebarIfMobile() {
    if (window.innerWidth <= 1024) {
        const sb = document.getElementById('sidebar');
        if (sb) sb.classList.remove('active');
        document.body.classList.remove('sidebar-open');
    }
}

// Update switchTab to close sidebar
function switchTab(name, el) {
    closeSidebarIfMobile();
    event.preventDefault();
    document.querySelectorAll('.sb-link').forEach(l => l.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    // Reset to generic placeholder if loading fails
    const nameEl = document.getElementById('adminShowName');
    if (nameEl) nameEl.textContent = 'Administrator';
    if (el) el.classList.add('active');
    const panel = document.getElementById('tab-' + name);
    if (panel) panel.classList.add('active');
    const titles = {
        analytics: '📊 Analytics Overview',
        announcements: '📢 Announcements',
        messages: '💬 Messages & Bookings',
        testimonials: '⭐ Testimonials',
        gallery: '🖼️ Gallery Management',
        staff: '👥 Staff Management',
        sms_students: '👨‍🎓 Student Registry',
        sms_classes: '🏛️ Classes & Streams',
        sms_subjects: '📚 Subjects',
        sms_exams: '📝 Exams & Marks',
        sms_fees: '💰 Fee Management',
        sms_attendance: '📋 Attendance',
        sms_timetable: '🗓️ Timetable',
        sms_reports: '📊 Reports & Cards',
    };
    document.getElementById('topbarTitle').textContent = titles[name] || name;
}

// ---- Toast ----
function showToast(msg, type = 'success') {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className = 'toast show ' + type;
    setTimeout(() => t.className = 'toast', 3000);
}

// ---- Helper ----
function escHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function fmtDate(ts) {
    if (!ts) return '—';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString('en-UG', { year: 'numeric', month: 'short', day: 'numeric' });
}

// ---- Activity Log ----
const activityFeed = [];
function addActivity(icon, text, type) {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-UG', { hour: '2-digit', minute: '2-digit' });
    activityFeed.unshift({ icon, text, type, time: timeStr });
    if (activityFeed.length > 10) activityFeed.pop();
    renderActivity();
}
function renderActivity() {
    const el = document.getElementById('activityLog');
    if (!el) return;
    if (activityFeed.length === 0) {
        el.innerHTML = '<div class="activity-empty">No recent activity yet.</div>';
        return;
    }
    el.innerHTML = activityFeed.map(a => `
    <div class="activity-item">
      <div class="activity-dot dot-${a.type}"></div>
      <div>
        <div>${a.icon} ${escHtml(a.text)}</div>
        <div class="activity-time">${a.time}</div>
      </div>
    </div>
  `).join('');
}

/**
 * Enhanced Logger: Local + Cloud Audit Log
 */
function logAdminAction(icon, text, type = 'info') {
    // 1. Local Activity Feed Update
    addActivity(icon, text, type);

    // 2. Persistent Audit Log (Firestore) with Sanitization
    if (currentUser) {
        const sanitizedText = sanitizeLogData(text);
        db.collection('admin_logs').add({
            adminEmail: currentUser.email,
            action: sanitizedText,
            icon: icon,
            type: type,
            timestamp: firebase.firestore.FieldValue.serverTimestamp()
        }).catch(err => console.warn('Audit log failed:', err.message));
    }
}

/**
 * PII Sanitizer: Prevents sensitive data from leaking into logs
 */
function sanitizeLogData(text) {
    if (!text) return "";
    // Mask phone numbers, emails, and potential medical/sensitive notes (basic patterns)
    return text
        .replace(/\+?\d{10,13}/g, '[PHONE]') // Hide phones
        .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[0-Z|a-z]{2,}\b/g, '[EMAIL]') // Hide emails
        .replace(/\b(medical|sick|health|condition|treatment)\b/gi, '[SENSITIVE DATA]'); // Flag sensitive keywords
}

/**
 * Token Refresh: Forces Firebase to reload custom claims
 */
async function refreshAdminToken() {
    if (!currentUser) return;
    try {
        showToast('🔄 Refreshing security token...');
        await currentUser.getIdToken(true); // Force refresh
        window.location.reload(); // Reload to trigger onAuthStateChanged with new claims
    } catch (err) {
        showToast('❌ Refresh failed: ' + err.message, 'error');
    }
}

// ==================== ANALYTICS ====================
function listenAnalytics() {
    // Visitor count
    db.collection('analytics').doc('visitors')
        .onSnapshot(snap => {
            const v = snap.exists ? (snap.data().count || 0) : 0;
            animNum('visitorCount', v);
        });
    // Messages
    db.collection('messages').get().then(snap => {
        document.getElementById('msgCount').textContent = snap.size;
        document.getElementById('msgBadge').textContent = snap.size;
    });

    // SMS Stats (if collections exist)
    db.collection('sms_students').get().then(snap => {
        const el = document.getElementById('totalStudentsStat');
        if (el) el.textContent = snap.size;
    }).catch(() => { });

    db.collection('sms_fees').get().then(snap => {
        const el = document.getElementById('totalFeesStat');
        if (el) {
            let total = 0;
            snap.forEach(doc => total += (doc.data().amount || 0));
            el.textContent = 'UGX ' + total.toLocaleString();
        }
    }).catch(() => { });
    // Testimonial count
    db.collection('testimonials').onSnapshot(snap => animNum('testimonialCount', snap.size));
    // Gallery count
    db.collection('gallery').onSnapshot(snap => animNum('galleryCount', snap.size));

    // Recent Admissions
    db.collection('sms_students').orderBy('createdAt', 'desc').limit(5).get().then(snap => {
        const el = document.getElementById('recentAdmissionsList');
        if (!el) return;
        if (snap.empty) {
            el.innerHTML = '<div class="activity-empty">No recent admissions.</div>';
            return;
        }
        el.innerHTML = snap.docs.map(doc => {
            const s = doc.data();
            return `
            <div class="activity-item">
                <div class="activity-dot" style="background:var(--gold)"></div>
                <div class="activity-body">
                    <strong>${escHtml(s.fullName || 'New Student')}</strong> enrolled in <b>${escHtml(s.class || 'N/A')}</b>
                    <div class="activity-time">${fmtDate(s.createdAt)}</div>
                </div>
            </div>`;
        }).join('');
    }).catch(err => { console.error("Admissions fetch error:", err); });

    // Announcements count
    db.collection('announcements').onSnapshot(snap => animNum('annCount', snap.size));
    // Appointments count
    db.collection('appointments').onSnapshot(snap => animNum('apptCount', snap.size));
}

function trackVisitors() {
    const ref = db.collection('analytics').doc('visitors');
    ref.get().then(snap => {
        if (snap.exists) ref.update({ count: firebase.firestore.FieldValue.increment(1) });
        else ref.set({ count: 1 });
    }).catch(() => { });
}

function animNum(id, val) {
    const el = document.getElementById(id);
    if (!el) return;
    const target = parseInt(val) || 0;
    const current = parseInt(el.textContent) || 0;
    if (current === target) { el.textContent = target; return; }
    let start = current;
    const step = Math.ceil(Math.abs(target - start) / 20);
    const timer = setInterval(() => {
        start += target > start ? step : -step;
        if ((target > current && start >= target) || (target < current && start <= target)) {
            start = target;
            clearInterval(timer);
        }
        el.textContent = start;
    }, 40);
}

// ==================== ANNOUNCEMENTS ====================
let announcements = [];

function listenAnnouncements() {
    db.collection('announcements').orderBy('date', 'desc')
        .onSnapshot(snap => {
            announcements = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            renderAnnouncements();
        }, () => {
            // Firestore permission denie — try without orderBy
            db.collection('announcements').onSnapshot(snap => {
                announcements = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                renderAnnouncements();
            });
        });
}

function postAnnouncement(e) {
    e.preventDefault();
    const title = document.getElementById('annTitle').value.trim();
    const body = document.getElementById('annBody').value.trim();
    const type = document.getElementById('annType').value;
    const expiry = document.getElementById('annExpiry').value;
    const urgent = type === 'URGENT';

    if (!title || !body) return;

    db.collection('announcements').add({
        title, body, type, expiry, urgent,
        date: firebase.firestore.FieldValue.serverTimestamp()
    }).then(() => {
        e.target.reset();
        showToast('✅ Announcement posted!');
        addActivity('📢', title, 'ann');
    }).catch(err => showToast('❌ Error: ' + err.message, 'error'));
}

function renderAnnouncements() {
    const list = document.getElementById('adminAnnList');
    if (!list) return;
    if (announcements.length === 0) {
        list.innerHTML = '<div class="empty-state"><div class="icon">📭</div><p>No announcements yet. Post your first one above!</p></div>';
        return;
    }
    const now = Date.now();
    list.innerHTML = announcements.map(a => {
        const expired = a.expiry && new Date(a.expiry).getTime() < now;
        return `
      <div class="admin-ann-card ${a.urgent ? 'urgent' : ''}">
        <div class="ann-main">
          <h3>${escHtml(a.title)}</h3>
          <p>${escHtml(a.body)}</p>
          <div class="ann-meta">
            <span class="meta-tag">${a.urgent ? '🔴 URGENT' : '📢 ' + (a.type || 'INFO')}</span>
            <span class="meta-tag">📅 ${fmtDate(a.date)}</span>
            ${a.expiry ? `<span class="meta-tag" style="${expired ? 'color:#ef4444' : ''}">⏳ ${a.expiry}${expired ? ' (Expired)' : ''}</span>` : ''}
          </div>
        </div>
        <div class="ann-actions">
          <button class="btn-edit" onclick="openEdit('${a.id}')">✏️ Edit</button>
          <button class="btn-delete" onclick="deleteAnn('${a.id}')">🗑️ Delete</button>
        </div>
      </div>
    `;
    }).join('');
}

function deleteAnn(id) {
    if (!confirm('Delete this announcement?')) return;
    db.collection('announcements').doc(id).delete()
        .then(() => showToast('🗑️ Deleted'))
        .catch(err => showToast('❌ ' + err.message, 'error'));
}

let currentEditId = null;
function openEdit(id) {
    const a = announcements.find(x => x.id === id);
    if (!a) return;
    currentEditId = id;
    document.getElementById('editTitle').value = a.title || '';
    document.getElementById('editBody').value = a.body || '';
    document.getElementById('editType').value = a.type || 'INFO';
    document.getElementById('editExpiry').value = a.expiry || '';
    document.getElementById('editModal').classList.add('open');
}
function closeModal() {
    document.getElementById('editModal').classList.remove('open');
    currentEditId = null;
}
function saveEdit() {
    if (!currentEditId) return;
    const title = document.getElementById('editTitle').value.trim();
    const body = document.getElementById('editBody').value.trim();
    const type = document.getElementById('editType').value;
    const expiry = document.getElementById('editExpiry').value;
    const urgent = type === 'URGENT';
    db.collection('announcements').doc(currentEditId).update({ title, body, type, expiry, urgent })
        .then(() => { closeModal(); showToast('✅ Announcement updated!'); })
        .catch(err => showToast('❌ ' + err.message, 'error'));
}
document.getElementById('editModal').addEventListener('click', function (e) { if (e.target === this) closeModal(); });

// ==================== MESSAGES ====================
let allMessages = [];
let allAppointments = [];

function listenMessages() {
    db.collection('messages').orderBy('timestamp', 'desc')
        .onSnapshot(snap => {
            allMessages = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            renderMessages();
            addActivity('💬', `${snap.size} message(s) received`, 'msg');
        }, () => {
            db.collection('messages').onSnapshot(snap => {
                allMessages = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                renderMessages();
            });
        });
    db.collection('appointments').orderBy('timestamp', 'desc')
        .onSnapshot(snap => {
            allAppointments = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            renderAppointments();
        }, () => {
            db.collection('appointments').onSnapshot(snap => {
                allAppointments = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                renderAppointments();
            });
        });
}

function showMsgTab(tab, el) {
    document.querySelectorAll('.msg-tab').forEach(t => t.classList.remove('active'));
    el.classList.add('active');
    document.getElementById('feedbackList').style.display = tab === 'feedback' ? 'block' : 'none';
    document.getElementById('appointmentsList').style.display = tab === 'appointments' ? 'block' : 'none';
}

function renderMessages() {
    const el = document.getElementById('feedbackList');
    if (!el) return;
    if (allMessages.length === 0) {
        el.innerHTML = '<div class="empty-state"><div class="icon">📭</div><p>No messages yet.</p></div>';
        return;
    }
    el.innerHTML = `<table class="msg-table">
    <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Student</th><th>Message</th><th>Date</th><th></th></tr></thead>
    <tbody>
      ${allMessages.map(m => `
        <tr>
          <td>${escHtml(m.name || '—')}</td>
          <td>${escHtml(m.email || '—')}</td>
          <td>${escHtml(m.phone || '—')}</td>
          <td>${escHtml(m.student || '—')}</td>
          <td class="msg-text" title="${escHtml(m.message || '')}">${escHtml(m.message || '—')}</td>
          <td>${fmtDate(m.timestamp)}</td>
          <td><button class="btn-delete" onclick="deleteMsg('${m.id}','messages')">🗑️</button></td>
        </tr>
      `).join('')}
    </tbody>
  </table>`;
}

function renderAppointments() {
    const el = document.getElementById('appointmentsList');
    if (!el) return;
    if (allAppointments.length === 0) {
        el.innerHTML = '<div class="empty-state"><div class="icon">📭</div><p>No appointments yet.</p></div>';
        return;
    }
    el.innerHTML = `<table class="msg-table">
    <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Date</th><th>Reason</th><th>Notes</th><th></th></tr></thead>
    <tbody>
      ${allAppointments.map(a => `
        <tr>
          <td>${escHtml(a.name || '—')}</td>
          <td>${escHtml(a.email || '—')}</td>
          <td>${escHtml(a.phone || '—')}</td>
          <td>${escHtml(a.preferredDate || '—')}</td>
          <td>${escHtml(a.reason || '—')}</td>
          <td class="msg-text" title="${escHtml(a.notes || '')}"}>${escHtml(a.notes || '—')}</td>
          <td><button class="btn-delete" onclick="deleteMsg('${a.id}','appointments')">🗑️</button></td>
        </tr>
      `).join('')}
    </tbody>
  </table>`;
}

function deleteMsg(id, col) {
    if (!confirm('Delete this entry?')) return;
    db.collection(col).doc(id).delete()
        .then(() => showToast('🗑️ Deleted'))
        .catch(err => showToast('❌ ' + err.message, 'error'));
}

// ==================== TESTIMONIALS ====================
let testimonials = [];

function listenTestimonials() {
    db.collection('testimonials').orderBy('createdAt', 'desc')
        .onSnapshot(snap => {
            testimonials = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            renderTestimonials();
            if (testimonials.length === 0) seedDefaultTestimonials();
        }, () => {
            db.collection('testimonials').onSnapshot(snap => {
                testimonials = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                renderTestimonials();
            });
        });
}

function saveTestimonial(e) {
    e.preventDefault();
    const editId = document.getElementById('testEditId').value;
    const data = {
        name: document.getElementById('testName').value.trim(),
        role: document.getElementById('testRole').value,
        classYear: document.getElementById('testClass').value.trim(),
        quote: document.getElementById('testQuote').value.trim(),
        rating: parseInt(document.getElementById('testRating').value),
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    if (!data.name || !data.quote) return;

    const promise = editId
        ? db.collection('testimonials').doc(editId).update(data)
        : db.collection('testimonials').add(data);

    promise.then(() => {
        e.target.reset();
        cancelTestEdit();
        showToast(editId ? '✅ Testimonial updated!' : '✅ Testimonial added!');
        addActivity('⭐', data.name, 'test');
    }).catch(err => showToast('❌ ' + err.message, 'error'));
}

function cancelTestEdit() {
    document.getElementById('testEditId').value = '';
    document.getElementById('testFormTitle').textContent = '➕ Add Testimonial';
    document.getElementById('cancelTestEdit').style.display = 'none';
    document.getElementById('testimonialForm').reset();
}

function editTestimonial(id) {
    const t = testimonials.find(x => x.id === id);
    if (!t) return;
    document.getElementById('testEditId').value = id;
    document.getElementById('testName').value = t.name || '';
    document.getElementById('testRole').value = t.role || 'Student';
    document.getElementById('testClass').value = t.classYear || '';
    document.getElementById('testQuote').value = t.quote || '';
    document.getElementById('testRating').value = t.rating || 5;
    document.getElementById('testFormTitle').textContent = '✏️ Edit Testimonial';
    document.getElementById('cancelTestEdit').style.display = 'inline-flex';
    document.getElementById('testimonialForm').scrollIntoView({ behavior: 'smooth' });
}

function deleteTestimonial(id) {
    if (!confirm('Delete this testimonial?')) return;
    db.collection('testimonials').doc(id).delete()
        .then(() => showToast('🗑️ Deleted'))
        .catch(err => showToast('❌ ' + err.message, 'error'));
}

function renderTestimonials() {
    const el = document.getElementById('testimonialList');
    if (!el) return;
    if (testimonials.length === 0) {
        el.innerHTML = '<div class="empty-state"><div class="icon">⭐</div><p>No testimonials yet. Add the first one above!</p></div>';
        return;
    }
    el.innerHTML = testimonials.map(t => {
        const stars = '⭐'.repeat(t.rating || 5);
        const initial = (t.name || '?')[0].toUpperCase();
        return `
      <div class="test-admin-card">
        <div class="test-avatar">${initial}</div>
        <div class="test-main">
          <h4>${escHtml(t.name)}</h4>
          <div class="test-role">${escHtml(t.role)}${t.classYear ? ' · ' + escHtml(t.classYear) : ''}</div>
          <p>"${escHtml(t.quote)}"</p>
          <div class="test-stars">${stars}</div>
        </div>
        <div class="test-actions">
          <button class="btn-edit" onclick="editTestimonial('${t.id}')">✏️ Edit</button>
          <button class="btn-delete" onclick="deleteTestimonial('${t.id}')">🗑️</button>
        </div>
      </div>
    `;
    }).join('');
}

function seedDefaultTestimonials() {
    const defaults = [
        { name: 'Lwande Daysray', role: 'Student', classYear: 'S.4', quote: 'Fortune Secondary School gave me the confidence to dream big. The teachers are dedicated and always ready to help.', rating: 5 },
        { name: 'Sikukulevi', role: 'Student', classYear: 'S.5', quote: 'The learning environment is incredible. I love how the school balances academics and character development.', rating: 5 },
        { name: 'Hitota Shakur', role: 'Student', classYear: 'S.3', quote: 'I have grown so much since joining Fortune SS. The sports and debate clubs shaped who I am today.', rating: 5 },
        { name: 'Jaziru Jovan', role: 'Student', classYear: 'S.6', quote: 'The A-Level program here is exceptional. My teachers push me to achieve beyond what I thought possible.', rating: 5 },
        { name: 'Mrs. Nalwoga Sarah', role: 'Parent', classYear: 'Parent of S.4 student', quote: 'My child has transformed completely since joining Fortune Secondary School. The discipline and academic standards are outstanding.', rating: 5 },
        { name: 'Mr. Okello Robert', role: 'Parent', classYear: 'Parent of S.2 student', quote: 'The school communicates well with parents and genuinely cares about each student\'s wellbeing. Highly recommended!', rating: 5 },
        { name: 'Madam Apio Grace', role: 'Parent', classYear: 'Parent of S.6 student', quote: 'Fortune SS prepared my daughter for university better than any other school could have. The A-Level program is world-class.', rating: 5 },
    ];
    const batch = db.batch();
    defaults.forEach(t => {
        const ref = db.collection('testimonials').doc();
        batch.set(ref, { ...t, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
    });
    batch.commit().catch(() => { });
}

// ==================== GALLERY ====================
let galleryItems = [];

function listenGallery() {
    db.collection('gallery').orderBy('uploadedAt', 'desc')
        .onSnapshot(snap => {
            galleryItems = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            renderGalleryAdmin();
        }, () => {
            db.collection('gallery').onSnapshot(snap => {
                galleryItems = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                renderGalleryAdmin();
            });
        });
}

function handleFileSelect(input) {
    const file = input.files[0];
    if (file) document.getElementById('fileNameDisplay').textContent = '📎 ' + file.name;
}

function uploadGalleryImage(e) {
    e.preventDefault();
    const caption = document.getElementById('galCaption').value.trim();
    const category = document.getElementById('galCategory').value;
    const fileInput = document.getElementById('galFile');
    const file = fileInput.files[0];

    if (!file || !caption) return;
    const btn = document.getElementById('uploadBtn');
    btn.disabled = true;
    btn.textContent = '⏳ Uploading…';

    const storageRef = storage.ref('fortune-school/gallery/' + Date.now() + '_' + file.name.replace(/\s/g, '_'));
    const task = storageRef.put(file);

    document.getElementById('uploadProgress').style.display = 'flex';

    task.on('state_changed',
        snap => {
            const pct = Math.round(snap.bytesTransferred / snap.totalBytes * 100);
            document.getElementById('progressFill').style.width = pct + '%';
            document.getElementById('progressText').textContent = pct + '%';
        },
        err => {
            showToast('❌ Upload failed: ' + err.message, 'error');
            btn.disabled = false;
            btn.textContent = '📤 Upload Image';
            document.getElementById('uploadProgress').style.display = 'none';
        },
        () => {
            task.snapshot.ref.getDownloadURL().then(url => {
                return db.collection('gallery').add({
                    url, caption, category,
                    storagePath: storageRef.fullPath,
                    uploadedAt: firebase.firestore.FieldValue.serverTimestamp()
                });
            }).then(() => {
                showToast('✅ Image uploaded!');
                e.target.reset();
                document.getElementById('fileNameDisplay').textContent = 'No file selected';
                btn.disabled = false;
                btn.textContent = '📤 Upload Image';
                document.getElementById('uploadProgress').style.display = 'none';
                addActivity('🖼️', caption, 'gal');
            }).catch(err => {
                showToast('❌ ' + err.message, 'error');
                btn.disabled = false;
                btn.textContent = '📤 Upload Image';
            });
        }
    );
}

function deleteGalleryItem(id, storagePath) {
    if (!confirm('Delete this image?')) return;
    const deleteDoc = db.collection('gallery').doc(id).delete();
    if (storagePath) {
        storage.ref(storagePath).delete().catch(() => { });
    }
    deleteDoc.then(() => showToast('🗑️ Image deleted'))
        .catch(err => showToast('❌ ' + err.message, 'error'));
}

function renderGalleryAdmin() {
    const el = document.getElementById('galleryAdminGrid');
    if (!el) return;
    if (galleryItems.length === 0) {
        el.innerHTML = '<div class="empty-state"><div class="icon">🖼️</div><p>No images uploaded yet.</p></div>';
        return;
    }
    el.innerHTML = galleryItems.map(g => `
    <div class="gal-admin-item">
      <img src="${escHtml(g.url)}" alt="${escHtml(g.caption)}" loading="lazy" onerror="this.src='images/building.png'" />
      <div class="gal-admin-info">
        <div class="gal-cap">${escHtml(g.caption)}</div>
        <div class="gal-cat">${escHtml(g.category || 'general')}</div>
      </div>
      <button class="gal-delete-btn" onclick="deleteGalleryItem('${g.id}','${escHtml(g.storagePath || '')}')">🗑️</button>
    </div>
  `).join('');
}
