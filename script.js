/**
 * ClassHub - Schulverwaltungssystem
 * Vollständige Backend-Logik
 */

// Service Worker Registrierung
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('service-worker.js')
        .then(reg => console.log('✅ Service Worker registriert:', reg))
        .catch(err => console.error('❌ Service Worker Fehler:', err));
}

// ==========================================
// BENUTZER-DATENBANK
// ==========================================

const USERS_DB = [
    // SCHÜLER (15)
    { id: 1, username: 'johanna.ackermann', password: 'A1b2C3d4', role: 'student', name: 'Johanna Ackermann' },
    { id: 2, username: 'karam.alshabe', password: 'K2l3M4n5', role: 'student', name: 'Karam Al Shabe' },
    { id: 3, username: 'nicola.bujanowski', password: 'N3o4P5q6', role: 'student', name: 'Nicola Bujanowski' },
    { id: 4, username: 'conner.edelmann', password: 'C4e5R6s7', role: 'student', name: 'Conner Edelmann' },
    { id: 5, username: 'phillip.fuchs', password: 'P5f6T7u8', role: 'student', name: 'Phillip Fuchs' },
    { id: 6, username: 'ricardo.goerer', password: 'R6g7V8w9', role: 'student', name: 'Ricardo Görer' },
    { id: 7, username: 'emely.habelmann', password: 'E7h8X9y0', role: 'student', name: 'Emely Habelmann' },
    { id: 8, username: 'shawn.hoppe', password: 'S8h9Z0a1', role: 'student', name: 'Shawn Hoppe' },
    { id: 9, username: 'amy.alina.linke', password: 'A9l0B1c2', role: 'student', name: 'Amy Alina Linke' },
    { id: 10, username: 'lilly.pyoch', password: 'L0p1D2e3', role: 'student', name: 'Lilly Pyoch' },
    { id: 11, username: 'julian.rehm', password: 'J1r2F3g4', role: 'student', name: 'Julian Rehm' },
    { id: 12, username: 'jannik.ruland', password: 'J2r3H4i5', role: 'student', name: 'Jannik Ruland' },
    { id: 13, username: 'jan.juergen.scholz', password: 'J3s4J5k6', role: 'student', name: 'Jan Jürgen Scholz' },
    { id: 14, username: 'emma.strauss', password: 'E4s5L6m7', role: 'student', name: 'Emma Strauß' },
    { id: 15, username: 'jeremy.wittmann', password: 'J5w6N7o8', role: 'student', name: 'Jeremy Wittmann' },
    
    // LEHRER (1)
    { id: 16, username: 'carola.heine', password: 'C1h2T3e4', role: 'teacher', name: 'Carola Heine' },
    
    // DEV (1)
    { id: 17, username: 'dev', password: 'D3v4A5l6', role: 'dev', name: 'DEV' }
];

// ==========================================
// BERECHTIGUNGEN
// ==========================================

const PERMISSIONS = {
    student: [
        'view_homework',
        'view_schedule',
        'report_illness',
        'send_student_chat',
        'edit_own_notes'              // eigene Notizen bearbeiten
    ],
    teacher: [
        'view_homework',
        'edit_homework',
        'delete_homework',
        'view_schedule',
        'edit_schedule',
        'delete_schedule',
        'view_illness',
        'delete_illness',
        'send_student_chat',
        'send_teacher_chat',
        'delete_chat',
        'view_notes',                // Notizen aller sehen
        'edit_notes'                 // Notizen aller bearbeiten
    ],
    dev: ['*']
};

function can(action) {
    if (!currentUser) return false;
    if (currentUser.role === 'dev') return true;
    return PERMISSIONS[currentUser.role]?.includes(action) ?? false;
}

// ==========================================
// GLOBALER STATUS
// ==========================================

