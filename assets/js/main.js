/* ═══════════════ NAV ═══════════════ */
const navEl = document.getElementById('navbar');
if (navEl) {
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) navEl.classList.add('scrolled');
    else navEl.classList.remove('scrolled');
  }, { passive: true });
}

function toggleMobile() {
  const links = document.querySelector('.nav-links');
  const btn = document.querySelector('.mobile-toggle');
  if (!links) return;
  const isOpen = links.style.display === 'flex';
  links.style.display = isOpen ? 'none' : 'flex';
  if (btn) btn.setAttribute('aria-expanded', String(!isOpen));
  if (!isOpen) {
    links.style.position = 'absolute';
    links.style.top = '70px';
    links.style.right = '4%';
    links.style.background = 'white';
    links.style.padding = '1.5rem';
    links.style.flexDirection = 'column';
    links.style.boxShadow = '0 10px 40px rgba(0,0,0,0.1)';
  }
}

/* ═══════════════ SCROLL REVEALS ═══════════════ */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });

document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

const dividerTextEl = document.getElementById('dividerText');
if (dividerTextEl) {
  const dividerObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        dividerObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.4 });
  dividerObserver.observe(dividerTextEl);
}

const bookingSection = document.getElementById('booking');
if (bookingSection) {
  const bookingObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) entry.target.classList.add('in-view');
    });
  }, { threshold: 0.25 });
  bookingObserver.observe(bookingSection);
}

/* ═══════════════ MAGNETIC BUTTONS ═══════════════ */
document.querySelectorAll('.magnetic').forEach(btn => {
  btn.addEventListener('mousemove', (e) => {
    const r = btn.getBoundingClientRect();
    const x = e.clientX - r.left - r.width / 2;
    const y = e.clientY - r.top - r.height / 2;
    btn.style.transform = `translate(${x * 0.22}px, ${y * 0.32}px)`;
  });
  btn.addEventListener('mouseleave', () => { btn.style.transform = ''; });
});

/* ═══════════════ PARALLAX ═══════════════ */
const parallaxEls = document.querySelectorAll('.parallax-el');
if (parallaxEls.length) {
  function updateParallax() {
    parallaxEls.forEach(el => {
      const r = el.getBoundingClientRect();
      const center = r.top + r.height / 2 - window.innerHeight / 2;
      el.style.transform = `translateY(${center * -0.04}px)`;
    });
  }
  window.addEventListener('scroll', () => requestAnimationFrame(updateParallax), { passive: true });
}

/* ═══════════════ TESTIMONIAL CAROUSEL ═══════════════ */
(function initTestimonials() {
  const track = document.getElementById('testimonialTrack');
  const dotsWrap = document.getElementById('testimonialDots');
  if (!track || !dotsWrap) return;
  const quotes = Array.from(track.querySelectorAll('.testimonial-quote'));
  const isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  let index = 0;
  let timer = null;

  quotes.forEach((_, i) => {
    const dot = document.createElement('button');
    dot.className = 'testimonial-dot' + (i === 0 ? ' active' : '');
    dot.setAttribute('aria-label', 'Show testimonial ' + (i + 1));
    dot.addEventListener('click', () => { goTo(i); restart(); });
    dotsWrap.appendChild(dot);
  });
  const dots = Array.from(dotsWrap.children);
  track.setAttribute('aria-live', 'polite');

  function goTo(i) {
    quotes[index].classList.remove('active');
    dots[index].classList.remove('active');
    index = (i + quotes.length) % quotes.length;
    quotes[index].classList.add('active');
    dots[index].classList.add('active');
  }

  function next() { goTo(index + 1); }

  function start() {
    if (isTouch) return;
    timer = setInterval(next, 6000);
  }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }
  function restart() { stop(); start(); }

  track.addEventListener('mouseenter', stop);
  track.addEventListener('mouseleave', start);

  let touchStartX = 0;
  track.addEventListener('touchstart', (e) => { touchStartX = e.touches[0].clientX; }, { passive: true });
  track.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 40) { goTo(index + (dx < 0 ? 1 : -1)); }
  }, { passive: true });

  start();
})();

/* ═══════════════ FAQ ACCORDION ═══════════════ */
function toggleFaq(btn) {
  const item = btn.closest('.faq-item');
  const wasOpen = item.classList.contains('open');
  item.parentElement.querySelectorAll('.faq-item.open').forEach(el => el.classList.remove('open'));
  btn.setAttribute('aria-expanded', String(!wasOpen));
  if (!wasOpen) item.classList.add('open');
}

