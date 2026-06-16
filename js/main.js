// =============================================
// Fortune Secondary School — Main JavaScript
// Enhanced with Firebase Integration
// =============================================

// ---- Dark Mode Toggle ----
const darkToggle = document.getElementById('darkToggle');
const root = document.documentElement;
let dark = localStorage.getItem('theme') === 'dark';
if (dark) { root.setAttribute('data-theme', 'dark'); darkToggle.textContent = '☀️'; }

darkToggle.addEventListener('click', () => {
  dark = !dark;
  root.setAttribute('data-theme', dark ? 'dark' : 'light');
  darkToggle.textContent = dark ? '☀️' : '🌙';
  localStorage.setItem('theme', dark ? 'dark' : 'light');
});

// ---- Navbar Scroll Effect ----
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 60);
  document.getElementById('scrollTop').classList.toggle('show', window.scrollY > 400);
});

// ---- Mobile Menu ----
const hamburger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobileMenu');
hamburger.addEventListener('click', () => mobileMenu.classList.toggle('open'));

function closeMobile() { mobileMenu.classList.remove('open'); }

// ---- Scroll Reveal (Enhanced) ----
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.1 });

document.querySelectorAll('.reveal, .reveal-left, .reveal-right').forEach(el => observer.observe(el));

// ---- Animated Counters ----
function animateCounter(el) {
  const target = parseInt(el.getAttribute('data-target'));
  if (!target || el.getAttribute('data-prefix') === '') return;
  const duration = 2000;
  const step = target / (duration / 16);
  let current = 0;
  const timer = setInterval(() => {
    current += step;
    if (current >= target) { el.textContent = target + '+'; clearInterval(timer); }
    else { el.textContent = Math.floor(current) + (target < 100 ? '+' : ''); }
  }, 16);
}

const heroSection = document.getElementById('hero');
const heroObserver = new IntersectionObserver((entries) => {
  if (entries[0].isIntersecting) {
    document.querySelectorAll('.stat-num[data-target]').forEach(el => {
      if (!el.getAttribute('data-prefix') === '') return;
      animateCounter(el);
    });
    heroObserver.disconnect();
  }
}, { threshold: 0.4 });
heroObserver.observe(heroSection);

setTimeout(() => {
  document.querySelectorAll('.stat-num[data-target]').forEach(animateCounter);
}, 800);

// ---- Gallery Filter ----
function filterGallery(cat, btn) {
  document.querySelectorAll('.g-tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('.gallery-item').forEach(item => {
    if (cat === 'all' || item.dataset.cat === cat) {
      item.style.display = 'flex';
      item.style.animation = 'fadeIn 0.4s ease';
    } else {
      item.style.display = 'none';
    }
  });
}

// ---- Lightbox ----
function openLightbox(el) {
  const img = el.getAttribute('data-img');
  const caption = el.querySelector('.gallery-overlay span')?.textContent || '';
  const lbImg = document.getElementById('lbImg');
  const lbCap = document.getElementById('lbCaption');
  if (img) { lbImg.src = img; lbImg.style.display = 'block'; }
  else { lbImg.style.display = 'none'; }
  if (lbCap) lbCap.textContent = caption;
  document.getElementById('lightbox').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}
function closeLightbox() {
  document.getElementById('lightbox').classList.add('hidden');
  document.body.style.overflow = '';
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLightbox(); });