let currentUser = null;
let appData = {
    homework: [],
    schedule: [],
    illness: [],
    studentChat: [],
    teacherChat: [],
    notes: [],              // neue Struktur für Notizen
    users: JSON.parse(JSON.stringify(USERS_DB))
};

// ==========================================
// SPEICHER
// ==========================================

function saveData() {
    localStorage.setItem('classHubData', JSON.stringify(appData));
}

function loadData() {
    const stored = localStorage.getItem('classHubData');
    if (stored) {
        try {
            const parsed = JSON.parse(stored);
            appData = {
                homework: parsed.homework || [],
                schedule: parsed.schedule || [],
                illness: parsed.illness || [],
                studentChat: parsed.studentChat || [],
                teacherChat: parsed.teacherChat || [],
                users: JSON.parse(JSON.stringify(USERS_DB)) // Immer frische User-Daten aus DB
            };
        } catch (e) {
            console.error('Speicherfehler:', e);
            appData.users = JSON.parse(JSON.stringify(USERS_DB));
        }
    } else {
        appData.users = JSON.parse(JSON.stringify(USERS_DB));
    }
    initDefaultData();
}

function initDefaultData() {
    if (appData.homework.length === 0) {
        appData.homework = [
            { id: 1, subject: 'Mathematik', desc: 'Kapitel 5, Übungen 1-15', due: '2026-03-12' },
            { id: 2, subject: 'Englisch', desc: 'Schreibe einen Aufsatz (500 Wörter)', due: '2026-03-15' }
        ];
    }
    if (appData.schedule.length === 0) {
        appData.schedule = [
            // Montag: Praktikum 07:30-17:00 (ganzer Tag)
            { id: 1, day: 'Montag', slot: 1, timeStart: '07:30', timeEnd: '17:00', subject: 'Praktikum', room: 'Betrieb', skipped: false },
            // Dienstag: Praktikum 07:30-17:00 (ganzer Tag)
            { id: 2, day: 'Dienstag', slot: 1, timeStart: '07:30', timeEnd: '17:00', subject: 'Praktikum', room: 'Betrieb', skipped: false },
            // Mittwoch: Praktikum 07:30-17:00 (ganzer Tag)
            { id: 3, day: 'Mittwoch', slot: 1, timeStart: '07:30', timeEnd: '17:00', subject: 'Praktikum', room: 'Betrieb', skipped: false },
            // Donnerstag
            { id: 4, day: 'Donnerstag', slot: 1, timeStart: '08:00', timeEnd: '08:40', subject: 'PERLE', room: '301' },
            { id: 5, day: 'Donnerstag', slot: 2, timeStart: '08:45', timeEnd: '10:05', subject: 'Mathematik', room: '302' },
            { id: 6, day: 'Donnerstag', slot: 3, timeStart: '10:25', timeEnd: '11:45', subject: 'Englisch', room: '303' },
            { id: 7, day: 'Donnerstag', slot: 4, timeStart: '12:00', timeEnd: '14:00', subject: 'Komm/Prä', room: '304' },
            // Freitag
            { id: 8, day: 'Freitag', slot: 1, timeStart: '08:00', timeEnd: '08:40', subject: 'PERLE', room: '301' },
            { id: 9, day: 'Freitag', slot: 2, timeStart: '08:45', timeEnd: '10:05', subject: 'Deutsch', room: '305' },
            { id: 10, day: 'Freitag', slot: 3, timeStart: '10:25', timeEnd: '11:45', subject: 'FÜL', room: '306' },
            { id: 11, day: 'Freitag', slot: 4, timeStart: '12:00', timeEnd: '13:20', subject: 'Ethik', room: '307' }
        ];
    }
    if (appData.studentChat.length === 0) {
        appData.studentChat = [
            { id: 1, user: 'Carola Heine', msg: 'Willkommen bei ClassHub!', time: new Date().toLocaleTimeString() }
        ];
    }
    if (appData.teacherChat.length === 0) {
        appData.teacherChat = [
            { id: 1, user: 'Carola Heine', msg: 'Lehrer-Chatraum aktiv', time: new Date().toLocaleTimeString() }
        ];
    }
    // defaults für Notes
    if (appData.notes.length === 0) {
        appData.notes = [];
    }
    saveData();
}

