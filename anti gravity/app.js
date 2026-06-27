/* ==========================================================================
   LearnHub LMS - Core JavaScript Logic & Single Page Application Controller
   ========================================================================== */

// --- Global Application State ---
const state = {
  currentRole: 'guest', // guest | student | instructor | admin
  currentUser: null,
  isDarkMode: false,
  activePage: 'home',
  activeCategory: 'all',
  searchQuery: '',
  
  // Data State (retains changes in memory during the session)
  courses: [
    { id: 1, title: 'Python Programming', instructor: 'Dr. Sarah Connor', category: 'programming', duration: '8 Weeks', rating: 4.8, progress: 65, image: 'python image.png', enrolled: true },
    { id: 2, title: 'Java Programming', instructor: 'Prof. James Gosling', category: 'programming', duration: '10 Weeks', rating: 4.7, progress: 40, image: 'java image.jpg', enrolled: true },
    { id: 3, title: 'Web Development', instructor: 'John Resig', category: 'web', duration: '12 Weeks', rating: 4.9, progress: 90, image: 'web image.avif', enrolled: true },
    { id: 4, title: 'Artificial Intelligence', instructor: 'Dr. Yann LeCun', category: 'ai', duration: '10 Weeks', rating: 4.9, progress: 0, image: 'ai image.jpg', enrolled: false },
    { id: 5, title: 'Machine Learning', instructor: 'Andrew Ng', category: 'ai', duration: '12 Weeks', rating: 4.9, progress: 0, image: 'ml image.jpg', enrolled: false },
    { id: 6, title: 'Data Structures', instructor: 'Donald Knuth', category: 'programming', duration: '8 Weeks', rating: 4.6, progress: 15, image: 'ds image.jpg', enrolled: true },
    { id: 7, title: 'Cloud Computing', instructor: 'Dr. Werner Vogels', category: 'web', duration: '8 Weeks', rating: 4.5, progress: 0, image: 'cc image.jpg', enrolled: false },
    { id: 8, title: 'Cyber Security', instructor: 'Kevin Mitnick', category: 'security', duration: '6 Weeks', rating: 4.8, progress: 0, image: 'cs images.jpg', enrolled: false },
    { id: 9, title: 'Database Management', instructor: 'Edgar Codd', category: 'programming', duration: '8 Weeks', rating: 4.4, progress: 0, image: 'ds image.jpg', enrolled: false },
    { id: 10, title: 'UI/UX Design', instructor: 'Don Norman', category: 'design', duration: '6 Weeks', rating: 4.7, progress: 0, image: 'ui image.jpg', enrolled: false }
  ],
  
  assignments: [
    { id: 1, title: 'Control Structures in Python', subject: 'Python Programming', dueDate: '2026-06-25', status: 'Pending', marks: '100', file: null },
    { id: 2, title: 'Java Classes and Objects', subject: 'Java Programming', dueDate: '2026-06-28', status: 'Submitted', marks: '92/100', file: 'Main.java' },
    { id: 3, title: 'Responsive CSS Grid Layout', subject: 'Web Development', dueDate: '2026-06-22', status: 'Submitted', marks: '98/100', file: 'index.html' },
    { id: 4, title: 'Neural Networks Basics', subject: 'Artificial Intelligence', dueDate: '2026-07-05', status: 'Pending', marks: '100', file: null }
  ],
  
  quizzes: [
    { id: 1, name: 'Python Basics Quiz', questions: 10, timeLimit: '15 Mins', difficulty: 'Easy', status: 'Not Started', score: null },
    { id: 2, name: 'Java OOP Concepts', questions: 15, timeLimit: '20 Mins', difficulty: 'Medium', status: 'Completed', score: '85%' },
    { id: 3, name: 'CSS Flexbox & Grid Master', questions: 12, timeLimit: '10 Mins', difficulty: 'Medium', status: 'Not Started', score: null },
    { id: 4, name: 'Data Structures Tree Operations', questions: 8, timeLimit: '15 Mins', difficulty: 'Hard', status: 'Not Started', score: null }
  ],

  results: [
    { exam: 'Mid-Term Evaluation', course: 'Web Development', grade: 'A+', marks: '95/100', status: 'Pass' },
    { exam: 'Assignment Packet 1', course: 'Python Programming', grade: 'B', marks: '82/100', status: 'Pass' },
    { exam: 'Quiz 1: Classes & OOP', course: 'Java Programming', grade: 'A', marks: '88/100', status: 'Pass' },
    { exam: 'Practical Exam 1', course: 'Data Structures', grade: 'C+', marks: '72/100', status: 'Pass' }
  ],

  forumPosts: [
    { id: 1, author: 'Alice Johnson', avatar: 'AJ', text: 'Stuck on CSS grid overlay issue. Anyone else having issues with backdrop-filter inside container divs?', comments: ['Try setting position: relative to the container card.', 'Make sure you are targeting elements with a translucent background overlay (rgba).'] },
    { id: 2, author: 'Prof. Gosling', avatar: 'JG', text: 'Important: The Java OOP assignments must strictly compile using JDK 17+. Standard libraries only.', comments: ['Thank you Professor. Understood.', 'Will the grading system run automated tests?'] }
  ],

  notifications: [
    { id: 1, title: 'New assignment posted in Python Programming.', time: '2 hours ago', icon: 'file-text' },
    { id: 2, title: 'Quiz 2 is now available to attempt.', time: '5 hours ago', icon: 'award' },
    { id: 3, title: 'Instructor graded your CSS Grid project.', time: '1 day ago', icon: 'check-circle' }
  ],

  events: [
    { date: '2026-06-22', title: 'Web Development Submission' },
    { date: '2026-06-25', title: 'Python Control structures due' },
    { date: '2026-06-28', title: 'Java OOP Quiz deadline' }
  ]
};

// Active Quiz Execution Variables
let quizTimerInterval = null;
let quizTimeRemaining = 0;
let quizQuestions = [];
let quizCurrentIndex = 0;
let quizAnswers = [];

// Chart References to clean up and avoid overlap memory leaks
let charts = {};




// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  // Hide Loader after a slight delay for premium experience
  setTimeout(() => {
    const loader = document.getElementById('loading-screen');
    loader.style.opacity = '0';
    loader.style.visibility = 'hidden';
  }, 1000);

  // Set initial route based on hash
  handleRoute();
  window.addEventListener('hashchange', handleRoute);

  // Global Event Listeners
  setupGlobalEvents();
  
  // Initialize lucide icons at load
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }

  // Initialize PixelSnow on the home section background
  initPixelSnow();

  // Initialize SideRays on the courses section background
  initSideRays();
});

// --- PixelSnow Home Background ---
let pixelSnowInstance = null;

