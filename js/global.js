/* =========================================
   SUMMERHILL POOLS GLOBAL JS
   Built by Must Cee | mustcee.com.au
   ========================================= */

document.addEventListener('DOMContentLoaded', () => {

  /* --- NAV SCROLL BEHAVIOUR --- */
  const nav = document.querySelector('.nav');
  if (nav) {
    const onScroll = () => {
      nav.classList.toggle('scrolled', window.scrollY > 40);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* --- HAMBURGER MOBILE NAV --- */
  const hamburger = document.querySelector('.nav__hamburger');
  const mobileNav = document.querySelector('.nav__mobile');
  if (hamburger && mobileNav) {
    /* Lock without moving anything. Repositioning the body makes iOS Safari
       re-expand its collapsed toolbar, which visibly shifts the page as the
       menu opens. Instead the page is left exactly where it is and touch /
       wheel scrolling is intercepted while the menu is open. */
    const blockScroll = (e) => {
      if (mobileNav.scrollHeight > mobileNav.clientHeight + 2 && mobileNav.contains(e.target)) {
        return; // tiny screens: let the panel itself scroll if it ever must
      }
      e.preventDefault();
    };
    let heldY = 0;
    const reclamp = () => {
      if (window.scrollY !== heldY) window.scrollTo(0, heldY);
    };
    const lockPage = () => {
      heldY = window.scrollY;
      document.documentElement.classList.add('no-scroll');
      document.addEventListener('touchmove', blockScroll, { passive: false });
      document.addEventListener('wheel', blockScroll, { passive: false });
      window.addEventListener('scroll', reclamp, { passive: true });
    };
    const unlockPage = () => {
      document.documentElement.classList.remove('no-scroll');
      document.removeEventListener('touchmove', blockScroll);
      document.removeEventListener('wheel', blockScroll);
      window.removeEventListener('scroll', reclamp);
    };

    const setMenu = (open) => {
      mobileNav.classList.toggle('open', open);
      hamburger.classList.toggle('open', open);
      hamburger.setAttribute('aria-expanded', open);
      hamburger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      if (nav) nav.classList.toggle('menu-open', open);
      if (open) { lockPage(); } else { unlockPage(); }
    };

    hamburger.addEventListener('click', () => {
      setMenu(!mobileNav.classList.contains('open'));
    });
    mobileNav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => setMenu(false));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileNav.classList.contains('open')) setMenu(false);
    });
  }

  /* --- ACTIVE NAV LINK --- */
  const currentPath = window.location.pathname;
  document.querySelectorAll('.nav__links a, .nav__mobile a').forEach(link => {
    const href = link.getAttribute('href');
    if (href && (currentPath.endsWith(href) || (href === 'index.html' && currentPath === '/'))) {
      link.classList.add('active');
    }
  });

  /* --- FADE-IN ON SCROLL --- */
  const fadeEls = document.querySelectorAll('.fade-in');
  if (fadeEls.length && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    fadeEls.forEach(el => observer.observe(el));
  } else {
    fadeEls.forEach(el => el.classList.add('visible'));
  }

  /* --- COUNTER ANIMATION (stats section) --- */
  const counters = document.querySelectorAll('[data-count]');
  if (counters.length && 'IntersectionObserver' in window) {
    const countObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          countObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });
    counters.forEach(el => countObserver.observe(el));
  }

  function animateCounter(el) {
    const target = parseInt(el.dataset.count, 10);
    const suffix = el.dataset.suffix || '';
    const duration = 1800;
    const start = performance.now();
    const update = (now) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(eased * target) + suffix;
      if (progress < 1) requestAnimationFrame(update);
    };
    requestAnimationFrame(update);
  }

});

/* CSS for fade-in (injected so it works everywhere) */
const style = document.createElement('style');
style.textContent = `
  .fade-in {
    opacity: 0;
    transform: translateY(24px);
    transition: opacity 0.7s ease, transform 0.7s ease;
  }
  .fade-in.visible {
    opacity: 1;
    transform: translateY(0);
  }
  .fade-in:nth-child(2) { transition-delay: 0.1s; }
  .fade-in:nth-child(3) { transition-delay: 0.2s; }
  .fade-in:nth-child(4) { transition-delay: 0.3s; }
  .fade-in:nth-child(5) { transition-delay: 0.4s; }
`;
document.head.appendChild(style);