// ==========================================
// LOGIN-LOGIK
// ==========================================

document.getElementById('loginForm').addEventListener('submit', (e) => {
    e.preventDefault();

    const username = document.getElementById('username').value.toLowerCase().trim();
    const password = document.getElementById('password').value;

    console.log('Login-Versuch:', { username, password });
    console.log('Verfügbare User:', appData.users.map(u => ({ username: u.username, password: u.password })));

    const user = appData.users.find(u => u.username === username && u.password === password);

    if (user) {
        currentUser = user;
        console.log(`✅ Anmeldung erfolgreich: ${user.name} (${user.role})`);
        
        // Frage nach "Angemeldet bleiben"
        showRememberModal();
    } else {
        console.log('❌ Login fehlgeschlagen');
        showLoginError('❌ Ungültige Anmeldedaten. Bitte versuchen Sie es erneut.');
    }
});

function showRememberModal() {
    document.getElementById('rememberModal').style.display = 'flex';
}

function rememberLogin(shouldRemember) {
    const modal = document.getElementById('rememberModal');
    modal.style.display = 'none';
    
    if (shouldRemember) {
        // Speichere den User in localStorage
        localStorage.setItem('rememberedUser', JSON.stringify(currentUser));
        console.log('✅ Benutzer wird auf diesem Gerät gespeichert');
    }
    
    showDashboard();
}

function showLoginError(msg) {
    const err = document.getElementById('loginError');
    err.textContent = msg;
    err.classList.add('show');
    setTimeout(() => err.classList.remove('show'), 3000);
}

function showDashboard() {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('dashboardScreen').style.display = 'flex';
    updateDashboard();
}

document.getElementById('logoutBtn').addEventListener('click', () => {
    if (confirm('Sind Sie sicher, dass Sie sich abmelden möchten?')) {
        currentUser = null;
        document.getElementById('dashboardScreen').style.display = 'none';
        document.getElementById('loginScreen').style.display = 'flex';
        document.getElementById('loginForm').reset();
        document.getElementById('loginError').classList.remove('show');
    }
});

// ==========================================
// UI-AKTUALISIERUNG
// ==========================================

function updateDashboard() {
    const icon = currentUser.role === 'student' ? '👨‍🎓' : 
                 currentUser.role === 'teacher' ? '👨‍🏫' : '🔧';
    
    document.getElementById('userGreeting').textContent = `${icon} ${currentUser.name}`;
    
    // Admin panel visibility - nur für DEV
    if (currentUser.role === 'dev') {
        document.getElementById('adminNav').style.display = 'flex';
        document.getElementById('tab-admin').style.display = 'block';
    } else {
        document.getElementById('adminNav').style.display = 'none';
        document.getElementById('tab-admin').style.display = 'none';
    }
    
    // Teacher chat visibility - nur für Lehrer/DEV
    if (currentUser.role === 'teacher' || currentUser.role === 'dev') {
        document.getElementById('teacherChatPanel').style.display = 'block';
    } else {
        // Für Schüler: Lehrer-Chat komplett verstecken
        document.getElementById('teacherChatPanel').style.display = 'none';
    }
    
    // Form visibility
    if (can('edit_homework')) {
        document.getElementById('hwFormPanel').style.display = 'block';
    }
    if (can('edit_schedule')) {
        document.getElementById('schedFormPanel').style.display = 'block';
    }
    
    // Initial data load
    refreshDashboard();
    refreshStudentChat();
    if (currentUser.role !== 'student') {
        refreshTeacherChat();
    }
    // notes panel initialisation
    refreshNotes();
    
    // hide/show tabs je nach rolle
    const illnessTab = document.querySelector('[data-tab="illness"]');
    const chatTab = document.querySelector('[data-tab="chat"]');
    if (currentUser.role === 'student') {
        if (illnessTab) illnessTab.style.display = 'none';
        if (chatTab) chatTab.style.display = 'none';
    }
    
    // Zeige Bearbeitungs-Panel nur für Lehrer/DEV
    const schedFormPanel = document.getElementById('schedFormPanel');
    if (can('edit_schedule')) {
        schedFormPanel.style.display = 'block';
    }
    
    // Stundenplan in Konsole ausgeben
    printScheduleToConsole();
}