function initPixelSnow() {
  if (typeof PixelSnow === 'undefined' || typeof THREE === 'undefined') return;
  const container = document.getElementById('pixel-snow-bg');
  if (!container) return;
  // Destroy existing instance if any
  if (pixelSnowInstance) {
    pixelSnowInstance.destroy();
    pixelSnowInstance = null;
  }
  pixelSnowInstance = new PixelSnow(container, {
    color: '#ffffff',       // pure white — vivid against black background
    flakeSize: 0.01,
    minFlakeSize: 1.25,
    pixelResolution: 220,
    speed: 0.9,
    depthFade: 10,
    farPlane: 20,
    brightness: 1.1,
    gamma: 0.4545,
    density: 0.28,
    variant: 'round',
    direction: 130
  });
}


// --- SideRays Courses Background ---
let sideRaysInstance = null;

function initSideRays() {
  if (typeof SideRays === 'undefined') return;
  const container = document.getElementById('side-rays-bg');
  if (!container) return;
  if (sideRaysInstance) {
    sideRaysInstance.destroy();
    sideRaysInstance = null;
  }
  sideRaysInstance = new SideRays(container, {
    speed:      1.8,
    rayColor1:  '#6366f1',   // indigo — matches site primary
    rayColor2:  '#a855f7',   // purple — matches site secondary
    intensity:  1.8,
    spread:     2.2,
    origin:     'top-right',
    tilt:       -10,
    saturation: 1.4,
    blend:      0.6,
    falloff:    1.5,
    opacity:    0.55         // subtle — lets card content stay readable
  });
}

// --- SPA Router ---
function handleRoute() {
  const rawHash = window.location.hash || '#home';
  const cleanHash = rawHash.replace('#', '');
  
  // Split query params or path segments if any
  const parts = cleanHash.split('/');
  const route = parts[0];
  const subRoute = parts[1] || null;
  
  state.activePage = route;
  
  // Close any open dropdowns on page navigate
  closeAllDropdowns();

  // Hide all views
  const sections = document.querySelectorAll('.page-section');
  sections.forEach(sec => sec.classList.remove('active'));

  // Update navbar items active highlight
  const navItems = document.querySelectorAll('.nav-item');
  navItems.forEach(item => {
    const itemHash = item.getAttribute('href');
    if (itemHash === rawHash) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });

  // Check role dashboard routing constraints
  let targetSection = document.getElementById(`${route}-section`);
  if (!targetSection) {
    // Fallback if section doesn't exist
    targetSection = document.getElementById('home-section');
    state.activePage = 'home';
    window.location.hash = '#home';
  }

  // Activate Sidebar only when user is inside dashboards or courses context and logged in
  const sidebar = document.getElementById('dashboard-sidebar');
  if (sidebar) {
    if (state.currentRole !== 'guest' && (route.includes('dashboard') || route === 'courses' || route === 'assignments' || route === 'quizzes' || route === 'results' || route === 'analytics')) {
      sidebar.classList.add('active');
      setupSidebarMenu();
    } else {
      sidebar.classList.remove('active');
    }
  }

  // Display the target section
  targetSection.classList.add('active');

  // Trigger special renderer blocks for dynamic pages
  triggerSectionRender(route, subRoute);
  
  // Re-run lucide icons parsing to capture newly generated content
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }

  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// --- Dynamic Sidebar Links based on role ---
function setupSidebarMenu() {
  const menuContainer = document.getElementById('sidebar-menu-links');
  if (!menuContainer) return;

  const role = state.currentRole;
  let links = [];

  if (role === 'student') {
    links = [
      { name: 'Dashboard', hash: '#student-dashboard', icon: 'layout' },
      { name: 'Courses', hash: '#courses', icon: 'book-open' },
      { name: 'Assignments', hash: '#assignments', icon: 'file-text' },
      { name: 'Quizzes', hash: '#quizzes', icon: 'award' },
      { name: 'Results', hash: '#results', icon: 'trending-up' },
      { name: 'Analytics', hash: '#analytics', icon: 'bar-chart-2' }
    ];
  } else if (role === 'instructor') {
    links = [
      { name: 'Dashboard', hash: '#instructor-dashboard', icon: 'monitor' },
      { name: 'Courses', hash: '#courses', icon: 'book' },
      { name: 'Assignments', hash: '#assignments', icon: 'edit-3' },
      { name: 'Quizzes', hash: '#quizzes', icon: 'check-square' }
    ];
  } else if (role === 'admin') {
    links = [
      { name: 'Dashboard', hash: '#admin-dashboard', icon: 'settings' },
      { name: 'Courses', hash: '#courses', icon: 'layers' }
    ];
  }

  menuContainer.innerHTML = links.map(link => `
    <li>
      <a href="${link.hash}" class="sidebar-link ${window.location.hash === link.hash ? 'active' : ''}">
        <i data-lucide="${link.icon}"></i>
        <span>${link.name}</span>
      </a>
    </li>
  `).join('');
}

// --- Dynamic Section Renderers ---
function triggerSectionRender(route, subRoute) {
  switch (route) {
    case 'home':
      renderHomeStats();
      renderTestimonials();
      renderFAQ();
      break;
    case 'courses':
      renderCourses();
      break;
    case 'assignments':
      renderAssignments();
      break;
    case 'quizzes':
      if (subRoute === 'play') {
        renderQuizPlayer();
      } else {
        renderQuizzes();
      }
      break;
    case 'results':
      renderResults();
      break;
    case 'analytics':
      renderAnalyticsCharts();
      break;
    case 'student-dashboard':
      renderStudentDashboard();
      break;
    case 'instructor-dashboard':
      renderInstructorDashboard();
      break;
    case 'admin-dashboard':
      renderAdminDashboard();
      break;
    case 'forum':
      renderForum();
      break;
  }
}

