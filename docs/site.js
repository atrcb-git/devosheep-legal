// The hero's Amen button plays the app's morning: night and locked apps, then day and free apps.
const hero = document.querySelector('.hero');
const amen = document.getElementById('amen');
const status = document.getElementById('lockStatus');
const sub = document.getElementById('lockSub');
amen.addEventListener('click', () => {
  const day = hero.classList.toggle('day');
  amen.setAttribute('aria-pressed', day);
  amen.textContent = day ? 'Try it again' : 'Say Amen';
  status.textContent = day ? 'Your apps are free' : '4 apps are waiting';
  sub.textContent = day ? 'Devotion done at 6:14. Have a blessed day.' : "Locked since 6:00. Today's devotion opens them.";
  document.querySelector('meta[name=theme-color]').content = day ? '#ffffff' : '#2A2362';
});

// Each section's parts rise in once as they come into view.
const io = new IntersectionObserver(entries => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}, { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('.reveal').forEach((el, i) => {
  el.style.transitionDelay = `${(i % 4) * 80}ms`;
  io.observe(el);
});