// ==========================================
// NAVIGATION
// ==========================================

document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-tab');
        showTab(tab);
        
        document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        // Refresh data when switching tabs
        if (tab === 'homework') refreshHomework();
        if (tab === 'schedule') refreshSchedule();
        if (tab === 'notes') refreshNotes();
        if (tab === 'illness') refreshIllness();
        if (tab === 'chat') {
            refreshStudentChat();
            if (currentUser.role !== 'student') refreshTeacherChat();
        }
        if (tab === 'admin') refreshUserList();
    });
});

function showTab(tabId) {
    document.querySelectorAll('.tab-section').forEach(t => t.classList.remove('active'));
    document.getElementById(`tab-${tabId}`).classList.add('active');
}

// ==========================================
// PANEL-UMSCHALTUNG
// ==========================================

function togglePanel(header) {
    const body = header.nextElementSibling;
    header.classList.toggle('collapsed');
    body.classList.toggle('collapsed');
}

// ==========================================
// DASHBOARD-AKTUALISIERUNG
// ==========================================

function refreshDashboard() {
    const hw = appData.homework.slice(0, 3).map(h =>
        `<div style="padding: 8px 0; border-bottom: 1px solid rgba(0,102,255,0.1);">
            <p style="margin: 0; font-weight: 600;">${h.subject}</p>
            <p style="margin: 4px 0 0 0; font-size: 12px; opacity: 0.8;">${h.desc}</p>
            <small style="opacity: 0.6;">Fällig: ${h.due}</small>
        </div>`
    ).join('');
    document.getElementById('dashboardHW').innerHTML = hw || '<p style="opacity: 0.6;">Keine Hausaufgaben</p>';
    
    const schedule = appData.schedule.slice(0, 3).map(s =>
        `<div style="padding: 8px 0; border-bottom: 1px solid rgba(0,102,255,0.1);">
            <p style="margin: 0; font-weight: 600;">${s.time} - ${s.subject}</p>
            <small style="opacity: 0.6;">Raum ${s.room}</small>
        </div>`
    ).join('');
    document.getElementById('dashboardSchedule').innerHTML = schedule || '<p style="opacity: 0.6;">Keine Klassen heute</p>';
    
    if (can('view_illness')) {
        const illness = appData.illness.slice(0, 3).map(i =>
            `<div style="padding: 8px 0; border-bottom: 1px solid rgba(0,102,255,0.1);">
                <p style="margin: 0; font-weight: 600;">${i.name}</p>
                <small style="opacity: 0.6;">${i.from} → ${i.to}</small>
            </div>`
        ).join('');
        document.getElementById('dashboardIllness').innerHTML = illness || '<p style="opacity: 0.6;">Keine Meldungen</p>';
    }
}

// ==========================================
// HAUSAUFGABEN-FUNKTIONEN
// ==========================================

