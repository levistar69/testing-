# Fortune Secondary School Namayingo

Welcome to the official web repository for **Fortune Secondary School Namayingo**. This repository contains the source code for the public-facing website and the secure admin dashboard.

## 🌟 Project Overview
Fortune Secondary School Namayingo's website is a modern, responsive, and performance-optimized static site featuring a dynamic visual design. It serves as the primary digital footprint for the school, providing students, parents, and the community with vital information, updates, and secure communication channels.

## 🚀 Features
- **Responsive Design:** Optimized for mobile, tablet, and desktop viewing.
- **Premium Aesthetics:** Features a sleek dark/light mode toggle, dynamic gradients, and modern glassmorphism UI elements.
- **Admin Dashboard (`admin.html`):** A secure, tabbed Interface designed for managing:
  - Analytics (visitors, messages)
  - Announcements
  - Testimonials
  - Gallery Images
  - Staff Profiles
- **Asynchronous Form Handling:** All public forms (contact, feedback, newsletter) submit silently and securely using FormSubmit AJAX, feeding directly into the administrative inbox.
- **Firebase Integration:** Supports future-proof scaling using Firebase Firestore for real-time data syncing.

## 📂 Project Structure
```text
/
├── index.html        # Main public-facing website
├── admin.html        # Secure admin dashboard for managing content
├── css/              # Stylesheets
│   ├── style.css     # Main website CSS (variables, layouts, animations)
│   └── admin.css     # Admin dashboard CSS
├── js/               # JavaScript files
│   ├── main.js       # Main website interactivity and Firebase hooks
│   ├── admin.js      # Admin dashboard logic
│   └── firebase-config.js # Firebase initialization (add your keys here)
└── images/           # Assets (staff, gallery, structural images)
```

## 🛠️ Tech Stack
- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Backend/Database:** Firebase (Firestore / Storage)
- **Forms/Email:** FormSubmit (AJAX implementation)

## 💻 Local Development
1. Clone the repository: `git clone https://github.com/your-username/fortune-ss.git`
2. Navigate to the folder: `cd fortune-ss`
3. Serve the directory locally (e.g. using VS Code Live Server or Python `python -m http.server 8000`).

## 🔑 Firebase Setup (Environment)
To activate dynamic content loading, update `js/firebase-config.js` with your Firebase project credentials.

---
*Motto: "Now or Never" | Established: 2014*