/* ═══════════════ MOBILE STICKY CTA ═══════════════ */
(function initStickyCta() {
  const bar = document.getElementById('stickyCta');
  const hero = document.getElementById('cinematic-hero') || document.querySelector('.page-header');
  const booking = document.getElementById('booking');
  if (!bar || !hero) return;
  let heroPassed = false;
  let bookingVisible = !booking;

  new IntersectionObserver((entries) => {
    entries.forEach(entry => { heroPassed = !entry.isIntersecting && entry.boundingClientRect.top < 0; });
    update();
  }, { threshold: 0 }).observe(hero);

  if (booking) {
    new IntersectionObserver((entries) => {
      entries.forEach(entry => { bookingVisible = entry.isIntersecting; });
      update();
    }, { threshold: 0.15 }).observe(booking);
  }

  function update() {
    bar.classList.toggle('visible', heroPassed && !bookingVisible);
  }
})();

/* ═══════════════ LIGHTBOX ═══════════════ */
let lastFocusedBeforeLightbox = null;
function openLightbox(src, alt) {
  const lb = document.getElementById('lightbox');
  const img = document.getElementById('lightboxImg');
  if (!lb || !img) return;
  lastFocusedBeforeLightbox = document.activeElement;
  img.src = src;
  img.alt = alt || 'Enlarged view';
  lb.classList.add('active');
  document.body.style.overflow = 'hidden';
  const closeBtn = lb.querySelector('.lightbox-close');
  if (closeBtn) closeBtn.focus();
}
function closeLightbox() {
  const lb = document.getElementById('lightbox');
  if (!lb) return;
  lb.classList.remove('active');
  document.body.style.overflow = '';
  if (lastFocusedBeforeLightbox) lastFocusedBeforeLightbox.focus();
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLightbox(); });

/* ═══════════════ BOOKING FORM ═══════════════ */
function validateField(group, input) {
  let message = '';
  if (input.validity.valueMissing) {
    message = 'This field is required.';
  } else if (input.validity.typeMismatch && input.type === 'email') {
    message = 'Enter a valid email address.';
  } else if (input.validity.typeMismatch && input.type === 'tel') {
    message = 'Enter a valid phone number.';
  }
  const errorEl = group.querySelector('.form-error');
  if (message) {
    group.classList.add('has-error');
    if (errorEl) errorEl.textContent = message;
  } else {
    group.classList.remove('has-error');
  }
  return !message;
}

function initFormValidation(form) {
  if (!form) return;
  form.querySelectorAll('.form-group').forEach(group => {
    const input = group.querySelector('input, select, textarea');
    if (!input || !input.hasAttribute('required')) return;
    if (!group.querySelector('.form-error')) {
      const err = document.createElement('span');
      err.className = 'form-error';
      err.setAttribute('role', 'alert');
      group.appendChild(err);
    }
    input.addEventListener('blur', () => validateField(group, input));
  });
}

function handleSubmit(e) {
  e.preventDefault();
  const form = document.getElementById('bookingForm');
  const success = document.getElementById('formSuccess');
  if (!form) return;

  let allValid = true;
  form.querySelectorAll('.form-group').forEach(group => {
    const input = group.querySelector('input, select, textarea');
    if (input && input.hasAttribute('required')) {
      if (!validateField(group, input)) allValid = false;
    }
  });
  if (!allValid) {
    const firstError = form.querySelector('.form-group.has-error input, .form-group.has-error select, .form-group.has-error textarea');
    if (firstError) firstError.focus();
    return;
  }

  const formData = new FormData(form);
  const data = Object.fromEntries(formData.entries());
  data.submittedAt = new Date().toISOString();

  const bookings = JSON.parse(localStorage.getItem('mona_bookings') || '[]');
  bookings.push(data);
  localStorage.setItem('mona_bookings', JSON.stringify(bookings));

  form.style.display = 'none';
  if (success) {
    success.classList.add('visible');
    success.setAttribute('tabindex', '-1');
    success.focus();
  }
}

initFormValidation(document.getElementById('bookingForm'));

/* ═══════════════ SERVICE CARD -> BOOKING DEEP LINK ═══════════════ */
document.querySelectorAll('.service-card[data-service]').forEach(card => {
  card.addEventListener('click', (e) => {
    if (card.tagName === 'A' && card.getAttribute('href') && card.getAttribute('href').includes('booking.html')) return;
  });
});

(function prefillServiceFromQuery() {
  const select = document.getElementById('service');
  if (!select) return;
  const params = new URLSearchParams(window.location.search);
  const service = params.get('service');
  if (service && select.querySelector(`option[value="${service}"]`)) {
    select.value = service;
  }
})();