// --- Setup Global App Events ---
function setupGlobalEvents() {
  // Mobile Hamburger Toggle
  const menuToggle = document.getElementById('menu-toggle');
  const navMenu = document.getElementById('nav-menu');
  if (menuToggle && navMenu) {
    menuToggle.addEventListener('click', () => {
      navMenu.style.display = navMenu.style.display === 'flex' ? 'none' : 'flex';
      navMenu.style.flexDirection = 'column';
    });
  }

  // Theme Switcher (Light / Dark Mode)
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      state.isDarkMode = !state.isDarkMode;
      document.body.setAttribute('data-theme', state.isDarkMode ? 'dark' : 'light');
      themeToggle.innerHTML = state.isDarkMode ? '<i data-lucide="sun"></i>' : '<i data-lucide="moon"></i>';
      if (typeof lucide !== 'undefined') lucide.createIcons();
      
      // Update charts to reflect theme styling changes
      if (Object.keys(charts).length > 0) {
        destroyCharts();
        renderAnalyticsCharts();
        renderStudentDashboard();
        renderInstructorDashboard();
        renderAdminDashboard();
      }
    });
  }

  // Dropdowns (Notifications & Profile Pane)
  const notificationBtn = document.getElementById('notification-btn');
  const notificationDropdown = document.getElementById('notification-dropdown');
  const profileMenuBtn = document.getElementById('profile-menu-btn');
  const profileDropdown = document.getElementById('profile-dropdown');

  if (notificationBtn && notificationDropdown) {
    notificationBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeAllDropdowns(notificationDropdown);
      notificationDropdown.classList.toggle('active');
      renderNotifications();
    });
  }

  if (profileMenuBtn && profileDropdown) {
    profileMenuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeAllDropdowns(profileDropdown);
      profileDropdown.classList.toggle('active');
    });
  }

  document.addEventListener('click', () => {
    closeAllDropdowns();
  });

  // Login & Registration Event Intercepts
  setupAuthForms();
}

function closeAllDropdowns(exceptElement) {
  const dropdowns = document.querySelectorAll('.dropdown-pane');
  dropdowns.forEach(dp => {
    if (dp !== exceptElement) {
      dp.classList.remove('active');
    }
  });
}

// --- Profile & Authentication Controllers ---
function setupAuthForms() {
  const forms = [
    { id: 'student-login-form', role: 'student', user: { name: 'Alex Mercer', role: 'Student' } },
    { id: 'instructor-login-form', role: 'instructor', user: { name: 'Dr. Sarah Connor', role: 'Instructor' } },
    { id: 'admin-login-form', role: 'admin', user: { name: 'Sys Admin', role: 'Admin' } },
    { id: 'register-form', role: 'student', user: { name: 'New Student', role: 'Student' } }
  ];

  forms.forEach(formSetup => {
    const form = document.getElementById(formSetup.id);
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        // Populate current session state
        state.currentRole = formSetup.role;
        state.currentUser = formSetup.user;

        // Visual login success notification simulation
        showSystemToast(`Successfully logged in as ${formSetup.user.name}`);

        // Update Navbar Elements
        updateNavbarSession();
        
        // Route to dashboard
        window.location.hash = `#${formSetup.role}-dashboard`;
      });
    }
  });
}

function updateNavbarSession() {
  const guestActions = document.getElementById('nav-guest-actions');
  const userActions = document.getElementById('nav-user-actions');
  const navItems = document.getElementById('nav-menu-links');

  if (state.currentRole !== 'guest') {
    if (guestActions) guestActions.style.display = 'none';
    if (userActions) userActions.style.display = 'flex';
    
    // Update User Profile Bubble Details
    const nameEl = document.getElementById('user-profile-display-name');
    const roleEl = document.getElementById('user-profile-display-role');
    const avatarEl = document.getElementById('user-profile-avatar-char');
    
    if (nameEl) nameEl.textContent = state.currentUser.name;
    if (roleEl) roleEl.textContent = state.currentUser.role;
    if (avatarEl) avatarEl.textContent = state.currentUser.name.split(' ').map(n=>n[0]).join('');

    // Dynamic Navigation links
    if (navItems) {
      navItems.innerHTML = `
        <li><a href="#home" class="nav-item">Home</a></li>
        <li><a href="#courses" class="nav-item">Courses</a></li>
        <li><a href="#${state.currentRole}-dashboard" class="nav-item">Dashboard</a></li>
        <li><a href="#forum" class="nav-item">Forum</a></li>
      `;
    }
  } else {
    if (guestActions) guestActions.style.display = 'flex';
    if (userActions) userActions.style.display = 'none';
    if (navItems) {
      navItems.innerHTML = `
        <li><a href="#home" class="nav-item">Home</a></li>
        <li><a href="#courses" class="nav-item">Courses</a></li>
        <li><a href="#about" class="nav-item">About</a></li>
        <li><a href="#contact" class="nav-item">Contact</a></li>
      `;
    }
  }
  
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// Logout session
window.logoutUser = function() {
  state.currentRole = 'guest';
  state.currentUser = null;
  showSystemToast("Logged out successfully");
  updateNavbarSession();
  window.location.hash = '#home';
};

// Global Toast Notifications
function showSystemToast(msg, type = 'success') {
  let container = document.getElementById('system-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'system-toast-container';
    container.style.position = 'fixed';
    container.style.bottom = '24px';
    container.style.right = '24px';
    container.style.zIndex = '1000';
    container.style.display = 'flex';
    container.style.flexDirection = 'column';
    container.style.gap = '8px';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = 'glass-card animate-fade-in-up';
  toast.style.padding = '12px 20px';
  toast.style.borderLeft = `5px solid ${type === 'success' ? 'var(--success)' : 'var(--danger)'}`;
  toast.style.display = 'flex';
  toast.style.alignItems = 'center';
  toast.style.gap = '10px';
  toast.style.fontSize = '0.9rem';
  toast.style.fontWeight = '500';
  toast.style.boxShadow = 'var(--shadow-md)';
  
  const icon = type === 'success' ? 'check-circle' : 'alert-circle';
  toast.innerHTML = `<i data-lucide="${icon}"></i> <span>${msg}</span>`;
  container.appendChild(toast);
  
  if (typeof lucide !== 'undefined') lucide.createIcons();

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    toast.style.transition = 'all 0.4s ease';
    setTimeout(() => toast.remove(), 400);
  }, 3500);
}

// --- Home Page Section Rendering ---
function renderHomeStats() {
  const container = document.getElementById('home-stats-row');
  if (!container) return;

  const stats = [
    { number: '5000+', label: 'Active Students', icon: 'users' },
    { number: '250+', label: 'Premium Courses', icon: 'book-open' },
    { number: '150+', label: 'Expert Faculty', icon: 'award' },
    { number: '95%', label: 'Placement Success Rate', icon: 'trending-up' }
  ];

  container.innerHTML = stats.map(st => `
    <div class="glass-card stat-item">
      <div class="stat-icon">
        <i data-lucide="${st.icon}"></i>
      </div>
      <div class="stat-details">
        <span class="stat-number">${st.number}</span>
        <span class="stat-label">${st.label}</span>
      </div>
    </div>
  `).join('');
}

