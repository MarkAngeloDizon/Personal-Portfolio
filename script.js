/* script.js
   All interactivity, defined so it's compatible with Alpine.js
   and also exposes functions used inline in your HTML (onclick/onchange).
   - portfolioApp() is the object returned to Alpine for x-data
   - other functions are globally defined so inline onclicks (old-style)
     will still work: openCertificateModal(), previousImage(), nextImage(), closeCertificateModal()
*/

/* ---------- Utility helpers ---------- */
const $ = (sel, ctx=document) => ctx.querySelector(sel);
const $$ = (sel, ctx=document) => Array.from(ctx.querySelectorAll(sel));
const clamp = (v,min,max) => Math.max(min, Math.min(max, v));

/* Smooth small delay helper */
const delay = ms => new Promise(res => setTimeout(res, ms));

/* ---------- Certificate viewer (global because some HTML uses onclick) ---------- */
const CertificateViewer = {
  images: [],
  currentIndex: 0,
  title: '',
  container: document.getElementById('certificateModal'),
  imagesEl: document.getElementById('certificateImages'),
  counterEl: document.getElementById('imageCounter'),
  open(images = [], title = 'Certificate') {
    this.images = images.slice();
    this.currentIndex = 0;
    this.title = title;
    this._render();
    this.container.classList.remove('hidden');
    this.container.style.display = 'block';
    document.body.style.overflow = 'hidden';
  },
  _render() {
    if(!this.imagesEl) return;
    this.imagesEl.innerHTML = '';
    const img = document.createElement('img');
    img.src = this.images[this.currentIndex];
    img.alt = `${this.title} ${this.currentIndex+1}`;
    this.imagesEl.appendChild(img);
    const titleEl = document.getElementById('certificateModalTitle');
    if(titleEl) titleEl.textContent = this.title;
    if(this.counterEl) this.counterEl.textContent = `${this.currentIndex+1} / ${this.images.length}`;
    // update navigation button states
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    if(prevBtn) prevBtn.disabled = this.currentIndex <= 0;
    if(nextBtn) nextBtn.disabled = this.currentIndex >= this.images.length - 1;
  },
  next() { if(this.currentIndex < this.images.length -1) { this.currentIndex++; this._render(); } },
  prev() { if(this.currentIndex > 0) { this.currentIndex--; this._render(); } },
  close() {
    if(!this.container) return;
    this.container.classList.add('hidden');
    this.container.style.display = '';
    document.body.style.overflow = '';
  }
};

// Expose old-style functions used by inline onclick attributes
function openCertificateModal(id) {
  // In your HTML you have certificate ids like 'vex-iq' — map to local assets
  const map = {
    'vex-iq': [
      'assets/certificates/ast-vexiq-front.jpg',
      'assets/certificates/ast-vexiq-back.jpg'
    ]
    // add more mappings if you add other certificate galleries
  };
  const images = map[id] || [];
  CertificateViewer.open(images, 'Certificate');
}
function closeCertificateModal(){ CertificateViewer.close(); }
function nextImage(){ CertificateViewer.next(); }
function previousImage(){ CertificateViewer.prev(); }

/* ---------- GitHub stats helper (fetch public info) ---------- */
async function fetchGithubStats(username='jasgie') {
  const base = `https://api.github.com/users/${username}`;
  try {
    const userResp = await fetch(base);
    if(!userResp.ok) throw new Error('GitHub user fetch failed');
    const user = await userResp.json();

    // fetch repos (paginated; we'll request first 100)
    const reposResp = await fetch(`${base}/repos?per_page=100&type=owner&sort=updated`);
    const repos = reposResp.ok ? await reposResp.json() : [];

    const public_repos = user.public_repos || repos.length;
    const followers = user.followers || 0;
    let totalStars = 0;
    repos.forEach(r => { totalStars += r.stargazers_count || 0; });

    return { public_repos, followers, totalStars, repos };
  } catch (err) {
    console.warn('GitHub fetch error', err);
    return { public_repos: '--', followers: '--', totalStars: '--', repos: [] };
  }
}