// ---- Helper ----
function escHtml(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// =============================================
// FIREBASE INTEGRATION
// =============================================

window.addEventListener('load', () => {
  if (typeof firebase === 'undefined') return;
  try {
    initFirebaseFeatures();
  } catch (e) {
    console.warn('Firebase features unavailable:', e.message);
  }
});

function initFirebaseFeatures() {
  trackPageVisit();
  loadAnnouncementsFromFirebase();
  loadTestimonialsFromFirebase();
  loadGalleryFromFirebase();
}

// ---- Visitor Counter ----
function trackPageVisit() {
  try {
    db.collection('analytics').doc('visitors').get().then(snap => {
      if (snap.exists) {
        db.collection('analytics').doc('visitors').update({
          count: firebase.firestore.FieldValue.increment(1)
        });
      } else {
        db.collection('analytics').doc('visitors').set({ count: 1 });
      }
    }).catch(() => { });
  } catch (e) { }
}

// ---- Load Announcements from Firestore ----
function loadAnnouncementsFromFirebase() {
  const annGrid = document.getElementById('annGrid');
  if (!annGrid) return;

  db.collection('announcements').orderBy('date', 'desc')
    .onSnapshot(snap => {
      if (snap.empty) return; // Keep static defaults
      const now = Date.now();
      const valid = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(a => !a.expiry || new Date(a.expiry).getTime() > now);
      if (valid.length === 0) return;

      annGrid.innerHTML = valid.map(a => {
        const dateObj = a.date && a.date.toDate ? a.date.toDate() : new Date(a.date || Date.now());
        const dateStr = dateObj.toLocaleDateString('en-UG', { year: 'numeric', month: 'long' });
        const badge = a.urgent ? '🔴 URGENT' : '📢 ' + (a.type || 'INFO');
        const urgent = a.urgent ? 'urgent' : '';
        return `
          <div class="ann-card ${urgent} reveal">
            <div class="ann-header">
              <span class="ann-badge">${badge}</span>
              <span class="ann-date">${dateStr}</span>
            </div>
            <h3>${escHtml(a.title)}</h3>
            <p>${escHtml(a.body)}</p>
          </div>
        `;
      }).join('');
      annGrid.querySelectorAll('.reveal').forEach(el => observer.observe(el));
    }, () => {
      // Fallback: try localStorage
      loadPublicAnnouncementsLegacy();
    });
}

// ---- Load Testimonials from Firestore ----
function loadTestimonialsFromFirebase() {
  const grid = document.getElementById('testimonialsGrid');
  if (!grid) return;

  db.collection('testimonials').orderBy('createdAt', 'desc')
    .onSnapshot(snap => {
      const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      if (items.length === 0) {
        grid.innerHTML = '<div style="text-align:center;color:rgba(255,255,255,0.5);padding:40px">No testimonials yet.</div>';
        return;
      }
      grid.innerHTML = items.map((t, i) => {
        const stars = '★'.repeat(t.rating || 5);
        const initial = (t.name || '?')[0].toUpperCase();
        const delay = (i % 4) * 0.1;
        const roleColors = { Student: '#d4af37', Parent: '#10b981', Alumni: '#3b82f6' };
        const roleColor = roleColors[t.role] || '#d4af37';
        return `
          <div class="testimonial-card reveal" style="animation-delay:${delay}s">
            <div class="test-quote-icon">"</div>
            <p class="test-quote">${escHtml(t.quote)}</p>
            <div class="test-stars" style="color:${roleColor}">${stars}</div>
            <div class="test-author">
              <div class="test-avatar-pub">${initial}</div>
              <div class="test-author-info">
                <div class="test-name">${escHtml(t.name)}</div>
                <div class="test-role" style="color:${roleColor}">${escHtml(t.role)}${t.classYear ? ' · ' + escHtml(t.classYear) : ''}</div>
              </div>
            </div>
          </div>
        `;
      }).join('');
      grid.querySelectorAll('.reveal').forEach(el => observer.observe(el));
    }, () => {
      // Firestore error: show static fallback
      renderStaticTestimonials();
    });
}

// ---- Static Testimonial Fallback ----
function renderStaticTestimonials() {
  const grid = document.getElementById('testimonialsGrid');
  if (!grid) return;
  const items = [
    { name: 'Lwande Daysray', role: 'Student', classYear: 'S.4', quote: 'Fortune Secondary School gave me the confidence to dream big. The teachers are dedicated and always ready to help.', rating: 5 },
    { name: 'Sikukulevi', role: 'Student', classYear: 'S.5', quote: 'The learning environment is incredible. I love how the school balances academics and character development.', rating: 5 },
    { name: 'Hitota Shakur', role: 'Student', classYear: 'S.3', quote: 'I have grown so much since joining Fortune SS. The sports and debate clubs shaped who I am today.', rating: 5 },
    { name: 'Jaziru Jovan', role: 'Student', classYear: 'S.6', quote: 'The A-Level program here is exceptional. My teachers push me to achieve beyond what I thought possible.', rating: 5 },
    { name: 'Mrs. Nalwoga Sarah', role: 'Parent', classYear: 'Parent of S.4 student', quote: 'My child has transformed completely since joining Fortune Secondary School. The standards are outstanding.', rating: 5 },
    { name: 'Mr. Okello Robert', role: 'Parent', classYear: 'Parent of S.2 student', quote: 'The school communicates well with parents and genuinely cares about each student\'s wellbeing.', rating: 5 },
    { name: 'Madam Apio Grace', role: 'Parent', classYear: 'Parent of S.6 student', quote: 'Fortune SS prepared my daughter for university better than any other school could have. Highly recommended!', rating: 5 },
  ];
  const roleColors = { Student: '#d4af37', Parent: '#10b981', Alumni: '#3b82f6' };
  grid.innerHTML = items.map((t, i) => {
    const stars = '★'.repeat(t.rating || 5);
    const initial = t.name[0].toUpperCase();
    const roleColor = roleColors[t.role] || '#d4af37';
    const delay = (i % 4) * 0.12;
    return `
      <div class="testimonial-card reveal" style="animation-delay:${delay}s">
        <div class="test-quote-icon">"</div>
        <p class="test-quote">${escHtml(t.quote)}</p>
        <div class="test-stars" style="color:${roleColor}">${stars}</div>
        <div class="test-author">
          <div class="test-avatar-pub">${initial}</div>
          <div class="test-author-info">
            <div class="test-name">${escHtml(t.name)}</div>
            <div class="test-role" style="color:${roleColor}">${escHtml(t.role)} · ${escHtml(t.classYear)}</div>
          </div>
        </div>
      </div>
    `;
  }).join('');
  grid.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}

// ---- Load Gallery from Firestore ----
function loadGalleryFromFirebase() {
  const grid = document.getElementById('galleryGrid');
  if (!grid) return;

  db.collection('gallery').orderBy('uploadedAt', 'desc')
    .onSnapshot(snap => {
      if (snap.empty) return; // Keep static items

      const staticItems = [...grid.querySelectorAll('.gallery-item[data-img]')];
      const firestoreHTML = snap.docs.map(d => {
        const g = d.data();
        return `
          <div class="gallery-item" data-cat="${escHtml(g.category || 'campus')}" data-img="${escHtml(g.url)}" onclick="openLightbox(this)">
            <img src="${escHtml(g.url)}" alt="${escHtml(g.caption)}" loading="lazy" />
            <div class="gallery-overlay"><span>${escHtml(g.caption)}</span></div>
          </div>
        `;
      }).join('');

      // Append Firebase images after static ones
      const existingStatic = grid.innerHTML;
      const staticWithFirebase = existingStatic.replace(/<!-- firebase-gallery -->/g, '') + firestoreHTML;
      // Only add new items not already shown
      const existingUrls = [...grid.querySelectorAll('[data-img]')].map(el => el.dataset.img);
      const newItems = snap.docs.filter(d => !existingUrls.includes(d.data().url));
      newItems.forEach(d => {
        const g = d.data();
        const div = document.createElement('div');
        div.className = 'gallery-item';
        div.dataset.cat = g.category || 'campus';
        div.dataset.img = g.url;
        div.onclick = function () { openLightbox(this); };
        div.innerHTML = `<img src="${escHtml(g.url)}" alt="${escHtml(g.caption)}" loading="lazy" /><div class="gallery-overlay"><span>${escHtml(g.caption)}</span></div>`;
        grid.appendChild(div);
      });
    }, () => { });
}

// ---- Feedback Form (Firebase + mailto fallback) ----
function submitFeedback(e) {
  e.preventDefault();
  const form = e.target;
  const name = document.getElementById('fb-name').value;
  const email = document.getElementById('fb-email').value;
  const phone = document.getElementById('fb-phone').value;
  const student = document.getElementById('fb-student').value;
  const cls = document.getElementById('fb-class').value;
  const rating = document.querySelector('input[name="rating"]:checked');
  const msg = document.getElementById('fb-msg').value;

  // Honeypot check
  if (document.getElementById('fb-hp').value) return; 

  // Rate limit check (60s)
  if (!checkRateLimit('feedback')) {
    alert('⚠️ Please wait a moment before sending another message.');
    return;
  }

  // Save to Firestore
  if (typeof db !== 'undefined') {
    db.collection('messages').add({
      name, email, phone, student,
      class: cls,
      rating: rating ? rating.value : null,
      message: msg,
      type: 'feedback',
      timestamp: firebase.firestore.FieldValue.serverTimestamp()
    }).catch(() => { });
  }

  // Send directly to email via FormSubmit AJAX
  fetch('https://formsubmit.co/ajax/sikukulevi69@gmail.com', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify({
      _subject: 'New Feedback – Fortune SS',
      Name: name, Email: email, Phone: phone, Student: student, Class: cls, 
      Rating: rating ? rating.value + '/5' : 'N/A', Message: msg
    })
  }).catch(err => console.error(err));

  document.getElementById('feedbackSuccess').classList.add('show');
  form.reset();
  setTimeout(() => document.getElementById('feedbackSuccess').classList.remove('show'), 5000);
}

