// ---------------------------------------------------------------------------
// DEMO CONSTANTS — a fictional couple, date, venue and contacts. Swap these for a
// real event.
// ---------------------------------------------------------------------------

// Google Apps Script Web App URL for the Wishes feature (Google Sheets backend).
// Leave as null until you create the Sheet + Apps Script deployment
// (google-apps-script/Code.gs). Until then the page falls back to local sample wishes so the
// carousel/UI can still be reviewed.
const APPS_SCRIPT_URL = null; // demo: no live backend; SAMPLE_WISHES are shown. Set your own Apps Script /exec URL to go live.

const VENUE_ADDRESS = 'Dewan Seri Kenanga, Kuala Lumpur'; // demo venue (fictional)

// Event start/end in Malaysia time (UTC+8), used for calendar links/.ics. Demo event (fictional couple).
const EVENT_TITLE = 'Majlis Perkahwinan Harith & Aleesya';
const EVENT_START = '2027-06-12T11:00:00+08:00';
const EVENT_END   = '2027-06-12T16:00:00+08:00';

const CONTACTS = [ // demo contacts (fictional numbers)
  { name: 'Rizal (Pihak Lelaki)', phone: '60120000001' },
  { name: 'Liyana (Pihak Perempuan)', phone: '60120000002' },
];

const SAMPLE_WISHES = [ // used only when APPS_SCRIPT_URL isn't configured yet
  { name: 'Aisyah', message: 'Tahniah! Semoga bahagia hingga ke syurga.' },
  { name: 'Farid', message: 'Selamat pengantin baru, doakan kekal harmoni.' },
  { name: 'Nurul', message: 'Barakallahu lakuma, moga diberkati Allah.' },
  { name: 'Hafiz', message: 'Congrats! Wishing you both a lifetime of love.' },
  { name: 'Mira', message: 'Semoga menjadi keluarga yang sakinah mawaddah warahmah.' },
  { name: 'Zul', message: 'Happy for you both! May your marriage be blessed.' },
];

// ---------------------------------------------------------------------------