function refreshHomework() {
    const html = appData.homework.map(h => `
        <div style="padding: 12px; border: 1px solid rgba(0,102,255,0.1); border-radius: 8px; margin-bottom: 10px; background: rgba(0,102,255,0.02);">
            <div style="display: flex; justify-content: space-between; align-items: start;">
                <div style="flex: 1;">
                    <p style="margin: 0; font-weight: 600;">${h.subject}</p>
                    <p style="margin: 8px 0 0 0; font-size: 13px;">${h.desc}</p>
                    <small style="opacity: 0.6; display: block; margin-top: 6px;">Fällig: ${h.due}</small>
                </div>
                ${can('delete_homework') ? `<button class="btn-premium btn-small" onclick="deleteHomework(${h.id})" style="background: #ff4757; color: white; white-space: nowrap; margin-left: 10px;">Löschen</button>` : ''}
            </div>
        </div>
    `).join('');
    document.getElementById('hwList').innerHTML = html || '<p>Keine Hausaufgaben</p>';
}

function addHomework(e) {
    e.preventDefault();
    
    if (!can('edit_homework')) {
        alert('Keine Berechtigung!');
        return;
    }
    
    const subject = document.getElementById('hw-subject').value;
    const desc = document.getElementById('hw-desc').value;
    const due = document.getElementById('hw-due').value;
    
    appData.homework.push({
        id: Date.now(),
        subject,
        desc,
        due
    });
    
    saveData();
    refreshHomework();
    refreshDashboard();
    e.target.reset();
    alert('✅ Hausaufgabe hinzugefügt!');
}

function deleteHomework(id) {
    if (!confirm('Diese Hausaufgabe löschen?')) return;
    appData.homework = appData.homework.filter(h => h.id !== id);
    saveData();
    refreshHomework();
    refreshDashboard();
}

// ==========================================
// STUNDENPLAN-FUNKTIONEN
// ==========================================

function refreshSchedule() {
    const days = ['Montag','Dienstag','Mittwoch','Donnerstag','Freitag'];
    let html = '<table class="table schedule-table" style="width:100%;border-collapse:collapse;"><thead><tr style="background:#0066ff;color:white;">';
    html += '<th style="padding:8px;border:1px solid #ddd;">Zeit</th>';
    days.forEach(d => html += `<th style="padding:8px;border:1px solid #ddd;">${d}</th>`);
    html += '</tr></thead><tbody>';
    
    // Group by time range for better display
    const timeSlots = new Set();
    appData.schedule.forEach(s => timeSlots.add(`${s.timeStart}-${s.timeEnd}`));
    const sortedTimes = Array.from(timeSlots).sort();
    
    sortedTimes.forEach(timeRange => {
        html += `<tr><td style="padding:8px;border:1px solid #ddd;font-weight:600;">${timeRange}</td>`;
        days.forEach(day => {
            const entry = appData.schedule.find(s => s.day === day && `${s.timeStart}-${s.timeEnd}` === timeRange);
            if (entry) {
                const isSkipped = entry.skipped ? 'text-decoration:line-through;opacity:0.5;' : '';
                html += `<td style="padding:8px;border:1px solid #ddd;${isSkipped}">`;
                html += `<strong>${entry.subject}</strong><br><small>Raum ${entry.room}</small>`;
                if (can('edit_schedule')) {
                    html += `<br><button class="btn-small" onclick="toggleSkipped(${entry.id})" style="margin-top:4px;padding:4px 8px;font-size:11px;background:#ffc107;border:none;border-radius:4px;cursor:pointer;">${entry.skipped ? 'Reaktivieren' : 'Ausfallen'}</button>`;
                    html += `<button class="btn-small" onclick="deleteSchedule(${entry.id})" style="margin-top:4px;margin-left:4px;padding:4px 8px;font-size:11px;background:#ff4757;color:white;border:none;border-radius:4px;cursor:pointer;">Löschen</button>`;
                }
                html += '</td>';
            } else {
                html += '<td style="padding:8px;border:1px solid #ddd;"></td>';
            }
        });
        html += '</tr>';
    });
    
    html += '</tbody></table>';
    document.getElementById('schedList').innerHTML = html;
}

function toggleSkipped(id) {
    const entry = appData.schedule.find(s => s.id === id);
    if (entry) {
        entry.skipped = !entry.skipped;
        saveData();
        refreshSchedule();
        refreshDashboard();
    }
}