// ---- Appointment Form (Firebase + mailto fallback) ----
function submitAppointment(e) {
  e.preventDefault();
  const form = e.target;
  const name = document.getElementById('ap-name').value;
  const email = document.getElementById('ap-email').value;
  const phone = document.getElementById('ap-phone').value;
  const date = document.getElementById('ap-date').value;
  const reason = document.getElementById('ap-reason').value;
  const notes = document.getElementById('ap-notes').value;

  // Honeypot check
  if (document.getElementById('ap-hp').value) return;

  // Rate limit check (60s)
  if (!checkRateLimit('appointment')) {
    alert('⚠️ Please wait a moment before requesting another appointment.');
    return;
  }

  // Save to Firestore
  if (typeof db !== 'undefined') {
    db.collection('appointments').add({
      name, email, phone,
      preferredDate: date,
      reason, notes,
      timestamp: firebase.firestore.FieldValue.serverTimestamp()
    }).catch(() => { });
  }

  // Send directly to email via FormSubmit AJAX
  fetch('https://formsubmit.co/ajax/sikukulevi69@gmail.com', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify({
      _subject: 'New Appointment Request – Fortune SS',
      Name: name, Email: email, Phone: phone, Date: date, Reason: reason, Notes: notes
    })
  }).catch(err => console.error(err));

  document.getElementById('appointmentSuccess').classList.add('show');
  form.reset();
  setTimeout(() => document.getElementById('appointmentSuccess').classList.remove('show'), 5000);
}