function renderTestimonials() {
  const container = document.getElementById('testimonials-row');
  if (!container) return;

  const list = [
    { name: 'Sarah Miller', role: 'Software Engineer at Google', quote: 'LearnHub completely reformed the way I managed my engineering coursework. The courses are rich and quizzes are truly interactive!', avatar: 'SM' },
    { name: 'David Carter', role: 'LMS Admin at Tech Institute', quote: 'The detailed statistics engine and admin dashboard provides exactly what we need to monitor learning gaps in our college.', avatar: 'DC' }
  ];

  container.innerHTML = list.map(item => `
    <div class="glass-card" style="padding: 24px; display: flex; flex-direction: column; gap: 16px;">
      <div style="font-size: 2.5rem; line-height: 1; color: var(--primary); opacity: 0.3;">“</div>
      <p style="font-style: italic; color: var(--text-secondary); line-height: 1.6;">${item.quote}</p>
      <div style="display: flex; align-items: center; gap: 12px; margin-top: auto;">
        <div style="width: 40px; height: 40px; border-radius: 50%; background: linear-gradient(135deg, var(--primary), var(--secondary)); display: flex; align-items: center; justify-content: center; color: white; font-weight: bold;">${item.avatar}</div>
        <div>
          <h4 style="font-size: 0.95rem;">${item.name}</h4>
          <span style="font-size: 0.75rem; color: var(--text-muted);">${item.role}</span>
        </div>
      </div>
    </div>
  `).join('');
}

function renderFAQ() {
  const container = document.getElementById('faq-accordion-box');
  if (!container) return;

  const faqs = [
    { q: 'Is this system suitable for engineering colleges?', a: 'Yes! LearnHub LMS provides specialized dashboards for students, instructors, and admins to manage coursework, assignments, analytics, and grading modules.' },
    { q: 'Can instructors customize assignments and quizzes?', a: 'Absolutely. Instructors can use their dashboard to create quizzes, post new assignments, and grade students inside the course panel.' },
    { q: 'How does the analytics progress tracking work?', a: 'We automatically aggregate course progress, assignment submissions, quiz metrics, and attendance data into premium visual charts via Chart.js.' }
  ];

  container.innerHTML = faqs.map((faq, index) => `
    <div class="glass-card faq-item" onclick="toggleFaq(${index})">
      <div class="faq-question">
        <span>${faq.q}</span>
        <i data-lucide="chevron-down" class="faq-chevron"></i>
      </div>
      <div class="faq-answer" id="faq-ans-${index}">
        <p>${faq.a}</p>
      </div>
    </div>
  `).join('');
}

window.toggleFaq = function(idx) {
  const items = document.querySelectorAll('.faq-item');
  items.forEach((item, i) => {
    if (i === idx) {
      item.classList.toggle('active');
    } else {
      item.classList.remove('active');
    }
  });
};

// --- Courses Rendering & Enrollment Logic ---
function renderCourses() {
  const grid = document.getElementById('courses-grid-box');
  if (!grid) return;

  // Filter & Search Logic
  let filtered = state.courses;
  if (state.activeCategory !== 'all') {
    filtered = filtered.filter(c => c.category === state.activeCategory);
  }
  if (state.searchQuery) {
    const q = state.searchQuery.toLowerCase();
    filtered = filtered.filter(c => c.title.toLowerCase().includes(q) || c.instructor.toLowerCase().includes(q));
  }

  if (filtered.length === 0) {
    grid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--text-muted);">No courses match your criteria.</div>`;
    return;
  }

  grid.innerHTML = filtered.map(course => {
    let buttonHTML = '';
    if (state.currentRole === 'student') {
      if (course.enrolled) {
        buttonHTML = `<div style="display: flex; gap: 8px;"><button class="btn btn-secondary btn-sm btn-block" disabled>Enrolled</button><button class="btn btn-primary btn-sm" onclick="resumeCourse(${course.id})">Resume</button></div>`;
      } else {
        buttonHTML = `<button class="btn btn-primary btn-sm btn-block" onclick="enrollCourse(${course.id})">Enroll Now</button>`;
      }
    } else if (state.currentRole === 'guest') {
      buttonHTML = `<a href="#student-login" class="btn btn-primary btn-sm btn-block">Login to Enroll</a>`;
    } else {
      // Instructor or admin viewing course cards
      buttonHTML = `<button class="btn btn-secondary btn-sm btn-block" disabled>Management View</button>`;
    }

    return `
      <div class="glass-card course-card">
        <div class="course-image">
          ${course.image.includes('.') ? 
            `<img src="${course.image}" alt="${course.title}">` :
            `<i data-lucide="${course.image}"></i>`
          }
          <span class="course-image-overlay">${course.duration}</span>
        </div>
        <div class="course-content">
          <span class="course-tag">${course.category}</span>
          <h3 class="course-title">${course.title}</h3>
          <span class="course-instructor"><i data-lucide="user" style="width: 14px; height: 14px;"></i> ${course.instructor}</span>
          
          <div class="course-meta">
            <span class="course-meta-item"><i data-lucide="star" class="rating-star" style="width: 14px; height: 14px;"></i> ${course.rating}</span>
            <span class="course-meta-item"><i data-lucide="clock" style="width: 14px; height: 14px;"></i> ${course.duration}</span>
          </div>

          ${course.enrolled ? `
            <div class="course-progress-container">
              <div class="course-progress-header">
                <span>Progress</span>
                <span>${course.progress}%</span>
              </div>
              <div class="progress-bar-bg">
                <div class="progress-bar-fill" style="width: ${course.progress}%"></div>
              </div>
            </div>
          ` : ''}

          <div class="course-footer">
            ${buttonHTML}
          </div>
        </div>
      </div>
    `;
  }).join('');

  if (typeof lucide !== 'undefined') lucide.createIcons();


}

// Colour palette keyed by course category
const CATEGORY_COLORS = {
  programming: '#6366f1',  // indigo
  web:         '#06b6d4',  // cyan
  ai:          '#a855f7',  // purple
  design:      '#ec4899',  // pink
  security:    '#f59e0b',  // amber
  default:     '#6366f1'   // indigo fallback
};



window.filterCourseCategory = function(category) {
  state.activeCategory = category;
  const pills = document.querySelectorAll('.filter-pill');
  pills.forEach(pill => {
    if (pill.getAttribute('data-cat') === category) {
      pill.classList.add('active');
    } else {
      pill.classList.remove('active');
    }
  });
  renderCourses();
};

window.handleCourseSearch = function(val) {
  state.searchQuery = val;
  renderCourses();
};

window.enrollCourse = function(courseId) {
  const course = state.courses.find(c => c.id === courseId);
  if (course) {
    course.enrolled = true;
    course.progress = 5; // starting point
    showSystemToast(`Successfully enrolled in ${course.title}!`);
    renderCourses();
  }
};

window.resumeCourse = function(courseId) {
  const course = state.courses.find(c => c.id === courseId);
  if (course) {
    course.progress = Math.min(course.progress + 15, 100);
    showSystemToast(`Resumed learning: ${course.title}. Progress updated.`);
    renderCourses();
  }
};