function weddingApp() {
  return {
    entered: false,
    musicPlaying: false,
    activePanel: null,
    navVisible: false, // sticky nav only shows from Section 3 onward — see index.html Section 2

    wishes: [],
    wishForm: { name: '', message: '', company: '' }, // "company" is the honeypot
    submitting: false,
    wishStatus: '',

    pausedRow1: false,
    pausedRow2: false,
    row1Duration: 35,
    row2Duration: 40,

    contacts: CONTACTS,

    get row1Loop() {
      const half = this.wishes.filter((_, i) => i % 2 === 0);
      return [...half, ...half];
    },
    get row2Loop() {
      const half = this.wishes.filter((_, i) => i % 2 === 1);
      return [...half, ...half];
    },

    init() {
      this.fetchWishes();
    },

    enter() {
      this.entered = true;
      this.$refs.bgAudio.play().then(() => {
        this.musicPlaying = true;
      }).catch(() => {
        // Autoplay blocked — user can still hit the music toggle manually
        this.musicPlaying = false;
      });
      startPetals();
    },

    toggleMusic() {
      if (this.musicPlaying) {
        this.$refs.bgAudio.pause();
      } else {
        this.$refs.bgAudio.play();
      }
      this.musicPlaying = !this.musicPlaying;
    },

    openPanel(name) {
      this.activePanel = name;
    },
    closePanel() {
      this.activePanel = null;
    },

    addToCalendar(type) {
      const fmt = (iso) => new Date(iso).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
      const start = fmt(EVENT_START);
      const end = fmt(EVENT_END);

      if (type === 'google') {
        const url = `https://calendar.google.com/calendar/render?action=TEMPLATE`
          + `&text=${encodeURIComponent(EVENT_TITLE)}`
          + `&dates=${start}/${end}`
          + `&location=${encodeURIComponent(VENUE_ADDRESS)}`;
        window.open(url, '_blank', 'noopener,noreferrer');
        return;
      }

      if (type === 'ics') {
        const ics = [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'PRODID:-//wedding-invitation//EN',
          'BEGIN:VEVENT',
          `UID:${Date.now()}@wedding-invitation`,
          `DTSTAMP:${fmt(new Date().toISOString())}`,
          `DTSTART:${start}`,
          `DTEND:${end}`,
          `SUMMARY:${EVENT_TITLE}`,
          `LOCATION:${VENUE_ADDRESS}`,
          'END:VEVENT',
          'END:VCALENDAR',
        ].join('\r\n');

        const blob = new Blob([ics], { type: 'text/calendar' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'majlis-perkahwinan.ics';
        link.click();
        URL.revokeObjectURL(link.href);
      }
    },

    // Malaysian local numbers (leading 0) → wa.me's international format (60 + rest)
    waLink(phone) {
      return 'https://wa.me/60' + phone.replace(/^0/, '');
    },

    openMap(provider) {
      const q = encodeURIComponent(VENUE_ADDRESS);
      const url = provider === 'waze'
        ? `https://waze.com/ul?q=${q}&navigate=yes`
        : `https://www.google.com/maps/dir/?api=1&destination=${q}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    },

    async fetchWishes() {
      if (!APPS_SCRIPT_URL) {
        this.wishes = SAMPLE_WISHES;
        return;
      }
      try {
        const res = await fetch(APPS_SCRIPT_URL);
        const data = await res.json();
        this.wishes = Array.isArray(data) && data.length ? data : SAMPLE_WISHES;
      } catch (err) {
        console.error('Failed to fetch wishes, falling back to sample data', err);
        this.wishes = SAMPLE_WISHES;
      }
    },

    async submitWish() {
      // Honeypot: bots tend to fill every field, real guests never see/fill this one
      if (this.wishForm.company) {
        this.wishForm = { name: '', message: '', company: '' };
        this.wishStatus = 'Terima kasih atas ucapan anda!';
        return;
      }

      if (!APPS_SCRIPT_URL) {
        this.wishStatus = 'Ciri ucapan belum aktif lagi (Google Sheet belum disambung).';
        return;
      }

      this.submitting = true;
      this.wishStatus = '';
      try {
        await fetch(APPS_SCRIPT_URL, {
          method: 'POST',
          body: JSON.stringify({ name: this.wishForm.name, message: this.wishForm.message }),
        });
        this.wishes.push({ name: this.wishForm.name, message: this.wishForm.message });
        this.wishForm = { name: '', message: '', company: '' };
        this.wishStatus = 'Terima kasih atas ucapan anda!';
      } catch (err) {
        console.error('Failed to submit wish', err);
        this.wishStatus = 'Maaf, gagal menghantar. Sila cuba lagi.';
      } finally {
        this.submitting = false;
      }
    },
  };
}

// ---------------------------------------------------------------------------
// Falling petals — plain CSS + vanilla JS, adapted from reference/cherry-blossom.txt
// (a GSAP CodePen) without the GSAP dependency, per the PRD's noted tradeoff.
// ---------------------------------------------------------------------------

function startPetals() {
  const container = document.getElementById('petals-container');
  if (!container || container.dataset.started) return;
  container.dataset.started = 'true';

  const colors = ['#C9A66B', '#D8C7B0', '#E8A0A0'];

  function spawnPetal() {
    const petal = document.createElement('div');
    const size = 10 + Math.random() * 10;
    const duration = 8 + Math.random() * 6;
    const sway = (Math.random() - 0.5) * 200;

    petal.className = 'petal';
    petal.style.left = Math.random() * 100 + 'vw';
    petal.style.width = size + 'px';
    petal.style.height = size + 'px';
    petal.style.background = colors[Math.floor(Math.random() * colors.length)];
    petal.style.setProperty('--sway', sway + 'px');
    petal.style.animationDuration = duration + 's';

    petal.addEventListener('animationend', () => petal.remove());
    container.appendChild(petal);
  }

  // Spawn a petal periodically; stop after the page is closed/navigated away
  const intervalId = setInterval(spawnPetal, 700);
  window.addEventListener('beforeunload', () => clearInterval(intervalId));
}

// ---------------------------------------------------------------------------
// Scroll-reveal (Sections 3+) — reveals every .reveal descendant of a section
// together once REVEAL_FRACTION of that section's own height has scrolled up
// into view from the bottom of the viewport (counted from when the section
// first appears, not from when it's already fully on-screen).
//
// This recomputes the exact fraction on every scroll frame (rAF-throttled)
// rather than using IntersectionObserver's threshold-crossing callbacks — an
// earlier version used thresholds, which worked for Section 3 (tall, lots of
// text, so the crossing happened over a large scroll distance) but not for
// shorter sections: IntersectionObserver isn't guaranteed to fire at every
// fine-grained threshold step, and for a target that goes from 0% to fully
// visible over a small scroll distance, the browser can skip straight past
// several thresholds in one batch — so the first callback that does fire can
// already be well past 20%, reading as "triggered immediately." Checking on
// every scroll frame directly avoids that, regardless of section height.
// ---------------------------------------------------------------------------

function initSectionReveals() {
  const REVEAL_FRACTION = 0.4;

  const sections = Array.from(document.querySelectorAll('main section, main footer'))
    .map((section) => ({ section, targets: section.querySelectorAll('.reveal'), done: false }))
    .filter((s) => s.targets.length);

  if (!sections.length) return;

  function checkSections() {
    const viewportHeight = window.innerHeight;
    let remaining = false;

    sections.forEach((s) => {
      if (s.done) return;
      // Measured from the first .reveal target, not the <section> wrapper itself:
      // a section's own box can be much taller than its actual content (e.g. a
      // short glass-card centered in a full-height section via flex), so using
      // the section's own top/height could satisfy REVEAL_FRACTION before the
      // content is anywhere near the viewport — it'd already be faded in by the
      // time you actually scroll to it. The first target's position tracks the
      // real content instead.
      const rect = s.targets[0].getBoundingClientRect();
      const enteredFraction = (viewportHeight - rect.top) / rect.height;
      if (enteredFraction >= REVEAL_FRACTION) {
        s.targets.forEach((el) => el.classList.add('reveal-visible'));
        s.done = true;
      } else {
        remaining = true;
      }
    });

    if (!remaining) window.removeEventListener('scroll', onScroll);
  }

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      checkSections();
      ticking = false;
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  checkSections(); // catch anything already past the threshold on load
}

document.addEventListener('DOMContentLoaded', initSectionReveals);