// ---- Newsletter ----
function subscribeNewsletter(e) {
  e.preventDefault();
  const email = document.getElementById('nlEmail').value;

  // Honeypot check
  if (document.getElementById('nl-hp').value) return;

  // Rate limit check (60s)
  if (!checkRateLimit('newsletter')) return;
  if (typeof db !== 'undefined') {
    db.collection('newsletter').add({ email, timestamp: firebase.firestore.FieldValue.serverTimestamp() }).catch(() => { });
  }
  fetch('https://formsubmit.co/ajax/sikukulevi69@gmail.com', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify({
      _subject: 'New Newsletter Subscription – Fortune SS',
      Email: email
    })
  }).catch(err => console.error(err));
  
  document.getElementById('nlSuccess').style.display = 'block';
  document.getElementById('nlEmail').value = '';
  setTimeout(() => { document.getElementById('nlSuccess').style.display = 'none'; }, 4000);
}

// ---- Form Security Helpers ----
function checkRateLimit(type) {
  const last = localStorage.getItem('fsn_last_' + type);
  const now = Date.now();
  if (last && now - last < 60000) return false;
  localStorage.setItem('fsn_last_' + type, now);
  return true;
}

// ---- Legacy localStorage fallback for announcements ----
function loadPublicAnnouncementsLegacy() {
  const annGrid = document.getElementById('annGrid');
  if (!annGrid) return;
  const stored = JSON.parse(localStorage.getItem('fsn_announcements') || '[]');
  if (stored.length === 0) return;
  const now = Date.now();
  const valid = stored.filter(a => !a.expiry || new Date(a.expiry).getTime() > now);
  if (valid.length === 0) return;
  annGrid.innerHTML = valid.map(a => `
    <div class="ann-card ${a.urgent ? 'urgent' : ''} reveal">
      <div class="ann-header">
        <span class="ann-badge">${a.urgent ? '🔴 URGENT' : '📢 ' + (a.type || 'INFO')}</span>
        <span class="ann-date">${new Date(a.date).toLocaleDateString('en-UG', { year: 'numeric', month: 'long' })}</span>
      </div>
      <h3>${escHtml(a.title)}</h3>
      <p>${escHtml(a.body)}</p>
    </div>
  `).join('');
  annGrid.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}

// Trigger static testimonials immediately as fallback (Firebase will override)
document.addEventListener('DOMContentLoaded', () => {
  // Show static testimonials immediately, Firebase will replace or keep same
  renderStaticTestimonials();
});