function addSchedule(e) {
    e.preventDefault();
    
    if (!can('edit_schedule')) {
        alert('Keine Berechtigung!');
        return;
    }
    
    const day = document.getElementById('sch-day').value;
    const timeStart = document.getElementById('sch-timeStart').value;
    const timeEnd = document.getElementById('sch-timeEnd').value;
    const subject = document.getElementById('sch-subject').value;
    const room = document.getElementById('sch-room').value;
    
    appData.schedule.push({
        id: Date.now(),
        day,
        slot: appData.schedule.filter(s => s.day === day).length + 1,
        timeStart,
        timeEnd,
        subject,
        room,
        skipped: false
    });
    
    saveData();
    refreshSchedule();
    refreshDashboard();
    e.target.reset();
    alert('✅ Stundenplan aktualisiert!');
}

function deleteSchedule(id) {
    if (!confirm('Diesen Eintrag löschen?')) return;
    appData.schedule = appData.schedule.filter(s => s.id !== id);
    saveData();
    refreshSchedule();
    refreshDashboard();
}

// Stundenplan in Konsole ausgeben
function printScheduleToConsole() {
    const days = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag'];
    console.log('%c=== 📅 STUNDENPLAN ===', 'color: #0077cc; font-weight: bold; font-size: 14px;');
    
    days.forEach(day => {
        const daySchedules = appData.schedule.filter(s => s.day === day);
        if (daySchedules.length > 0) {
            console.log(`%c${day}`, 'color: #00aa33; font-weight: bold;');
            daySchedules.forEach(s => {
                const status = s.skipped ? '❌' : '✓';
                console.log(`    ${status} ${s.timeStart}–${s.timeEnd}: ${s.subject} (${s.room})`);
            });
        }
    });
    console.log('%c' + '='.repeat(30), 'color: #0077cc;');
}

// ==========================================
// KRANKHEITS-FUNKTIONEN
// ==========================================

function refreshIllness() {
    if (!can('view_illness')) {
        // Schüler sehen nur ihre eigenen Krankschreibungen
        const myIllness = appData.illness.filter(i => i.userId === currentUser.id);
        const html = myIllness.map(i => `
            <div style="padding: 12px; border: 1px solid rgba(255,71,87,0.1); border-radius: 8px; margin-bottom: 10px; background: rgba(255,71,87,0.02);">
                <div>
                    <p style="margin: 0; font-weight: 600;">${i.name}</p>
                    <p style="margin: 8px 0 0 0; font-size: 13px;">${i.from} → ${i.to}</p>
                    <small style="opacity: 0.6; display: block; margin-top: 4px;">${i.reason}</small>
                </div>
            </div>
        `).join('');
        document.getElementById('illList').innerHTML = html || '<p>Keine Krankschreibungen</p>';
        return;
    }
    
    // Lehrer/DEV sehen alle
    const html = appData.illness.map(i => `
        <div style="padding: 12px; border: 1px solid rgba(255,71,87,0.1); border-radius: 8px; margin-bottom: 10px; background: rgba(255,71,87,0.02);">
            <div style="display: flex; justify-content: space-between; align-items: start;">
                <div style="flex: 1;">
                    <p style="margin: 0; font-weight: 600;">${i.name}</p>
                    <p style="margin: 8px 0 0 0; font-size: 13px;">${i.from} → ${i.to}</p>
                    <small style="opacity: 0.6; display: block; margin-top: 4px;">${i.reason}</small>
                </div>
                ${can('delete_illness') ? `<button class="btn-small" onclick="deleteIllness(${i.id})" style="background: #ff4757; color: white; white-space: nowrap; margin-left: 10px; padding: 4px 8px; border: none; border-radius: 4px; cursor: pointer;">Löschen</button>` : ''}
            </div>
        </div>
    `).join('');
    document.getElementById('illList').innerHTML = html || '<p>Keine Meldungen</p>';
}