/* ---------- Contact helpers (open mailto) ---------- */
function openMailTo({ firstName, lastName, email, subject, message }) {
  const to = 'brianacebelarmino@gmail.com';
  const subjectEnc = encodeURIComponent(subject || 'Website Contact');
  const bodyLines = [
    `Name: ${firstName || ''} ${lastName || ''}`,
    `Email: ${email || ''}`,
    '',
    message || ''
  ];
  const bodyEnc = encodeURIComponent(bodyLines.join('\n'));
  const mailto = `mailto:${to}?subject=${subjectEnc}&body=${bodyEnc}`;
  // Use location.href to open default mail client
  window.location.href = mailto;
}

/* ---------- Alpine application state (used by x-data="portfolioApp()") ---------- */
window.portfolioApp = function() {
  return {
    // reactive state
    mobileMenuOpen: false,
    darkMode: (localStorage.getItem('md-dark') === 'true') || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches),
    contactModalOpen: false,
    serviceModalOpen: false,
    currentService: {
      title: '',
      description: '',
      includes: [],
      timeline: '',
      pricing: '',
      successRates: null,
      risks: null,
      process: []
    },
    contactForm: { name:'', email:'', message:'', sending:false },
    githubStatsData: { public_repos:'--', followers:'--', totalStars:'--', repos:[] },
    publicLanguages: [],
    privateLanguages: [],
    combinedLanguages: [],
    totalLanguages: 0,
    totalProjects: 0,
    totalExperience: 0,
    totalCodeLines: '0',
    // init
    init() {
      // apply dark mode class to <html> or <body>
      this.applyTheme();

      // hydrate GitHub stats (non-blocking)
      fetchGithubStats('MarkDizon').then(result => {
        const stats = {
          public_repos: result.public_repos,
          followers: result.followers,
          totalStars: result.totalStars
        };
        this.githubStatsData = stats;
        // update DOM elements that use x-text if Alpine is loaded
        // (Alpine should bind automatically)
      });

      // small UI: restore mobileMenu from false
      this.mobileMenuOpen = false;

      // sample data for programming languages – you can replace these with dynamic data later
      this.publicLanguages = [
        { name: 'JavaScript', percentage: 40, repos: 4, bytes: 124000, color: '#f59e0b', lightColor:'#fcd34d' },
        { name: 'Python', percentage: 30, repos: 2, bytes: 82000, color: '#06b6d4', lightColor:'#67e8f9' },
        { name: 'HTML', percentage: 20, repos: 10, bytes: 42000, color: '#ef4444', lightColor:'#ff7a7a' },
        { name: 'CSS', percentage: 10, repos: 10, bytes: 21000, color: '#3b82f6', lightColor:'#93c5fd' }
      ];
      this.privateLanguages = [
        { name:'Python', percentage:15, projects:1, experience:'3 months', color:'#06b6d4', lightColor:'#67e8f9' },
        { name:'Java', percentage:45, projects:2, experience:'2 yrs', color:'#ef4444', lightColor:'#fca5a5' },
        { name:'SQL', percentage:20, projects:3, experience:'1 yr', color:'#60a5fa', lightColor:'#93c5fd' }
      ];
      this._composeCombinedLanguages();

      // attach contact form behavior (for #contact-form present in page)
      const form = document.getElementById('contact-form');
      if(form) {
        form.addEventListener('submit', e => {
          e.preventDefault();
          const formData = new FormData(form);
          openMailTo({
            firstName: formData.get('firstName'),
            lastName: formData.get('lastName'),
            email: formData.get('email'),
            subject: formData.get('subject') || 'Website Contact',
            message: formData.get('message')
          });
        });
      }

      // animate skill fills after slight delay
      setTimeout(()=> {
        $$('.slider-fill').forEach(el => {
          const w = el.style.width || getComputedStyle(el).width;
          el.style.width = el.getAttribute('data-initial') || el.style.width || el.style.width;
        });
      }, 600);
    },

    applyTheme() {
      this.darkMode = !!this.darkMode;
      if(this.darkMode) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('md-dark', 'true');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('md-dark', 'false');
      }
    },

    toggleDarkMode() {
      this.darkMode = !this.darkMode;
      this.applyTheme();
    },

    openContactModal() {
      this.contactModalOpen = true;
      // give focus to name input after modal shows
      setTimeout(()=> {
        const nameInput = document.querySelector('#name');
        if(nameInput) nameInput.focus();
      }, 220);
    },

    closeContactModal() {
      this.contactModalOpen = false;
    },

    openServiceModal(key) {
      // map of service details
      const services = {
        'computer-repair': {
          title: 'Computer Repair & Setup',
          icon: 'fas fa-tools',
          gradient: 'bg-gradient-to-r from-blue-500 to-blue-600',
          description: 'Complete computer repair, OS installation, optimization, and hardware troubleshooting.',
          includes: ['Diagnostics', 'OS Installation', 'Hardware Repair', 'Performance Tuning'],
          timeline: 'Typical turnaround: 1-3 business days depending on parts.',
          pricing: 'From ₱500 (diagnostics) — final pricing after assessment.',
          process: ['Initial diagnostic and quote', 'Repair/replace parts', 'Test & deliver'],
        },
        'data-recovery': {
          title: 'Data Recovery',
          icon: 'fas fa-database',
          gradient: 'bg-gradient-to-r from-green-500 to-emerald-600',
          description: 'Recover deleted files, repair corrupted drives and recover data from SD/HDD/USB with professional tools.',
          includes: ['Drive imaging', 'Sector analysis', 'File carving', 'Secure return'],
          timeline: 'Typical: 2-7 business days depending on severity.',
          pricing: 'From ₱1,200; varies with complexity.',
          successRates: {
            'Accidental delete': '95%',
            'Formatted drive (quick format)': '85%',
            'Physically damaged':'40-70%'
          },
          risks: ['Partial recovery possible', 'Further damage if device powered/cycled frequently'],
          process: ['Do NOT use the drive. Send a copy/image if possible.', 'Initial evaluation & quote', 'Recovery attempt & verification']
        },
        'web-development': {
          title: 'Custom Websites',
          icon: 'fas fa-globe',
          gradient: 'bg-gradient-to-r from-purple-500 to-purple-600',
          description: 'Custom websites, CMS, and school management systems using modern stacks.',
          includes: ['UI/UX design', 'Frontend & Backend', 'Deployment & maintenance'],
          timeline: '4 - 8 weeks typical for small-medium projects.',
          pricing: 'Starts at ₱10,000 depending on scope.',
          process: ['Requirements and wireframes', 'Development sprints', 'Testing & launch']
        },
        'programming-tutoring': {
          title: 'Programming Tutoring',
          icon: 'fas fa-graduation-cap',
          gradient: 'bg-gradient-to-r from-orange-500 to-orange-600',
          description: 'Personalized lessons in Java, Python, and Data Structures.',
          includes: ['1:1 sessions', 'Project mentoring', 'Exam prep'],
          timeline: 'Flexible — weekly sessions available.',
          pricing: 'Hourly / package pricing available',
          process: ['Assessment', 'Learning plan', 'Weekly sessions & projects']
        },
        // add other services similarly...
      };

      this.currentService = services[key] || {
        title: 'Service Details',
        description: 'Details not found.',
        includes: [],
        timeline: '',
        pricing: ''
      };
      this.serviceModalOpen = true;
      setTimeout(()=> {
        // inside modal, let user scroll from top
        const el = document.querySelector('[x-show="serviceModalOpen"]');
        if(el) el.scrollTop = 0;
      }, 150);
    },

    closeServiceModal() {
      this.serviceModalOpen = false;
    },

    async submitContactForm() {
      // Alpine modal contact form uses this.contactForm
      if(!this.contactForm.name || !this.contactForm.email || !this.contactForm.message) {
        alert('Please fill name, email and message.');
        return;
      }
      // Create mailto and navigate
      this.contactForm.sending = true;
      await delay(600);
      openMailTo({
        firstName: this.contactForm.name,
        lastName: '',
        email: this.contactForm.email,
        subject: 'Contact via Portfolio',
        message: this.contactForm.message
      });
      this.contactForm.sending = false;
      this.closeContactModal();
    },

    _composeCombinedLanguages() {
      // naive merge of public + private languages to produce combinedLanguages summary
      const map = new Map();
      this.publicLanguages.forEach(l => {
        map.set(l.name, {
          name: l.name,
          icon: null,
          color: l.color || '#9ca3af',
          lightColor: l.lightColor || '#cbd5e1',
          totalPercentage: l.percentage,
          yearsExperience: 2,
          repos: l.repos || 0,
          projects: 0
        });
      });
      this.privateLanguages.forEach(l => {
        if(map.has(l.name)) {
          const existing = map.get(l.name);
          existing.totalPercentage = clamp((existing.totalPercentage + l.percentage)/2, 1, 100);
          existing.projects = (existing.projects||0) + (l.projects || 0);
          existing.yearsExperience = Math.max(existing.yearsExperience || 0, parseInt(l.experience) || 1);
        } else {
          map.set(l.name, {
            name: l.name,
            icon: null,
            color: l.color || '#9ca3af',
            lightColor: l.lightColor || '#cbd5e1',
            totalPercentage: l.percentage,
            yearsExperience: parseInt(l.experience) || 1,
            repos: 0,
            projects: l.projects || 0
          });
        }
      });
      const combined = Array.from(map.values());
      this.combinedLanguages = combined;
      this.totalLanguages = combined.length;
      this.totalProjects = this.privateLanguages.reduce((s,x)=>s+(x.projects||0),0) + (this.publicLanguages.length);
      this.totalExperience = combined.reduce((s,x)=>s+(x.yearsExperience||0),0);
      this.totalCodeLines = (this.publicLanguages.reduce((s,x)=>s+(x.bytes||0),0)/1000).toFixed(0) + 'k';
    }

  }; // end return
}; // end portfolioApp

