/* =========================================
   SUMMERHILL POOLS HOME PAGE JS
   Built by Must Cee | mustcee.com.au
   ========================================= */
// Home-specific JS, hero parallax (subtle)
document.addEventListener('DOMContentLoaded', () => {
  const heroImg = document.querySelector('.hero__img');
  if (!heroImg || window.innerWidth < 768) return;

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(() => {
        const scrolled = window.scrollY;
        heroImg.style.transform = `translateY(${scrolled * 0.25}px)`;
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });
});