function addIllness(e) {
    e.preventDefault();
    
    const name = document.getElementById('ill-name').value;
    const from = document.getElementById('ill-from').value;
    const to = document.getElementById('ill-to').value;
    const reason = document.getElementById('ill-reason').value;
    
    appData.illness.push({
        id: Date.now(),
        name,
        from,
        to,
        reason
    });
    
    saveData();
    refreshIllness();
    refreshDashboard();
    e.target.reset();
    alert('✅ Meldung eingereicht!');
}

function deleteIllness(id) {
    if (!confirm('Diese Meldung löschen?')) return;
    appData.illness = appData.illness.filter(i => i.id !== id);
    saveData();
    refreshIllness();
    refreshDashboard();
}

// ==========================================
// CHAT-FUNKTIONEN
// ==========================================

function refreshStudentChat() {
    const html = appData.studentChat.map(msg => `
        <div class="chat-message">
            <strong>${msg.user}</strong>
            <p>${msg.msg}</p>
            <small>${msg.time}</small>
            ${can('delete_chat') ? `<button style="margin-top: 4px; background: #ff4757; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 11px;" onclick="deleteStudentMsg(${msg.id})">Löschen</button>` : ''}
        </div>
    `).join('');
    
    const container = document.getElementById('studentMessages');
    container.innerHTML = html;
    container.scrollTop = container.scrollHeight;
}

function sendStudentChat() {
    const input = document.getElementById('studentInput');
    const msg = input.value.trim();
    
    if (!msg) return;
    
    appData.studentChat.push({
        id: Date.now(),
        user: currentUser.name,
        msg,
        time: new Date().toLocaleTimeString()
    });
    
    input.value = '';
    saveData();
    refreshStudentChat();
}

function deleteStudentMsg(id) {
    if (!can('delete_chat')) {
        alert('Keine Berechtigung!');
        return;
    }
    appData.studentChat = appData.studentChat.filter(m => m.id !== id);
    saveData();
    refreshStudentChat();
}

function refreshTeacherChat() {
    const html = appData.teacherChat.map(msg => `
        <div class="chat-message">
            <strong>${msg.user}</strong>
            <p>${msg.msg}</p>
            <small>${msg.time}</small>
            ${can('delete_chat') ? `<button style="margin-top: 4px; background: #ff4757; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 11px;" onclick="deleteTeacherMsg(${msg.id})">Löschen</button>` : ''}
        </div>
    `).join('');
    
    const container = document.getElementById('teacherMessages');
    container.innerHTML = html;
    container.scrollTop = container.scrollHeight;
}

function sendTeacherChat() {
    if (!can('send_teacher_chat')) {
        alert('❌ Du darfst keine Nachrichten im Lehrer-Chat senden!');
        return;
    }
    
    const input = document.getElementById('teacherInput');
    const msg = input.value.trim();
    
    if (!msg) return;
    
    appData.teacherChat.push({
        id: Date.now(),
        user: currentUser.name,
        msg,
        time: new Date().toLocaleTimeString()
    });
    
    input.value = '';
    saveData();
    refreshTeacherChat();
}

function deleteTeacherMsg(id) {
    if (!can('delete_chat')) {
        alert('Keine Berechtigung!');
        return;
    }
    appData.teacherChat = appData.teacherChat.filter(m => m.id !== id);
    saveData();
    refreshTeacherChat();
}

// ==========================================
// NOTIZEN-FUNKTIONEN
// ==========================================