/* ---------- Attach small runtime: keyboard + clickouts ---------- */
document.addEventListener('keydown', (e) => {
  if(e.key === 'Escape') {
    // close modals if open
    const alpine = document.querySelector('body');
    // close certificate modal
    CertificateViewer.close();
    // if Alpine is present it will close; otherwise toggle classes
    const contactModal = document.querySelector('[x-show="contactModalOpen"]');
    if(contactModal && contactModal.__x) contactModal.__x.$data.contactModalOpen = false;
  }
});

// Close certificate modal via outer click handled inline via overlay in HTML
// Ensure some elements exist before referencing
window.addEventListener('load', () => {
  // Expose global small helpers so inline attributes also work
  window.openCertificateModal = openCertificateModal;
  window.closeCertificateModal = closeCertificateModal;
  window.nextImage = nextImage;
  window.previousImage = previousImage;

  // Set initial slider-fill widths based on inline style attributes (if present)
  $$('.slider-fill').forEach(el => {
    // If inline style width present, remember to animate
    const w = el.style.width || window.getComputedStyle(el).width;
    el.setAttribute('data-initial', el.style.width || window.getComputedStyle(el).width);
  });

  // small per-page initializers - trigger Alpine init if present
  if(window.Alpine) {
    // Alpine will initialize portfolioApp automatically via x-data
  } else {
    // if Alpine not present, run minimal manual hydration
    const appEl = document.querySelector('[x-data="portfolioApp()"]');
    if(appEl) {
      // Basic fallback: call portfolioApp and attach to window._pf
      window._pf = portfolioApp();
      if(window._pf.init) window._pf.init();
    }
  }
});
