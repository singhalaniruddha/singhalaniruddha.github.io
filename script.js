// Nav shadow on scroll
const nav = document.getElementById('nav');
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 8);
}, { passive: true });

// Mobile nav toggle
const navToggle = document.getElementById('navToggle');
const navMobile = document.getElementById('navMobile');
navToggle.addEventListener('click', () => {
  const open = navMobile.classList.toggle('open');
  navToggle.setAttribute('aria-expanded', String(open));
});
navMobile.querySelectorAll('a').forEach(a => {
  a.addEventListener('click', () => {
    navMobile.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
  });
});

// Cycling role text in hero
const roles = ['data scientist', 'product analyst', 'ML practitioner'];
const roleEl = document.getElementById('roleCycle');
let roleIndex = 0;
if (roleEl) {
  setInterval(() => {
    roleIndex = (roleIndex + 1) % roles.length;
    roleEl.style.opacity = 0;
    setTimeout(() => {
      roleEl.textContent = roles[roleIndex];
      roleEl.style.opacity = 1;
    }, 200);
  }, 2600);
  roleEl.style.transition = 'opacity 0.2s ease';
}

// Count-up stats when impact section enters view
const statEls = document.querySelectorAll('.stat-num');
const animateStat = (el) => {
  if (el.dataset.static) {
    el.textContent = el.dataset.static;
    return;
  }
  const target = parseInt(el.dataset.target, 10);
  const suffix = el.dataset.suffix || '';
  const duration = 900;
  const start = performance.now();
  const step = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(eased * target) + suffix;
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};

const observer = new IntersectionObserver((entries, obs) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      animateStat(entry.target);
      obs.unobserve(entry.target);
    }
  });
}, { threshold: 0.5 });

statEls.forEach(el => observer.observe(el));

// Scroll-triggered data visualizations (bar charts, line charts, shrink bars, tile grids)
// Driven by direct inline-style writes rather than class toggling, so the
// transition already declared in CSS for each element reliably kicks in.
const vizEls = document.querySelectorAll('[data-viz]');
if (vizEls.length) {
  // Prime SVG line paths so they start fully "undrawn"
  vizEls.forEach(el => {
    if (!el.matches('.viz-line-chart')) return;
    el.querySelectorAll('.viz-path').forEach(path => {
      const len = path.getTotalLength();
      path.style.strokeDasharray = String(len);
      path.style.strokeDashoffset = String(len);
    });
  });

  const revealViz = (el) => {
    if (el.matches('.viz-bars')) {
      el.querySelectorAll('.viz-bar').forEach(bar => {
        bar.style.height = bar.style.getPropertyValue('--h');
      });
      el.querySelectorAll('.viz-bar-val').forEach(val => {
        val.style.opacity = '1';
      });
    } else if (el.matches('.viz-tiles')) {
      el.querySelectorAll('.viz-tile').forEach(tile => {
        if (tile.classList.contains('keep')) {
          tile.style.opacity = '1';
          tile.style.transform = 'scale(1.1)';
          tile.style.background = 'var(--accent)';
        } else {
          tile.style.opacity = '0.08';
          tile.style.transform = 'scale(0.78)';
        }
      });
    } else if (el.matches('.viz-shrink-wrap')) {
      const bar = el.querySelector('.viz-shrink-bar');
      if (bar) bar.style.width = bar.style.getPropertyValue('--target');
    } else if (el.matches('.viz-line-chart')) {
      el.querySelectorAll('.viz-path').forEach(p => { p.style.strokeDashoffset = '0'; });
      const dots = el.querySelectorAll('.viz-dot');
      const dotLabels = el.querySelectorAll('.viz-dot-label');
      setTimeout(() => {
        dots.forEach(d => { d.style.opacity = '1'; });
        dotLabels.forEach(l => { l.style.opacity = '1'; });
      }, 1200);
    }
  };

  const vizObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        revealViz(entry.target);
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.3 });

  vizEls.forEach(el => vizObserver.observe(el));
}

// Counting numbers embedded inside visualizations (supports decimals + counting down)
const vizCounters = document.querySelectorAll('.viz-counter');
const animateVizCounter = (el) => {
  const from = parseFloat(el.dataset.from);
  const to = parseFloat(el.dataset.to);
  const decimals = parseInt(el.dataset.decimals || '0', 10);
  const prefix = el.dataset.prefix || '';
  const suffix = el.dataset.suffix || '';
  const duration = 1100;
  const start = performance.now();
  const step = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const val = from + (to - from) * eased;
    el.textContent = prefix + val.toFixed(decimals) + suffix;
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};

const vizCounterObserver = new IntersectionObserver((entries, obs) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      animateVizCounter(entry.target);
      obs.unobserve(entry.target);
    }
  });
}, { threshold: 0.6 });

vizCounters.forEach(el => vizCounterObserver.observe(el));

// Count-up for stat numbers that are just authored as plain text (case-study
// hero stats, result-grid stats, homepage case-teaser stats). Parses the
// first number out of the string and animates 0 -> that number, leaving any
// surrounding text (%, ~, +, pp, "weeks", arrows, etc.) untouched as a
// static prefix/suffix. Falls back to a no-op (text stays as authored) if
// the string has no leading number to count, e.g. "Live A/B".
const animateGenericStat = (el) => {
  const original = el.textContent.trim();
  const match = original.match(/^(\D*)(\d[\d,]*(?:\.\d+)?)([\s\S]*)$/);
  if (!match) return;
  const [, prefix, numStr, suffix] = match;
  const decimals = numStr.includes('.') ? numStr.split('.')[1].length : 0;
  const target = parseFloat(numStr.replace(/,/g, ''));
  const duration = 1200;
  const start = performance.now();
  const step = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const val = target * eased;
    const formatted = decimals > 0
      ? val.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
      : Math.round(val).toLocaleString('en-US');
    el.textContent = prefix + formatted + suffix;
    if (progress < 1) {
      requestAnimationFrame(step);
    } else {
      el.textContent = original;
    }
  };
  el.textContent = prefix + (decimals > 0 ? (0).toFixed(decimals) : '0') + suffix;
  requestAnimationFrame(step);
};

const genericStatEls = document.querySelectorAll(
  '.case-hero-stat span, .case-result-grid .case-stat span, .case-teaser-stat span'
);

const genericStatObserver = new IntersectionObserver((entries, obs) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      animateGenericStat(entry.target);
      obs.unobserve(entry.target);
    }
  });
}, { threshold: 0.4 });

genericStatEls.forEach(el => genericStatObserver.observe(el));

// Generic fade-up reveal for section headers, cards and timeline entries
const revealEls = document.querySelectorAll('.reveal');
const revealObserver = new IntersectionObserver((entries, obs) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
      obs.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });

revealEls.forEach((el, i) => {
  el.style.transitionDelay = (i % 6) * 0.07 + 's';
  revealObserver.observe(el);
});