// --- Assignments Uploader and Status Simulation ---
function renderAssignments() {
  const tableBody = document.getElementById('assignment-table-body');
  if (!tableBody) return;

  tableBody.innerHTML = state.assignments.map(ass => {
    let statusClass = 'badge-pending';
    if (ass.status === 'Submitted') statusClass = 'badge-success';
    if (ass.status === 'Overdue') statusClass = 'badge-danger';

    let actionHTML = '';
    if (ass.status === 'Pending') {
      actionHTML = `
        <div class="file-upload-wrapper">
          <button class="btn btn-secondary btn-sm"><i data-lucide="upload" style="width: 14px; height: 14px;"></i> Upload</button>
          <input type="file" class="file-upload-input" onchange="mockUploadAssignment(${ass.id}, this)">
        </div>
      `;
    } else {
      actionHTML = `<span style="font-size: 0.8rem; color: var(--text-muted);">Uploaded: <strong>${ass.file || 'attachment.zip'}</strong></span>`;
    }

    return `
      <tr>
        <td>
          <div style="font-weight: 600;">${ass.title}</div>
          <span style="font-size: 0.75rem; color: var(--text-muted);">${ass.subject}</span>
        </td>
        <td>${ass.dueDate}</td>
        <td><span class="badge-pill ${statusClass}">${ass.status}</span></td>
        <td>${ass.marks}</td>
        <td>${actionHTML}</td>
      </tr>
    `;
  }).join('');

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

window.mockUploadAssignment = function(assId, inputEl) {
  if (inputEl.files && inputEl.files[0]) {
    const fileName = inputEl.files[0].name;
    const assignment = state.assignments.find(a => a.id === assId);
    if (assignment) {
      assignment.status = 'Submitted';
      assignment.file = fileName;
      assignment.marks = 'Grading...';
      showSystemToast(`File "${fileName}" uploaded successfully!`);
      renderAssignments();
    }
  }
};

// --- Interactive Quizzes Engine ---
function renderQuizzes() {
  const grid = document.getElementById('quizzes-grid-box');
  if (!grid) return;

  grid.innerHTML = state.quizzes.map(qz => {
    let statusBadge = 'badge-pending';
    let btnText = 'Start Quiz';
    let btnAction = `onclick="startQuizEngine(${qz.id})"`;
    
    if (qz.status === 'Completed') {
      statusBadge = 'badge-success';
      btnText = 'Review Score';
      btnAction = `disabled style="opacity: 0.6; cursor: not-allowed;"`;
    }

    return `
      <div class="glass-card quiz-card">
        <div style="display: flex; justify-content: space-between; align-items: start;">
          <div>
            <h3 style="font-size: 1.15rem; margin-bottom: 4px;">${qz.name}</h3>
            <span style="font-size: 0.75rem; color: var(--text-muted);">Difficulty: <strong>${qz.difficulty}</strong></span>
          </div>
          <span class="badge-pill ${statusBadge}">${qz.status}</span>
        </div>
        <div class="quiz-stats">
          <span><i data-lucide="help-circle" style="width: 14px; height: 14px; vertical-align: sub;"></i> ${qz.questions} Qs</span>
          <span><i data-lucide="clock" style="width: 14px; height: 14px; vertical-align: sub;"></i> ${qz.timeLimit}</span>
          <span>Score: <strong>${qz.score || '--'}</strong></span>
        </div>
        <button class="btn btn-primary btn-sm btn-block" ${btnAction}>${btnText}</button>
      </div>
    `;
  }).join('');

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

window.startQuizEngine = function(quizId) {
  const quiz = state.quizzes.find(q => q.id === quizId);
  if (!quiz) return;

  // Initialize Quiz player State
  quizCurrentIndex = 0;
  quizAnswers = [];
  
  // Real Mock Questions
  quizQuestions = [
    { q: "What is the correct syntax to output 'Hello World' in Python?", o: ["print('Hello World')", "echo('Hello World')", "p('Hello World')", "system.out.print('Hello World')"], a: 0 },
    { q: "Which programming language uses standard classes/objects and compiles to bytecode?", o: ["Python", "Java", "C++", "HTML"], a: 1 },
    { q: "What does HTML stand for?", o: ["Home Tool Markup Language", "Hyperlinks and Text Markup Language", "Hyper Text Markup Language", "Hyper Tool Multi Language"], a: 2 }
  ];

  quizTimeRemaining = quizQuestions.length * 60; // 60 seconds per question
  window.location.hash = `#quizzes/play`;
};

function renderQuizPlayer() {
  const mainDiv = document.getElementById('quizzes-section');
  if (!mainDiv) return;

  // Render Quiz Player container in place
  mainDiv.innerHTML = `
    <div class="glass-card quiz-player-container animate-fade-in-up" style="padding: 32px;">
      <div class="quiz-player-header">
        <div>
          <h2 style="font-size: 1.4rem;">LMS Interactive Quiz Module</h2>
          <span id="quiz-progress-text" style="font-size: 0.85rem; color: var(--text-muted);">Question 1 of 3</span>
        </div>
        <div class="quiz-timer">
          <i data-lucide="clock"></i>
          <span id="quiz-timer-countdown">03:00</span>
        </div>
      </div>

      <div style="margin-top: 24px;">
        <h3 id="quiz-question-title" style="font-size: 1.15rem; line-height: 1.5; margin-bottom: 20px;">Loading Question...</h3>
        <div class="quiz-options-list" id="quiz-options-box">
          <!-- Options rendered dynamically -->
        </div>
      </div>

      <div class="quiz-player-footer">
        <button class="btn btn-secondary btn-sm" id="quiz-prev-btn" onclick="quizPrevQuestion()">Back</button>
        <button class="btn btn-primary btn-sm" id="quiz-next-btn" onclick="quizNextQuestion()">Next Question</button>
      </div>
    </div>
  `;

  // Start countdown timer
  if (quizTimerInterval) clearInterval(quizTimerInterval);
  quizTimerInterval = setInterval(() => {
    quizTimeRemaining--;
    if (quizTimeRemaining <= 0) {
      clearInterval(quizTimerInterval);
      submitQuizResults();
    } else {
      updateQuizTimerDisplay();
    }
  }, 1000);

  updateQuizTimerDisplay();
  loadQuizQuestion();

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function updateQuizTimerDisplay() {
  const timerText = document.getElementById('quiz-timer-countdown');
  if (!timerText) return;

  const mins = Math.floor(quizTimeRemaining / 60);
  const secs = quizTimeRemaining % 60;
  timerText.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function loadQuizQuestion() {
  const qTitle = document.getElementById('quiz-question-title');
  const oBox = document.getElementById('quiz-options-box');
  const progText = document.getElementById('quiz-progress-text');
  const prevBtn = document.getElementById('quiz-prev-btn');
  const nextBtn = document.getElementById('quiz-next-btn');

  if (!qTitle || !oBox || !quizQuestions[quizCurrentIndex]) return;

  const currentQ = quizQuestions[quizCurrentIndex];
  qTitle.textContent = currentQ.q;
  progText.textContent = `Question ${quizCurrentIndex + 1} of ${quizQuestions.length}`;

  // Render options list
  oBox.innerHTML = currentQ.o.map((opt, i) => {
    const letters = ['A', 'B', 'C', 'D'];
    const isSelected = quizAnswers[quizCurrentIndex] === i;
    return `
      <div class="quiz-option ${isSelected ? 'selected' : ''}" onclick="selectQuizOption(${i})">
        <div class="quiz-option-letter">${letters[i]}</div>
        <div class="quiz-option-text">${opt}</div>
      </div>
    `;
  }).join('');

  // Update Buttons
  prevBtn.disabled = quizCurrentIndex === 0;
  prevBtn.style.opacity = quizCurrentIndex === 0 ? '0.5' : '1';
  nextBtn.textContent = quizCurrentIndex === quizQuestions.length - 1 ? 'Finish & Submit' : 'Next Question';
}

window.selectQuizOption = function(optionIndex) {
  quizAnswers[quizCurrentIndex] = optionIndex;
  loadQuizQuestion();
};

window.quizPrevQuestion = function() {
  if (quizCurrentIndex > 0) {
    quizCurrentIndex--;
    loadQuizQuestion();
  }
};

window.quizNextQuestion = function() {
  if (quizCurrentIndex < quizQuestions.length - 1) {
    quizCurrentIndex++;
    loadQuizQuestion();
  } else {
    // Finish Quiz
    submitQuizResults();
  }
};

function submitQuizResults() {
  if (quizTimerInterval) clearInterval(quizTimerInterval);
  
  // Calculate score
  let correctCount = 0;
  quizQuestions.forEach((q, idx) => {
    if (quizAnswers[idx] === q.a) correctCount++;
  });

  const percentageScore = Math.round((correctCount / quizQuestions.length) * 100);
  
  // Update state quiz data (mock python quiz update)
  const pyQuiz = state.quizzes[0];
  pyQuiz.status = 'Completed';
  pyQuiz.score = `${percentageScore}%`;

  showSystemToast(`Quiz completed! You scored ${percentageScore}%`);
  
  // Reset back view and render quizzes
  window.location.hash = '#quizzes';
}

// --- Results Table Rendering ---
function renderResults() {
  const container = document.getElementById('results-table-body');
  if (!container) return;

  container.innerHTML = state.results.map(res => `
    <tr>
      <td><strong>${res.exam}</strong></td>
      <td>${res.course}</td>
      <td><span style="font-weight: 700; color: var(--primary);">${res.grade}</span></td>
      <td>${res.marks}</td>
      <td><span class="badge-pill badge-success">${res.status}</span></td>
    </tr>
  `).join('');
}

// --- Discussion Forum Module ---
function renderForum() {
  const container = document.getElementById('forum-posts-container');
  if (!container) return;

  container.innerHTML = state.forumPosts.map(post => `
    <div class="glass-card forum-post animate-fade-in-up" style="margin-bottom: 20px;">
      <div class="forum-post-header">
        <div class="forum-post-author">
          <div class="forum-post-author-avatar">${post.avatar}</div>
          <span>${post.author}</span>
        </div>
        <span style="font-size: 0.75rem; color: var(--text-muted);">Topic Thread</span>
      </div>
      <div class="forum-post-body">
        <p>${post.text}</p>
      </div>
      
      <div class="forum-comment-box">
        <div class="forum-comments-list">
          ${post.comments.map(c => `
            <div class="forum-comment">
              <strong>Thread User:</strong> ${c}
            </div>
          `).join('')}
        </div>
        
        <div style="display: flex; gap: 8px;">
          <input type="text" class="forum-input-field" placeholder="Add comment..." id="forum-comment-input-${post.id}">
          <button class="btn btn-primary btn-sm" onclick="postForumComment(${post.id})">Post</button>
        </div>
      </div>
    </div>
  `).join('');
}

window.postForumComment = function(postId) {
  const inputEl = document.getElementById(`forum-comment-input-${postId}`);
  if (inputEl && inputEl.value.trim()) {
    const commentText = inputEl.value.trim();
    const post = state.forumPosts.find(p => p.id === postId);
    if (post) {
      post.comments.push(commentText);
      showSystemToast("Comment posted!");
      renderForum();
    }
  }
};

window.addNewForumThread = function() {
  const titleInput = document.getElementById('forum-new-title-input');
  if (titleInput && titleInput.value.trim()) {
    const threadText = titleInput.value.trim();
    const newPost = {
      id: state.forumPosts.length + 1,
      author: state.currentUser ? state.currentUser.name : 'Anonymous Student',
      avatar: state.currentUser ? state.currentUser.name.split(' ').map(n=>n[0]).join('') : 'ST',
      text: threadText,
      comments: []
    };
    state.forumPosts.unshift(newPost);
    titleInput.value = '';
    showSystemToast("New discussion thread launched!");
    renderForum();
  }
};

// --- Notifications Dropdown Popup ---
function renderNotifications() {
  const container = document.getElementById('notifications-list-container');
  if (!container) return;

  container.innerHTML = state.notifications.map(n => `
    <div class="dropdown-item">
      <div class="dropdown-item-icon">
        <i data-lucide="${n.icon}"></i>
      </div>
      <div class="dropdown-item-details">
        <span class="dropdown-item-title">${n.title}</span>
        <span class="dropdown-item-time">${n.time}</span>
      </div>
    </div>
  `).join('');
  
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

window.clearAllNotifications = function() {
  state.notifications = [];
  renderNotifications();
  const countBadge = document.getElementById('notif-count-badge');
  if (countBadge) countBadge.remove();
  showSystemToast("Notifications cleared");
};

// --- Student Dashboard View ---
function renderStudentDashboard() {
  // Update stats counters
  const enrolledCount = state.courses.filter(c => c.enrolled).length;
  const assignmentsPending = state.assignments.filter(a => a.status === 'Pending').length;
  const quizzesUpcoming = state.quizzes.filter(q => q.status === 'Not Started').length;
  
  document.getElementById('stud-total-courses').textContent = enrolledCount;
  document.getElementById('stud-pending-assignments').textContent = assignmentsPending;
  document.getElementById('stud-upcoming-quizzes').textContent = quizzesUpcoming;

  // Render Interactive Calendar Widget inside Dashboard
  renderAcademicCalendar();

  // Render circular progress bar for GPA / Grade standing
  renderCircularGPAProgress();

  // Render student progress chart using Chart.js
  renderStudentChart();
}

function renderCircularGPAProgress() {
  const circleFill = document.getElementById('stud-gpa-circle-fill');
  const gpaText = document.getElementById('stud-gpa-text');
  if (!circleFill || !gpaText) return;

  const targetGPA = 3.85;
  const maxGPA = 4.0;
  const percentage = (targetGPA / maxGPA) * 100;
  const circumference = 283; // 2 * PI * r (r=45)
  const offset = circumference - (percentage / 100) * circumference;

  circleFill.style.strokeDashoffset = offset;
  gpaText.textContent = `${targetGPA.toFixed(2)}`;
}

function renderAcademicCalendar() {
  const calBody = document.getElementById('calendar-grid-days');
  const currentMonthEl = document.getElementById('calendar-current-month');
  if (!calBody || !currentMonthEl) return;

  currentMonthEl.textContent = 'June 2026';
  
  let daysHTML = '';
  // Days of the month (June starting on Monday with 30 days)
  for (let i = 1; i <= 30; i++) {
    const currentDateStr = `2026-06-${i.toString().padStart(2, '0')}`;
    const hasEvent = state.events.some(ev => ev.date === currentDateStr);
    const eventClass = hasEvent ? 'event' : '';
    const activeClass = i === 21 ? 'active' : ''; // June 21 is today

    daysHTML += `
      <div class="calendar-day ${eventClass} ${activeClass}" onclick="showCalendarDayEvent('${currentDateStr}', ${i})">
        ${i}
      </div>
    `;
  }
  calBody.innerHTML = daysHTML;
}

window.showCalendarDayEvent = function(dateStr, dayNum) {
  const event = state.events.find(ev => ev.date === dateStr);
  const detailBox = document.getElementById('calendar-day-details-box');
  if (!detailBox) return;

  if (event) {
    detailBox.innerHTML = `
      <div class="event-item" style="border-left-color: var(--secondary);">
        <div class="event-details">
          <span class="event-title">${event.title}</span>
          <span class="event-time">Date: ${dateStr} at 11:59 PM</span>
        </div>
      </div>
    `;
  } else {
    detailBox.innerHTML = `<span style="font-size: 0.85rem; color: var(--text-muted);">No calendar items scheduled for June ${dayNum}.</span>`;
  }
};

// --- Instructor Dashboard View ---
function renderInstructorDashboard() {
  const studTable = document.getElementById('inst-student-grades-table');
  if (!studTable) return;

  // Grade logs
  const gradeRecords = [
    { name: 'Alex Mercer', course: 'Web Development', grade: '90/100', status: 'Graded' },
    { name: 'Emily Thorne', course: 'Python Programming', grade: 'Grading Pending', status: 'Needs Review' },
    { name: 'Marcus Cole', course: 'Data Structures', grade: '75/100', status: 'Graded' }
  ];

  studTable.innerHTML = gradeRecords.map(rec => `
    <div class="dashboard-user-row">
      <div class="dashboard-user-info">
        <div class="forum-post-author-avatar" style="width: 32px; height: 32px; font-size:0.8rem;">${rec.name.split(' ').map(n=>n[0]).join('')}</div>
        <div>
          <span class="dashboard-user-name">${rec.name}</span>
          <div style="font-size: 0.75rem; color: var(--text-muted);">${rec.course}</div>
        </div>
      </div>
      <div style="text-align: right;">
        <span style="font-size: 0.85rem; font-weight:700;">${rec.grade}</span>
        <div style="font-size: 0.7rem; color: ${rec.status === 'Graded' ? 'var(--success)' : 'var(--warning)'}">${rec.status}</div>
      </div>
    </div>
  `).join('');

  // Render instructor course view chart
  renderInstructorChart();
}

window.instructorAddCourse = function() {
  const titleInput = document.getElementById('inst-new-course-title');
  const catSelect = document.getElementById('inst-new-course-cat');
  const durationInput = document.getElementById('inst-new-course-duration');

  if (titleInput && titleInput.value.trim()) {
    const newCourse = {
      id: state.courses.length + 1,
      title: titleInput.value.trim(),
      instructor: state.currentUser ? state.currentUser.name : 'Dr. Sarah Connor',
      category: catSelect ? catSelect.value : 'programming',
      duration: durationInput ? durationInput.value + ' Weeks' : '8 Weeks',
      rating: 5.0,
      progress: 0,
      image: 'book-open',
      enrolled: false
    };

    state.courses.push(newCourse);
    titleInput.value = '';
    showSystemToast(`Successfully launched new course: ${newCourse.title}!`);
    renderCourses();
  } else {
    showSystemToast("Please enter a valid course title", "error");
  }
};

window.instructorAddQuiz = function() {
  const nameInput = document.getElementById('inst-new-quiz-name');
  if (nameInput && nameInput.value.trim()) {
    const newQuiz = {
      id: state.quizzes.length + 1,
      name: nameInput.value.trim(),
      questions: 10,
      timeLimit: '15 Mins',
      difficulty: 'Medium',
      status: 'Not Started',
      score: null
    };

    state.quizzes.push(newQuiz);
    nameInput.value = '';
    showSystemToast("New quiz generated successfully!");
    renderQuizzes();
  } else {
    showSystemToast("Please provide a valid quiz name", "error");
  }
};

window.instructorUploadNote = function() {
  showSystemToast("Lecture note resource file uploaded and broadcasted to students.");
};

window.instructorUploadVideo = function() {
  showSystemToast("Course video lecture successfully hosted and added to syllabus.");
};

// --- Admin Dashboard View ---
function renderAdminDashboard() {
  const usersTable = document.getElementById('admin-users-table');
  if (!usersTable) return;

  const usersList = [
    { name: 'Dr. Sarah Connor', role: 'Faculty', email: 's.connor@learnhub.edu' },
    { name: 'Alex Mercer', role: 'Student', email: 'a.mercer@learnhub.edu' },
    { name: 'John Resig', role: 'Faculty', email: 'j.resig@learnhub.edu' },
    { name: 'Jane Doe', role: 'Student', email: 'j.doe@learnhub.edu' }
  ];

  usersTable.innerHTML = usersList.map(usr => `
    <div class="dashboard-user-row">
      <div class="dashboard-user-info">
        <div class="forum-post-author-avatar" style="width: 32px; height: 32px; font-size:0.8rem; background: var(--tag-bg); color: var(--tag-text);">${usr.name.split(' ').map(n=>n[0]).join('')}</div>
        <div>
          <span class="dashboard-user-name">${usr.name}</span>
          <div class="dashboard-user-email">${usr.email}</div>
        </div>
      </div>
      <span class="badge-pill" style="background: var(--input-border); color: var(--text-primary); font-size:0.75rem;">${usr.role}</span>
    </div>
  `).join('');

  // Render admin summary chart
  renderAdminChart();
}

window.adminCreateUser = function() {
  showSystemToast("Admin user account provisioned successfully.");
};

// --- Chart.js Setup Helpers ---
function destroyCharts() {
  Object.keys(charts).forEach(key => {
    if (charts[key]) {
      charts[key].destroy();
      charts[key] = null;
    }
  });
  charts = {};
}

function getChartColors() {
  if (state.isDarkMode) {
    return {
      text: '#cbd5e1',
      grid: 'rgba(255, 255, 255, 0.08)',
      primary: '#818cf8',
      primaryLight: 'rgba(129, 140, 248, 0.2)',
      secondary: '#c084fc',
      secondaryLight: 'rgba(192, 132, 252, 0.2)'
    };
  } else {
    return {
      text: '#475569',
      grid: 'rgba(79, 70, 229, 0.05)',
      primary: '#4f46e5',
      primaryLight: 'rgba(79, 70, 229, 0.1)',
      secondary: '#a855f7',
      secondaryLight: 'rgba(168, 85, 247, 0.1)'
    };
  }
}

// Student Dashboard Progress Chart
function renderStudentChart() {
  const ctx = document.getElementById('stud-progress-chart-canvas');
  if (!ctx) return;

  const colors = getChartColors();
  
  if (charts['student']) charts['student'].destroy();

  charts['student'] = new Chart(ctx, {
    type: 'line',
    data: {
      labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6'],
      datasets: [{
        label: 'Course Material Completed (%)',
        data: [10, 25, 42, 60, 78, 92],
        borderColor: colors.primary,
        backgroundColor: colors.primaryLight,
        fill: true,
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      scales: {
        y: { grid: { color: colors.grid }, ticks: { color: colors.text } },
        x: { grid: { color: colors.grid }, ticks: { color: colors.text } }
      }
    }
  });
}

// Instructor Grading Stats Chart
function renderInstructorChart() {
  const ctx = document.getElementById('inst-grading-chart-canvas');
  if (!ctx) return;

  const colors = getChartColors();
  
  if (charts['instructor']) charts['instructor'].destroy();

  charts['instructor'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Java OOP', 'Python Logic', 'SQL DB', 'UI Wireframe', 'Web Layouts'],
      datasets: [{
        label: 'Average Scores',
        data: [82, 88, 79, 91, 86],
        backgroundColor: colors.secondary
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      scales: {
        y: { grid: { color: colors.grid }, ticks: { color: colors.text } },
        x: { grid: { color: colors.grid }, ticks: { color: colors.text } }
      }
    }
  });
}

// Admin Activity Chart
function renderAdminChart() {
  const ctx = document.getElementById('admin-activity-chart-canvas');
  if (!ctx) return;

  const colors = getChartColors();
  
  if (charts['admin']) charts['admin'].destroy();

  charts['admin'] = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Faculty', 'Students', 'Admins'],
      datasets: [{
        data: [150, 5000, 12],
        backgroundColor: [colors.secondary, colors.primary, '#06b6d4'],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: colors.text } }
      }
    }
  });
}

// Analytics Screen Full View Charts
function renderAnalyticsCharts() {
  const colors = getChartColors();

  // 1. Weekly Learning Progress Chart
  const c1 = document.getElementById('weeklyLearningChart');
  if (c1) {
    if (charts['weekly']) charts['weekly'].destroy();
    charts['weekly'] = new Chart(c1, {
      type: 'line',
      data: {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        datasets: [{
          label: 'Study Hours',
          data: [2, 3.5, 1.5, 4, 3, 5, 2.5],
          borderColor: colors.primary,
          tension: 0.3,
          fill: false
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: { grid: { color: colors.grid }, ticks: { color: colors.text } },
          x: { grid: { color: colors.grid }, ticks: { color: colors.text } }
        }
      }
    });
  }

  // 2. Attendance Chart
  const c2 = document.getElementById('attendanceChart');
  if (c2) {
    if (charts['attendance']) charts['attendance'].destroy();
    charts['attendance'] = new Chart(c2, {
      type: 'bar',
      data: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        datasets: [{
          label: 'Attendance %',
          data: [96, 92, 94, 98, 95, 96],
          backgroundColor: colors.secondary
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: { min: 80, max: 100, grid: { color: colors.grid }, ticks: { color: colors.text } },
          x: { grid: { color: colors.grid }, ticks: { color: colors.text } }
        }
      }
    });
  }

  // 3. Quiz Scores Chart
  const c3 = document.getElementById('quizScoresChart');
  if (c3) {
    if (charts['quizScores']) charts['quizScores'].destroy();
    charts['quizScores'] = new Chart(c3, {
      type: 'radar',
      data: {
        labels: ['Python', 'Java', 'Web Dev', 'DB Systems', 'AI Fundamentals'],
        datasets: [{
          label: 'My Average Score',
          data: [85, 92, 78, 88, 90],
          borderColor: colors.primary,
          backgroundColor: colors.primaryLight
        }, {
          label: 'Class Average',
          data: [78, 80, 82, 79, 85],
          borderColor: colors.secondary,
          backgroundColor: colors.secondaryLight
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: colors.text } }
        }
      }
    });
  }

  // 4. Assignment Completion Chart
  const c4 = document.getElementById('assignmentCompletionChart');
  if (c4) {
    if (charts['assignmentCompletion']) charts['assignmentCompletion'].destroy();
    charts['assignmentCompletion'] = new Chart(c4, {
      type: 'doughnut',
      data: {
        labels: ['Submitted', 'Pending Review', 'Late', 'Missing'],
        datasets: [{
          data: [15, 3, 1, 0],
          backgroundColor: ['#10b981', '#f59e0b', '#ef4444', '#64748b'],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: colors.text } }
        }
      }
    });
  }

  // 5. Course Completion Chart
  const c5 = document.getElementById('courseCompletionChart');
  if (c5) {
    if (charts['courseCompletion']) charts['courseCompletion'].destroy();
    charts['courseCompletion'] = new Chart(c5, {
      type: 'line',
      data: {
        labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6'],
        datasets: [{
          label: 'Actual Progress %',
          data: [12, 25, 45, 62, 80, 95],
          borderColor: colors.primary,
          tension: 0.3
        }, {
          label: 'Target Curve %',
          data: [15, 30, 45, 60, 75, 90],
          borderColor: colors.secondary,
          borderDash: [5, 5],
          tension: 0.3
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: { grid: { color: colors.grid }, ticks: { color: colors.text } },
          x: { grid: { color: colors.grid }, ticks: { color: colors.text } }
        }
      }
    });
  }
}