function refreshNotes() {
    const ownerSelect = document.getElementById('noteOwner');
    const noteText = document.getElementById('noteText');

    // if teacher/dev show dropdown
    if (can('view_notes')) {
        ownerSelect.style.display = 'block';
        ownerSelect.innerHTML = appData.users
            .filter(u => u.role === 'student')
            .map(u => `<option value="${u.id}">${u.name}</option>`)
            .join('');
    } else {
        ownerSelect.style.display = 'none';
    }

    // determine selected user id
    const userId = can('view_notes')
        ? parseInt(ownerSelect.value || (appData.users.find(u=>u.role==='student')?.id || currentUser.id))
        : currentUser.id;

    const note = appData.notes.find(n => n.userId === userId);
    noteText.value = note ? note.text : '';
}

function saveNote() {
    const ownerSelect = document.getElementById('noteOwner');
    const noteText = document.getElementById('noteText');

    let userId = currentUser.id;
    if (can('view_notes')) {
        userId = parseInt(ownerSelect.value);
    }

    let note = appData.notes.find(n => n.userId === userId);
    if (note) {
        note.text = noteText.value;
    } else {
        appData.notes.push({ id: Date.now(), userId, text: noteText.value });
    }
    saveData();
    alert('✅ Notiz gespeichert');
}


// ==========================================
// ADMIN-FUNKTIONEN
// ==========================================

function refreshUserList() {
    if (currentUser.role !== 'dev') return;
    
    const html = `
        <table class="table">
            <thead>
                <tr>
                    <th>Benutzername</th>
                    <th>Name</th>
                    <th>Rolle</th>
                    <th>Aktion</th>
                </tr>
            </thead>
            <tbody>
                ${appData.users.map(u => `
                    <tr>
                        <td><strong>${u.username}</strong></td>
                        <td>${u.name}</td>
                        <td>
                            <span class="role-badge">
                                ${u.role === 'student' ? '👨‍🎓 Schüler' : u.role === 'teacher' ? '👨‍🏫 Lehrer' : '🔧 DEV'}
                            </span>
                        </td>
                        <td>
                            <button class="btn-premium btn-small" onclick="deleteUser(${u.id})" style="background: #ff4757; color: white;">Löschen</button>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
    document.getElementById('userList').innerHTML = html;
}

function addUser(e) {
    e.preventDefault();
    
    if (currentUser.role !== 'dev') {
        alert('Keine Berechtigung!');
        return;
    }
    
    const username = document.getElementById('new-user').value.toLowerCase().trim();
    const password = document.getElementById('new-pass').value;
    const role = document.getElementById('new-role').value;
    
    if (appData.users.find(u => u.username === username)) {
        alert('Benutzer existiert bereits!');
        return;
    }
    
    appData.users.push({
        id: Math.max(...appData.users.map(u => u.id)) + 1,
        username,
        password,
        role,
        name: username.charAt(0).toUpperCase() + username.slice(1)
    });
    
    saveData();
    refreshUserList();
    e.target.reset();
    alert('✅ Benutzer erstellt!');
}

function deleteUser(id) {
    if (currentUser.role !== 'dev') {
        alert('Keine Berechtigung!');
        return;
    }
    
    if (id === currentUser.id) {
        alert('Sie können sich nicht selbst löschen!');
        return;
    }
    
    if (confirm('Diesen Benutzer löschen?')) {
        appData.users = appData.users.filter(u => u.id !== id);
        saveData();
        refreshUserList();
    }
}

// ==========================================
// DUNKLER MODUS
// ==========================================

document.getElementById('darkModeBtn').addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    localStorage.setItem('darkMode', document.body.classList.contains('dark-mode'));
});

if (localStorage.getItem('darkMode') === 'true') {
    document.body.classList.add('dark-mode');
}

// ==========================================
// INITIALISIERUNG
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    loadData();
    console.log('🚀 ClassHub - Bereit');
    console.log('Verfügbare Benutzer:', appData.users.length);

    // Test-Login für Debugging
    window.testLogin = (username, password) => {
        console.log('Test-Login:', username, password);
        const user = appData.users.find(u => u.username === username.toLowerCase().trim() && u.password === password);
        console.log('Gefundener User:', user);
        return user;
    };
});