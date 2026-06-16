// =====================================================
// Fortune Secondary School — School Management System
// =====================================================
// Collections: sms_students, sms_classes, sms_subjects,
//              sms_marks, sms_fees, sms_attendance, sms_timetable, sms_config

// ---- Utilities ----
function escHtml(str) {
    if (str == null) return '';
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

function fmtDate(ts) {
    if (!ts) return '—';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' });
}

// ---- Global State ----
let smsStudents = [], smsClasses = [], smsSubjects = [];
let smsFees = [], smsAttendance = [], smsTimetable = [], smsMarks = [];
let currentStudentRecords = [];

// ---- Init ----
function initSMS() {
    listenSmsStudents();
    listenSmsClasses();
    listenSmsSubjects();
    listenSmsFees();
    listenSmsMarks();
    loadSmsConfig();
    // set today's date on attendance
    const attDate = document.getElementById('attDate');
    if (attDate && !attDate.value) attDate.value = new Date().toISOString().split('T')[0];
}

// ---- Grade Calculator ----
function getGrade(mark) {
    if (mark >= 80) return { grade: 'D1', remark: 'Distinction', color: '#10b981' };
    if (mark >= 70) return { grade: 'D2', remark: 'Distinction', color: '#10b981' };
    if (mark >= 65) return { grade: 'C3', remark: 'Credit', color: '#3b82f6' };
    if (mark >= 60) return { grade: 'C4', remark: 'Credit', color: '#3b82f6' };
    if (mark >= 55) return { grade: 'C5', remark: 'Credit', color: '#3b82f6' };
    if (mark >= 50) return { grade: 'C6', remark: 'Credit', color: '#3b82f6' };
    if (mark >= 45) return { grade: 'P7', remark: 'Pass', color: '#f59e0b' };
    if (mark >= 40) return { grade: 'P8', remark: 'Pass', color: '#f59e0b' };
    return { grade: 'F9', remark: 'Fail', color: '#ef4444' };
}

function fmtUGX(n) {
    return 'UGX ' + (parseInt(n) || 0).toLocaleString();
}

// ==================================================
// STUDENTS
// ==================================================
function listenSmsStudents() {
    db.collection('sms_students').orderBy('lastName', 'asc')
        .onSnapshot(snap => {
            smsStudents = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            currentStudentRecords = [...smsStudents];
            renderStudents(smsStudents);
            updateReportStats();
        }, () => {
            db.collection('sms_students').onSnapshot(snap => {
                smsStudents = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                currentStudentRecords = [...smsStudents];
                renderStudents(smsStudents);
                updateReportStats();
            });
        });
}

function saveStudent(e) {
    e.preventDefault();
    const editId = document.getElementById('studentEditId').value;
    const data = {
        firstName: document.getElementById('stuFirstName').value.trim(),
        lastName: document.getElementById('stuLastName').value.trim(),
        gender: document.getElementById('stuGender').value,
        dob: document.getElementById('stuDOB').value,
        class: document.getElementById('stuClass').value,
        stream: document.getElementById('stuStream').value.trim(),
        admNo: document.getElementById('stuAdmNo').value.trim(),
        enrollYear: document.getElementById('stuEnrollYear').value,
        nationality: document.getElementById('stuNationality').value.trim(),
        religion: document.getElementById('stuReligion').value.trim(),
        district: document.getElementById('stuDistrict').value.trim(),
        bloodGroup: document.getElementById('stuBlood').value,
        guardianName: document.getElementById('stuGuardName').value.trim(),
        guardianPhone: document.getElementById('stuGuardPhone').value.trim(),
        guardianRelation: document.getElementById('stuGuardRelation').value,
        guardianEmail: document.getElementById('stuGuardEmail').value.trim(),
        guardianAddress: document.getElementById('stuGuardAddress').value.trim(),
        status: document.getElementById('stuStatus').value,
        medicalNotes: document.getElementById('stuMedical').value.trim(),
        fullName: document.getElementById('stuFirstName').value.trim() + ' ' + document.getElementById('stuLastName').value.trim(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    if (!data.firstName || !data.lastName || !data.class || !data.admNo) return;
    const promise = editId
        ? db.collection('sms_students').doc(editId).update(data)
        : db.collection('sms_students').add({ ...data, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
    promise.then(() => {
        e.target.reset();
        cancelStudentEdit();
        showToast(editId ? '✅ Student updated!' : '✅ Student enrolled!');
        logAdminAction('👨‍🎓', data.fullName, 'ann');
    }).catch(err => showToast('❌ ' + err.message, 'error'));
}

function cancelStudentEdit() {
    document.getElementById('studentEditId').value = '';
    document.getElementById('studentFormTitle').textContent = '➕ Enroll New Student';
    document.getElementById('cancelStudentEdit').style.display = 'none';
    document.getElementById('studentForm').reset();
}

function editStudent(id) {
    const s = smsStudents.find(x => x.id === id);
    if (!s) return;
    document.getElementById('studentEditId').value = id;
    document.getElementById('stuFirstName').value = s.firstName || '';
    document.getElementById('stuLastName').value = s.lastName || '';
    document.getElementById('stuGender').value = s.gender || '';
    document.getElementById('stuDOB').value = s.dob || '';
    document.getElementById('stuClass').value = s.class || '';
    document.getElementById('stuStream').value = s.stream || '';
    document.getElementById('stuAdmNo').value = s.admNo || '';
    document.getElementById('stuEnrollYear').value = s.enrollYear || '';
    document.getElementById('stuNationality').value = s.nationality || 'Ugandan';
    document.getElementById('stuReligion').value = s.religion || '';
    document.getElementById('stuDistrict').value = s.district || '';
    document.getElementById('stuBlood').value = s.bloodGroup || '';
    document.getElementById('stuGuardName').value = s.guardianName || '';
    document.getElementById('stuGuardPhone').value = s.guardianPhone || '';
    document.getElementById('stuGuardRelation').value = s.guardianRelation || 'Father';
    document.getElementById('stuGuardEmail').value = s.guardianEmail || '';
    document.getElementById('stuGuardAddress').value = s.guardianAddress || '';
    document.getElementById('stuStatus').value = s.status || 'Active';
    document.getElementById('stuMedical').value = s.medicalNotes || '';
    document.getElementById('studentFormTitle').textContent = '✏️ Edit Student';
    document.getElementById('cancelStudentEdit').style.display = 'inline-flex';
    document.getElementById('tab-sms_students').scrollTop = 0;
}

function deleteStudent(id) {
    if (!confirm('Permanently delete this student record?')) return;
    db.collection('sms_students').doc(id).delete()
        .then(() => showToast('🗑️ Student deleted'))
        .catch(err => showToast('❌ ' + err.message, 'error'));
}

function filterStudents() {
    const q = (document.getElementById('stuSearch').value || '').toLowerCase();
    const cls = document.getElementById('stuFilterClass').value;
    const st = document.getElementById('stuFilterStatus').value;
    const filtered = smsStudents.filter(s => {
        const matchQ = !q || (s.fullName || '').toLowerCase().includes(q) || (s.admNo || '').toLowerCase().includes(q);
        const matchCls = !cls || s.class === cls;
        const matchSt = !st || s.status === st;
        return matchQ && matchCls && matchSt;
    });
    currentStudentRecords = filtered;
    renderStudents(filtered);
}

function renderStudents(list) {
    const el = document.getElementById('studentsList');
    if (!el) return;

    // Mini stats
    const statsEl = document.getElementById('studentStats');
    if (statsEl) {
        const active = list.filter(s => s.status === 'Active').length;
        const male = list.filter(s => s.gender === 'Male').length;
        const female = list.filter(s => s.gender === 'Female').length;
        statsEl.innerHTML = `
          <span class="mini-stat">👥 Total: <b>${list.length}</b></span>
          <span class="mini-stat" style="color:#10b981">✅ Active: <b>${active}</b></span>
          <span class="mini-stat" style="color:#3b82f6">♂️ Male: <b>${male}</b></span>
          <span class="mini-stat" style="color:#ec4899">♀️ Female: <b>${female}</b></span>
        `;
    }

    if (list.length === 0) {
        el.innerHTML = '<div class="empty-state"><div class="icon">👨‍🎓</div><p>No students found.</p></div>';
        return;
    }
    el.innerHTML = `<table class="sms-table">
    <thead><tr>
      <th>Adm No</th><th>Name</th><th>Gender</th><th>Class</th>
      <th>Guardian</th><th>Phone</th><th>Status</th><th>Actions</th>
    </tr></thead>
    <tbody>
    ${list.map(s => `<tr>
      <td><span class="adm-badge">${escHtml(s.admNo || '—')}</span></td>
      <td><b>${escHtml(s.firstName || '')} ${escHtml(s.lastName || '')}</b></td>
      <td>${escHtml(s.gender || '—')}</td>
      <td><span class="class-pill">${escHtml(s.class || '—')}${s.stream ? ' ' + escHtml(s.stream) : ''}</span></td>
      <td>${escHtml(s.guardianName || '—')}</td>
      <td>${escHtml(s.guardianPhone || '—')}</td>
      <td><span class="status-pill status-${(s.status || 'Active').toLowerCase()}">${escHtml(s.status || 'Active')}</span></td>
      <td class="action-cell">
        <button class="btn-edit" onclick="editStudent('${s.id}')">✏️</button>
        <button class="btn-delete" onclick="deleteStudent('${s.id}')">🗑️</button>
      </td>
    </tr>`).join('')}
    </tbody></table>`;
}

// ==================================================
// CLASSES
// ==================================================
function listenSmsClasses() {
    db.collection('sms_classes').onSnapshot(snap => {
        smsClasses = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        renderClasses();
        updateReportStats();
    }, () => {});
}

function saveClass(e) {
    e.preventDefault();
    const editId = document.getElementById('classEditId').value;
    const data = {
        level: document.getElementById('clsLevel').value,
        stream: document.getElementById('clsStream').value.trim(),
        teacher: document.getElementById('clsTeacher').value.trim(),
        capacity: parseInt(document.getElementById('clsCapacity').value) || 0,
        room: document.getElementById('clsRoom').value.trim(),
        name: document.getElementById('clsLevel').value + ' ' + document.getElementById('clsStream').value.trim()
    };
    if (!data.level || !data.stream) return;
    const promise = editId
        ? db.collection('sms_classes').doc(editId).update(data)
        : db.collection('sms_classes').add(data);
    promise.then(() => {
        e.target.reset();
        document.getElementById('classEditId').value = '';
        showToast('✅ Class saved!');
    }).catch(err => showToast('❌ ' + err.message, 'error'));
}

function deleteClass(id) {
    if (!confirm('Delete this class?')) return;
    db.collection('sms_classes').doc(id).delete().then(() => showToast('🗑️ Deleted'));
}

function renderClasses() {
    const el = document.getElementById('classesList');
    if (!el) return;
    if (smsClasses.length === 0) {
        el.innerHTML = '<div class="empty-state"><div class="icon">🏛️</div><p>No classes created yet.</p></div>';
        return;
    }
    const levels = ['S.1', 'S.2', 'S.3', 'S.4', 'S.5', 'S.6'];
    el.innerHTML = `<table class="sms-table">
    <thead><tr><th>Class Name</th><th>Level</th><th>Stream</th><th>Class Teacher</th><th>Capacity</th><th>Room</th><th>Enrolled</th><th>Actions</th></tr></thead>
    <tbody>
    ${smsClasses.sort((a,b)=>levels.indexOf(a.level)-levels.indexOf(b.level)).map(c => {
        const enrolled = smsStudents.filter(s => s.class === c.level && s.stream === c.stream && s.status === 'Active').length;
        return `<tr>
          <td><b>${escHtml(c.name || c.level + ' ' + c.stream)}</b></td>
          <td><span class="class-pill">${escHtml(c.level)}</span></td>
          <td>${escHtml(c.stream || '—')}</td>
          <td>${escHtml(c.teacher || '—')}</td>
          <td>${c.capacity || '—'}</td>
          <td>${escHtml(c.room || '—')}</td>
          <td>${enrolled}</td>
          <td class="action-cell"><button class="btn-delete" onclick="deleteClass('${c.id}')">🗑️</button></td>
        </tr>`;
    }).join('')}
    </tbody></table>`;
}

// ==================================================
// SUBJECTS
// ==================================================
function listenSmsSubjects() {
    db.collection('sms_subjects').onSnapshot(snap => {
        smsSubjects = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        renderSubjects();
    }, () => {});
}

function saveSubject(e) {
    e.preventDefault();
    const editId = document.getElementById('subEditId').value;
    const levels = [...document.querySelectorAll('input[name="subLevels"]:checked')].map(cb => cb.value);
    if (levels.length === 0) { showToast('⚠️ Select at least one level', 'error'); return; }
    const data = {
        name: document.getElementById('subName').value.trim(),
        code: document.getElementById('subCode').value.trim().toUpperCase(),
        category: document.getElementById('subCategory').value,
        teacher: document.getElementById('subTeacher').value.trim(),
        levels
    };
    if (!data.name) return;
    const promise = editId
        ? db.collection('sms_subjects').doc(editId).update(data)
        : db.collection('sms_subjects').add(data);
    promise.then(() => {
        e.target.reset();
        document.getElementById('subEditId').value = '';
        document.querySelectorAll('input[name="subLevels"]').forEach(cb => cb.checked = false);
        showToast('✅ Subject saved!');
    }).catch(err => showToast('❌ ' + err.message, 'error'));
}

function deleteSubject(id) {
    if (!confirm('Delete this subject?')) return;
    db.collection('sms_subjects').doc(id).delete().then(() => showToast('🗑️ Deleted'));
}

function renderSubjects() {
    const el = document.getElementById('subjectsList');
    if (!el) return;
    if (smsSubjects.length === 0) {
        el.innerHTML = '<div class="empty-state"><div class="icon">📚</div><p>No subjects added yet.</p></div>';
        return;
    }
    el.innerHTML = `<table class="sms-table">
    <thead><tr><th>Subject</th><th>Code</th><th>Category</th><th>Teacher</th><th>Levels</th><th>Actions</th></tr></thead>
    <tbody>
    ${smsSubjects.map(s => `<tr>
      <td><b>${escHtml(s.name)}</b></td>
      <td><span class="adm-badge">${escHtml(s.code || '—')}</span></td>
      <td><span class="class-pill">${escHtml(s.category || 'Core')}</span></td>
      <td>${escHtml(s.teacher || '—')}</td>
      <td>${(s.levels || []).map(l => `<span class="class-pill" style="font-size:0.75rem">${escHtml(l)}</span>`).join(' ')}</td>
      <td class="action-cell"><button class="btn-delete" onclick="deleteSubject('${s.id}')">🗑️</button></td>
    </tr>`).join('')}
    </tbody></table>`;
}

// ==================================================
// EXAMS & MARKS
// ==================================================
let markSheetData = {};

function listenSmsMarks() {
    db.collection('sms_marks').onSnapshot(snap => {
        smsMarks = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        renderExamRecords();
    }, () => {});
}

function loadMarkSheet() {
    const cls = document.getElementById('examClass').value;
    const stream = (document.getElementById('examStream').value || '').trim();
    const term = document.getElementById('examTerm').value;
    const type = document.getElementById('examType').value;
    const year = document.getElementById('examYear').value;
    if (!cls || !term) return;

    const students = smsStudents.filter(s => s.class === cls && s.status === 'Active'
        && (!stream || (s.stream || '').toLowerCase() === stream.toLowerCase()));
    const subjects = smsSubjects.filter(s => (s.levels || []).includes(cls));

    if (!students.length) { showToast('⚠️ No active students in this class', 'error'); return; }
    if (!subjects.length) { showToast('⚠️ No subjects for this class. Add subjects first.', 'error'); return; }

    document.getElementById('markSheetTitle').textContent = cls + (stream ? ' ' + stream : '') + ' · Term ' + term + ' · ' + type + ' · ' + year;
    document.getElementById('markSheetContainer').style.display = 'block';

    const existing = smsMarks.filter(m => m.class === cls && m.term == term && m.year == year && m.examType === type
        && (!stream || m.stream === stream));
    const marksMap = {};
    existing.forEach(m => {
        if (!marksMap[m.studentId]) marksMap[m.studentId] = {};
        marksMap[m.studentId][m.subjectId] = m.mark;
    });

    markSheetData = {};
    const subHeaders = subjects.map(sb => `<th title="${escHtml(sb.name)}">${escHtml(sb.code || sb.name.substring(0,6))}</th>`).join('');
    const rows = students.map((s, i) => {
        markSheetData[s.id] = {};
        const cells = subjects.map(sb => {
            const v = (marksMap[s.id] || {})[sb.id] !== undefined ? (marksMap[s.id] || {})[sb.id] : '';
            markSheetData[s.id][sb.id] = v;
            return `<td><input class="mark-input" type="number" min="0" max="100" value="${v}" data-sid="${s.id}" data-subid="${sb.id}" onchange="updateMarkCell(this)" oninput="recalcRow('${s.id}')"/></td>`;
        }).join('');
        return `<tr><td>${i+1}</td><td><b>${escHtml(s.firstName+' '+s.lastName)}</b></td><td>${escHtml(s.admNo||'')}</td>${cells}<td id="total_${s.id}">—</td><td id="avg_${s.id}">—</td><td id="grade_${s.id}">—</td></tr>`;
    }).join('');

    document.getElementById('markSheetGrid').innerHTML =
        `<div class="mark-sheet-scroll"><table class="sms-table mark-sheet-table"><thead><tr><th>#</th><th>Student</th><th>Adm No</th>${subHeaders}<th>Total</th><th>Avg%</th><th>Grade</th></tr></thead><tbody>${rows}</tbody></table></div>`;

    students.forEach(s => recalcRow(s.id));
}

function updateMarkCell(input) {
    const sid = input.dataset.sid, subid = input.dataset.subid;
    if (!markSheetData[sid]) markSheetData[sid] = {};
    markSheetData[sid][subid] = input.value !== '' ? parseFloat(input.value) : '';
}

function recalcRow(sid) {
    const marks = Object.values(markSheetData[sid] || {}).filter(v => v !== '' && !isNaN(v)).map(v => parseFloat(v));
    if (!marks.length) return;
    const total = marks.reduce((a, b) => a + b, 0);
    const avg = total / marks.length;
    const gr = getGrade(avg);
    const te = document.getElementById('total_' + sid);
    const ae = document.getElementById('avg_' + sid);
    const ge = document.getElementById('grade_' + sid);
    if (te) te.textContent = total.toFixed(0);
    if (ae) ae.textContent = avg.toFixed(1);
    if (ge) { ge.textContent = gr.grade; ge.style.color = gr.color; }
}

function saveAllMarks() {
    const cls = document.getElementById('examClass').value;
    const stream = (document.getElementById('examStream').value || '').trim();
    const term = document.getElementById('examTerm').value;
    const type = document.getElementById('examType').value;
    const year = document.getElementById('examYear').value;
    if (!cls || !term) return;
    const batch = db.batch();
    let count = 0;
    Object.entries(markSheetData).forEach(([sid, subjects]) => {
        Object.entries(subjects).forEach(([subid, mark]) => {
            if (mark === '' || isNaN(mark)) return;
            const docId = cls.replace('.','') + '_' + (stream||'X') + '_T' + term + '_' + year + '_' + type.replace(/-/g,'') + '_' + sid + '_' + subid;
            batch.set(db.collection('sms_marks').doc(docId), {
                class: cls, stream: stream||'', term, year, examType: type,
                studentId: sid, subjectId: subid, mark: parseFloat(mark),
                savedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            count++;
        });
    });
    if (!count) { showToast('⚠️ No marks to save', 'error'); return; }
    batch.commit().then(() => showToast('✅ ' + count + ' marks saved!')).catch(err => showToast('❌ ' + err.message, 'error'));
}

function renderExamRecords() {
    const el = document.getElementById('examRecordsList');
    if (!el) return;
    if (!smsMarks.length) { el.innerHTML = '<div class="empty-state"><div class="icon">📝</div><p>No exam records yet.</p></div>'; return; }
    const grouped = {};
    smsMarks.forEach(m => {
        const key = m.class + '|T' + m.term + '|' + m.year + '|' + m.examType;
        if (!grouped[key]) grouped[key] = { count: 0, class: m.class, term: m.term, year: m.year, type: m.examType };
        grouped[key].count++;
    });
    el.innerHTML = `<table class="sms-table"><thead><tr><th>Class</th><th>Exam</th><th>Term</th><th>Year</th><th>Entries</th></tr></thead><tbody>` +
        Object.values(grouped).map(g => `<tr><td><span class="class-pill">${escHtml(g.class)}</span></td><td>${escHtml(g.type)}</td><td>Term ${g.term}</td><td>${g.year}</td><td>${g.count}</td></tr>`).join('') +
        `</tbody></table>`;
}

// ==================================================
// FEES
// ==================================================
function listenSmsFees() {
    db.collection('sms_fees').orderBy('paidAt', 'desc').onSnapshot(snap => {
        smsFees = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        renderFeeLedger(smsFees); renderFeeSummaryCards(smsFees);
        updateFeesBadge(); updateReportStats();
    }, () => {
        db.collection('sms_fees').onSnapshot(snap => {
            smsFees = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            renderFeeLedger(smsFees); renderFeeSummaryCards(smsFees);
        });
    });
}

function updateFeesBadge() {
    const badge = document.getElementById('feesBadge');
    if (!badge) return;
    const year = new Date().getFullYear();
    const paidIds = new Set(smsFees.filter(f => f.year == year && f.term == 1).map(f => f.studentId));
    const pending = smsStudents.filter(s => s.status === 'Active' && !paidIds.has(s.id)).length;
    badge.textContent = pending;
    badge.style.display = pending > 0 ? 'inline' : 'none';
}

function searchStudentForFee() {
    const q = (document.getElementById('feeStudentSearch').value || '').toLowerCase();
    const dd = document.getElementById('feeStudentDropdown');
    if (!q || q.length < 2) { dd.innerHTML = ''; dd.style.display = 'none'; return; }
    const matches = smsStudents.filter(s => ((s.fullName||'').toLowerCase().includes(q)||(s.admNo||'').toLowerCase().includes(q)) && s.status==='Active').slice(0,8);
    if (!matches.length) { dd.innerHTML = '<div class="dd-item" style="color:#999">No matches</div>'; dd.style.display='block'; return; }
    dd.innerHTML = matches.map(s => `<div class="dd-item" onclick="selectFeeStudent('${s.id}','${escHtml(s.fullName)}','${escHtml(s.admNo||'')}')"><b>${escHtml(s.fullName)}</b> <span style="color:#999;font-size:0.8rem">${escHtml(s.admNo||'')} · ${escHtml(s.class)}</span></div>`).join('');
    dd.style.display = 'block';
}
function selectFeeStudent(id, name, adm) {
    document.getElementById('feeStudentId').value = id;
    document.getElementById('feeStudentName').value = name;
    document.getElementById('feeStudentSearch').value = name + ' (' + adm + ')';
    document.getElementById('feeStudentDropdown').style.display = 'none';
}

function recordPayment(e) {
    e.preventDefault();
    const studentId = document.getElementById('feeStudentId').value;
    const studentName = document.getElementById('feeStudentName').value;
    if (!studentId) { showToast('⚠️ Select a student from the dropdown', 'error'); return; }
    const amount = parseFloat(document.getElementById('feeAmount').value) || 0;
    db.collection('sms_fees').add({
        studentId, studentName, amount,
        term: document.getElementById('feeTerm').value,
        year: document.getElementById('feeYear').value,
        method: document.getElementById('feeMethod').value,
        receipt: document.getElementById('feeReceipt').value.trim(),
        feeType: document.getElementById('feeType').value,
        paidAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(() => {
        e.target.reset();
        document.getElementById('feeStudentId').value = '';
        document.getElementById('feeStudentName').value = '';
        showToast('✅ Payment of ' + fmtUGX(amount) + ' recorded!');
        logAdminAction('💰', studentName + ' — ' + fmtUGX(amount), 'ann');
    }).catch(err => showToast('❌ ' + err.message, 'error'));
}

function filterFeeLedger() {
    const q = (document.getElementById('feeLedgerSearch').value || '').toLowerCase();
    const term = document.getElementById('feeLedgerTerm').value;
    const year = document.getElementById('feeLedgerYear').value;
    const filtered = smsFees.filter(f => (!q||(f.studentName||'').toLowerCase().includes(q)) && (!term||f.term==term) && (!year||f.year==year));
    renderFeeLedger(filtered); renderFeeSummaryCards(filtered);
}

function renderFeeSummaryCards(list) {
    const el = document.getElementById('feeSummaryCards');
    if (!el) return;
    const total = list.reduce((a,b)=>a+(b.amount||0),0);
    const cash = list.filter(f=>f.method==='Cash').reduce((a,b)=>a+(b.amount||0),0);
    const momo = list.filter(f=>f.method==='Mobile Money').reduce((a,b)=>a+(b.amount||0),0);
    el.innerHTML = `<div class="fee-sum-card"><div class="fsc-label">Total Collected</div><div class="fsc-val" style="color:#10b981">${fmtUGX(total)}</div></div><div class="fee-sum-card"><div class="fsc-label">Cash</div><div class="fsc-val">${fmtUGX(cash)}</div></div><div class="fee-sum-card"><div class="fsc-label">Mobile Money</div><div class="fsc-val">${fmtUGX(momo)}</div></div><div class="fee-sum-card"><div class="fsc-label">Records</div><div class="fsc-val">${list.length}</div></div>`;
}

function renderFeeLedger(list) {
    const el = document.getElementById('feeLedgerList');
    if (!el) return;
    if (!list.length) { el.innerHTML = '<div class="empty-state"><div class="icon">💰</div><p>No payment records.</p></div>'; return; }
    el.innerHTML = `<table class="sms-table"><thead><tr><th>Date</th><th>Student</th><th>Term</th><th>Year</th><th>Type</th><th>Amount</th><th>Method</th><th>Receipt</th><th></th></tr></thead><tbody>` +
        list.map(f => `<tr><td>${fmtDate(f.paidAt)}</td><td><b>${escHtml(f.studentName||'—')}</b></td><td>Term ${f.term}</td><td>${f.year}</td><td>${escHtml(f.feeType||'—')}</td><td><b style="color:#10b981">${fmtUGX(f.amount)}</b></td><td>${escHtml(f.method||'—')}</td><td>${escHtml(f.receipt||'—')}</td><td><button class="btn-delete" onclick="deleteFee('${f.id}')">🗑️</button></td></tr>`).join('') +
        `</tbody></table>`;
}

function deleteFee(id) {
    if (!confirm('Delete this payment record?')) return;
    db.collection('sms_fees').doc(id).delete().then(() => showToast('🗑️ Deleted'));
}

function loadSmsConfig() {
    db.collection('sms_config').doc('fee_structure').get().then(snap => {
        if (!snap.exists) return;
        const d = snap.data();
        ['feeS1','feeBoardS1','feeLevyS1','feeS3','feeBoardS3','feeLevyS3','feeS5','feeBoardS5','feeLevyS5'].forEach(k => {
            const el = document.getElementById(k); if (el && d[k]) el.value = d[k];
        });
    }).catch(()=>{});
}

function saveFeeStructure() {
    const keys = ['feeS1','feeBoardS1','feeLevyS1','feeS3','feeBoardS3','feeLevyS3','feeS5','feeBoardS5','feeLevyS5'];
    const data = {};
    keys.forEach(k => { const el = document.getElementById(k); if (el) data[k] = el.value; });
    db.collection('sms_config').doc('fee_structure').set(data)
        .then(() => showToast('✅ Fee structure saved!')).catch(err => showToast('❌ ' + err.message, 'error'));
}

// ==================================================
// ATTENDANCE
// ==================================================
let attendanceRecords = {};

function loadAttendanceSheet() {
    const cls = document.getElementById('attClass').value;
    const date = document.getElementById('attDate').value;
    const session = document.getElementById('attSession').value;
    if (!cls || !date) return;
    const students = smsStudents.filter(s => s.class === cls && s.status === 'Active');
    if (!students.length) { showToast('⚠️ No active students in this class', 'error'); return; }
    attendanceRecords = {};
    const docId = cls.replace('.','') + '_' + date + '_' + session;
    db.collection('sms_attendance').doc(docId).get().then(snap => {
        const existing = snap.exists ? (snap.data().records || {}) : {};
        attendanceRecords = { ...existing };
        document.getElementById('attRegisterTitle').textContent = cls + ' · ' + date + ' · ' + session;
        document.getElementById('attendanceRegisterCard').style.display = 'block';
        document.getElementById('attendanceGrid').innerHTML =
            `<table class="sms-table"><thead><tr><th>#</th><th>Student</th><th>Adm No</th><th>Present</th><th>Absent</th><th>Late</th><th>Excused</th></tr></thead><tbody>` +
            students.map((s, i) => {
                const status = existing[s.id] || 'Present';
                attendanceRecords[s.id] = status;
                return `<tr><td>${i+1}</td><td><b>${escHtml(s.firstName+' '+s.lastName)}</b></td><td>${escHtml(s.admNo||'')}</td>${['Present','Absent','Late','Excused'].map(opt=>`<td style="text-align:center"><input type="radio" name="att_${s.id}" value="${opt}" ${status===opt?'checked':''} onchange="setAttendance('${s.id}','${opt}')"/></td>`).join('')}</tr>`;
            }).join('') + `</tbody></table>`;
    }).catch(()=>{});
}

function setAttendance(sid, status) { attendanceRecords[sid] = status; }

function markAllPresent() {
    Object.keys(attendanceRecords).forEach(sid => {
        attendanceRecords[sid] = 'Present';
        const r = document.querySelector(`input[name="att_${sid}"][value="Present"]`);
        if (r) r.checked = true;
    });
}

function saveAttendance() {
    const cls = document.getElementById('attClass').value;
    const date = document.getElementById('attDate').value;
    const session = document.getElementById('attSession').value;
    if (!cls || !date) return;
    const docId = cls.replace('.','') + '_' + date + '_' + session;
    const present = Object.values(attendanceRecords).filter(v=>v==='Present').length;
    const absent = Object.values(attendanceRecords).filter(v=>v==='Absent').length;
    db.collection('sms_attendance').doc(docId).set({
        class: cls, date, session, records: attendanceRecords,
        totalPresent: present, totalAbsent: absent,
        total: Object.keys(attendanceRecords).length,
        savedAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(() => showToast('✅ Attendance saved! Present: ' + present + ', Absent: ' + absent))
      .catch(err => showToast('❌ ' + err.message, 'error'));
}

function loadAttendanceSummary() {
    const cls = document.getElementById('attSumClass').value;
    const month = document.getElementById('attSumMonth').value;
    const el = document.getElementById('attendanceSummary');
    el.innerHTML = '<div class="empty-state"><div class="icon">⏳</div><p>Loading…</p></div>';
    let query = db.collection('sms_attendance');
    if (cls) query = query.where('class','==',cls);
    query.get().then(snap => {
        const docs = snap.docs.map(d=>({id:d.id,...d.data()}));
        const filtered = month ? docs.filter(d=>d.date&&d.date.startsWith(month)) : docs;
        if (!filtered.length) { el.innerHTML='<div class="empty-state"><div class="icon">📋</div><p>No records.</p></div>'; return; }
        el.innerHTML=`<table class="sms-table"><thead><tr><th>Date</th><th>Class</th><th>Session</th><th>Total</th><th>Present</th><th>Absent</th><th>Rate</th></tr></thead><tbody>`+
            filtered.sort((a,b)=>b.date.localeCompare(a.date)).map(d=>{
                const rate=d.total?Math.round((d.totalPresent/d.total)*100):0;
                return `<tr><td>${escHtml(d.date)}</td><td><span class="class-pill">${escHtml(d.class)}</span></td><td>${escHtml(d.session)}</td><td>${d.total||0}</td><td style="color:#10b981"><b>${d.totalPresent||0}</b></td><td style="color:#ef4444">${d.totalAbsent||0}</td><td><span class="fee-badge" style="background:${rate>=80?'#10b981':rate>=60?'#f59e0b':'#ef4444'}">${rate}%</span></td></tr>`;
            }).join('')+`</tbody></table>`;
    }).catch(err=>{el.innerHTML='<div class="empty-state"><p>Error: '+escHtml(err.message)+'</p></div>';});
}

// ==================================================
// TIMETABLE
// ==================================================
const DAYS_LIST = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

function saveTimetableEntry(e) {
    e.preventDefault();
    const data = {
        class: document.getElementById('ttClass').value,
        day: document.getElementById('ttDay').value,
        period: document.getElementById('ttPeriod').value,
        subject: document.getElementById('ttSubject').value.trim(),
        teacher: document.getElementById('ttTeacher').value.trim(),
        room: document.getElementById('ttRoom').value.trim()
    };
    if (!data.class || !data.subject) return;
    db.collection('sms_timetable').add({...data, createdAt: firebase.firestore.FieldValue.serverTimestamp()})
        .then(()=>{ e.target.reset(); showToast('✅ Timetable entry added!'); renderTimetable(); })
        .catch(err=>showToast('❌ '+err.message,'error'));
}

function renderTimetable() {
    const cls = document.getElementById('ttViewClass').value;
    const el = document.getElementById('timetableGrid');
    if (!cls) { el.innerHTML='<div class="empty-state"><div class="icon">🗓️</div><p>Select a class.</p></div>'; return; }
    el.innerHTML='<div class="empty-state"><div class="icon">⏳</div><p>Loading…</p></div>';
    db.collection('sms_timetable').where('class','==',cls).get().then(snap=>{
        const entries = snap.docs.map(d=>({id:d.id,...d.data()}));
        if (!entries.length){el.innerHTML='<div class="empty-state"><div class="icon">🗓️</div><p>No timetable for this class yet.</p></div>';return;}
        const byDay={};
        DAYS_LIST.forEach(d=>byDay[d]=[]);
        entries.forEach(e=>{ if(byDay[e.day]) byDay[e.day].push(e); });
        el.innerHTML=`<div class="tt-grid">${DAYS_LIST.map(day=>`<div class="tt-day-col"><div class="tt-day-header">${day}</div>${byDay[day].length?byDay[day].map(e=>`<div class="tt-entry"><div class="tt-period">${escHtml(e.period)}</div><div class="tt-subject"><b>${escHtml(e.subject)}</b></div><div class="tt-teacher">${escHtml(e.teacher||'')}</div><div class="tt-room">${escHtml(e.room||'')}</div><button class="tt-del" onclick="deleteTTEntry('${e.id}')">×</button></div>`).join(''):'<div class="tt-empty">Free</div>'}</div>`).join('')}</div>`;
    }).catch(err=>{el.innerHTML='<div class="empty-state"><p>Error: '+escHtml(err.message)+'</p></div>';});
}

function deleteTTEntry(id) {
    if (!confirm('Remove entry?')) return;
    db.collection('sms_timetable').doc(id).delete().then(()=>{showToast('🗑️ Removed');renderTimetable();});
}

// ==================================================
// REPORTS & STATS
// ==================================================
function updateReportStats() {
    const total = smsStudents.length;
    const female = smsStudents.filter(s=>s.gender==='Female').length;
    const male = smsStudents.filter(s=>s.gender==='Male').length;
    const totalFees = smsFees.reduce((a,b)=>a+(b.amount||0),0);
    const year = new Date().getFullYear();
    const paidIds = new Set(smsFees.filter(f=>f.year==year&&f.term==1).map(f=>f.studentId));
    const pending = smsStudents.filter(s=>s.status==='Active'&&!paidIds.has(s.id)).length;
    const set=(id,val)=>{const el=document.getElementById(id);if(el)el.textContent=val;};
    set('statTotalStudents',total); set('statFemale',female); set('statMale',male);
    set('statFeeCollected',fmtUGX(totalFees)); set('statFeePending',pending); set('statClasses',smsClasses.length);
    const ecEl=document.getElementById('enrollmentPerClass');
    if(ecEl&&total>0){
        const levels=['S.1','S.2','S.3','S.4','S.5','S.6'];
        const counts=levels.map(l=>smsStudents.filter(s=>s.class===l).length);
        const max=Math.max(...counts,1);
        ecEl.innerHTML=`<div class="enroll-bars">${levels.map((l,i)=>`<div class="eb-col"><div class="eb-bar-wrap"><div class="eb-bar" style="height:${Math.round((counts[i]/max)*120)}px"></div></div><div class="eb-label">${l}</div><div class="eb-count">${counts[i]}</div></div>`).join('')}</div>`;
    }
}

function searchStudentForRC() {
    const q=(document.getElementById('rcStudentSearch').value||'').toLowerCase();
    const dd=document.getElementById('rcStudentDropdown');
    if(!q||q.length<2){dd.innerHTML='';dd.style.display='none';return;}
    const matches=smsStudents.filter(s=>(s.fullName||'').toLowerCase().includes(q)||(s.admNo||'').toLowerCase().includes(q)).slice(0,8);
    if(!matches.length){dd.innerHTML='<div class="dd-item" style="color:#999">No matches</div>';dd.style.display='block';return;}
    dd.innerHTML=matches.map(s=>`<div class="dd-item" onclick="selectRCStudent('${s.id}','${escHtml(s.fullName)}')"><b>${escHtml(s.fullName)}</b> <span style="color:#999;font-size:0.8rem">${escHtml(s.admNo||'')} · ${escHtml(s.class)}</span></div>`).join('');
    dd.style.display='block';
}

function selectRCStudent(id,name){
    document.getElementById('rcStudentId').value=id;
    document.getElementById('rcStudentSearch').value=name;
    document.getElementById('rcStudentDropdown').style.display='none';
}

function generateReportCard() {
    const sid=document.getElementById('rcStudentId').value;
    const term=document.getElementById('rcTerm').value;
    const year=document.getElementById('rcYear').value;
    if(!sid){showToast('⚠️ Select a student first','error');return;}
    const student=smsStudents.find(s=>s.id===sid);
    if(!student)return;
    const cls=student.class;
    const subjects=smsSubjects.filter(s=>(s.levels||[]).includes(cls));
    const marks=smsMarks.filter(m=>m.studentId===sid&&m.term==term&&m.year==year);
    const age=student.dob?Math.floor((Date.now()-new Date(student.dob))/31557600000):'—';
    document.getElementById('rcBioGrid').innerHTML=`
      <div class="rc-bio-item"><span class="rc-bio-label">Name:</span><span class="rc-bio-val"><b>${escHtml(student.firstName+' '+student.lastName)}</b></span></div>
      <div class="rc-bio-item"><span class="rc-bio-label">Adm No:</span><span class="rc-bio-val">${escHtml(student.admNo||'—')}</span></div>
      <div class="rc-bio-item"><span class="rc-bio-label">Class:</span><span class="rc-bio-val">${escHtml(cls)}${student.stream?' '+student.stream:''}</span></div>
      <div class="rc-bio-item"><span class="rc-bio-label">Gender:</span><span class="rc-bio-val">${escHtml(student.gender||'—')}</span></div>
      <div class="rc-bio-item"><span class="rc-bio-label">Age:</span><span class="rc-bio-val">${age}</span></div>
      <div class="rc-bio-item"><span class="rc-bio-label">Term:</span><span class="rc-bio-val">Term ${term} · ${year}</span></div>`;
    const marksMap={};
    marks.forEach(m=>{marksMap[m.subjectId+'_'+m.examType]=m.mark;});
    let grandTotal=0,subjectCount=0;
    const tbodyRows=subjects.map((sb,i)=>{
        const bot=marksMap[sb.id+'_BOT'];
        const mid=marksMap[sb.id+'_Midterm'];
        const eot=marksMap[sb.id+'_End-of-Term'];
        const scores=[bot,mid,eot].filter(v=>v!==undefined&&!isNaN(v));
        const avg=scores.length?scores.reduce((a,b)=>a+b,0)/scores.length:null;
        const gr=avg!==null?getGrade(avg):{grade:'—',remark:'—',color:'#888'};
        if(avg!==null){grandTotal+=avg;subjectCount++;}
        return `<tr><td>${i+1}</td><td>${escHtml(sb.name)}</td><td>${bot!==undefined?bot:'—'}</td><td>${mid!==undefined?mid:'—'}</td><td>${eot!==undefined?eot:'—'}</td><td><b>${avg!==null?avg.toFixed(1):'—'}</b></td><td style="color:${gr.color}"><b>${gr.grade}</b></td><td>${gr.remark}</td></tr>`;
    }).join('');
    document.getElementById('rcMarksBody').innerHTML=tbodyRows||'<tr><td colspan="8" style="text-align:center;color:#999">No marks recorded for this term</td></tr>';
    const overallAvg=subjectCount?(grandTotal/subjectCount).toFixed(1):'—';
    const overallGr=subjectCount?getGrade(grandTotal/subjectCount):{grade:'—',color:'#888'};
    document.getElementById('rcTotals').innerHTML=`<span>Subjects: <b>${subjectCount}</b></span><span>Overall Average: <b>${overallAvg}%</b></span><span>Overall Grade: <b style="color:${overallGr.color}">${overallGr.grade}</b></span>`;
    document.getElementById('reportCardOutput').style.display='block';
    document.getElementById('reportCardPrintable').scrollIntoView({behavior:'smooth'});
    showToast('✅ Report card generated!');
}

function printReportCard() {
    const content=document.getElementById('reportCardPrintable');
    if(!content||document.getElementById('reportCardOutput').style.display==='none'){showToast('⚠️ Generate a report card first','error');return;}
    const w=window.open('','_blank');
    w.document.write('<html><head><title>Report Card — Fortune SS</title><style>body{font-family:Arial,sans-serif;color:#000;background:#fff;padding:20px}.rc-header{display:flex;align-items:center;gap:15px;margin-bottom:10px}.rc-logo{width:70px;height:70px;object-fit:contain}.rc-school-info h2{font-size:1rem;margin:0}.rc-title-bar{background:#1a1a2e;color:#fff;text-align:center;padding:6px;font-weight:bold;margin:10px 0}.rc-bio-grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;margin-bottom:10px;border:1px solid #ccc;padding:8px}.rc-bio-item{display:flex;gap:6px}.rc-bio-label{font-weight:bold;min-width:80px}table{width:100%;border-collapse:collapse;margin:10px 0}.rc-marks-table th,.rc-marks-table td{border:1px solid #ccc;padding:5px;text-align:center;font-size:0.85rem}.rc-totals{display:flex;gap:20px;padding:8px;background:#f5f5f5;margin:8px 0}.rc-comments{margin:10px 0}.rc-comment-block{margin-bottom:8px}.rc-comment-label{font-weight:bold;font-size:0.85rem}.rc-comment-line{border-bottom:1px solid #ccc;min-height:24px;padding:4px}.rc-signatures{display:flex;justify-content:space-around;margin-top:20px}.rc-sig{text-align:center}.rc-sig-line{border-top:1px solid #000;width:150px;margin:0 auto 5px}.rc-footer{text-align:center;font-size:0.8rem;margin-top:15px;color:#555}</style></head><body>'+content.innerHTML+'</body></html>');
    w.document.close();w.print();
}
