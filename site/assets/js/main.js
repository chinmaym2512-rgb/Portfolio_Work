/*
 * Chinmay Mandawat — portfolio interactions.
 * Behaviour preserved from the Google Stitch exports, hardened for production.
 *
 * CONTACT FORM ENDPOINT
 * ---------------------
 * Set FORM_ENDPOINT to a real form-service URL (e.g. Formspree / Web3Forms /
 * a serverless function) that accepts a JSON POST and returns a 2xx status.
 * The "Inquiry Received" screen is shown ONLY after that endpoint confirms.
 * While FORM_ENDPOINT is empty, submitting opens the visitor's email app with
 * the inquiry prefilled to Chinmay — no fake success is ever displayed.
 */
(function () {
  'use strict';

  var FORM_ENDPOINT = ''; // e.g. 'https://formspree.io/f/xxxxxxxx'
  var CONTACT_EMAIL = 'chinmaymandawat25@gmail.com';

  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var marquees = document.querySelectorAll('[data-marquee]');
  var bust = document.getElementById('hero-3d-bust');
  var sections = document.querySelectorAll('main > section, main > footer');
  sections.forEach(function (sec) { sec.classList.add('scroll-zoom-section'); });

  /* Hero portrait parallax + scroll-based section scaling + marquee drift.
     Same visual maths as the original export, but every value is eased
     toward its target with frame-rate-independent damping (the "butter"),
     layout is measured once per resize instead of every frame, and the
     rAF loop sleeps when everything has settled. */
  if (!prefersReducedMotion) {
    var sectionState = [];
    var measure = function () {
      sectionState = [];
      sections.forEach(function (sec) {
        sectionState.push({
          el: sec,
          top: sec.offsetTop,
          height: sec.offsetHeight,
          scale: 1
        });
      });
    };
    var bustY = 0, bustScale = 1, marqueeShift = 0, drift = 0, marqueeVisible = false, marqueePaused = false;
    var rafId = null, lastTime = 0;

    var frame = function (now) {
      var dt = Math.min(50, now - lastTime || 16.7);
      lastTime = now;
      /* damping factor: ~18%/frame at 60fps, identical feel at 120Hz */
      var k = 1 - Math.pow(0.86, dt / 16.7);
      var y = window.scrollY || document.documentElement.scrollTop;
      var vh = window.innerHeight || 900;
      var settled = true;

      if (bust) {
        var progress = Math.min(1, Math.max(0, y / vh));
        var targetY = y * 0.08;
        var targetScale = 1 + Math.sin(progress * Math.PI) * 0.14;
        bustY += (targetY - bustY) * k;
        bustScale += (targetScale - bustScale) * k;
        if (Math.abs(targetY - bustY) > 0.05 || Math.abs(targetScale - bustScale) > 0.0005) settled = false;
        bust.style.transform =
          'translate3d(0, ' + bustY.toFixed(2) + 'px, 0) scale(' + bustScale.toFixed(4) + ')';
      }

      var mobile = window.innerWidth < 640;
      sectionState.forEach(function (st) {
        var target = 1;
        if (!mobile && !(st.el.id === 'hero' && y <= 10)) {
          var centreDist = Math.abs(st.top + st.height / 2 - (y + vh / 2));
          var maxDist = vh * 0.85 + st.height / 2;
          target = 1 - Math.min(1, centreDist / Math.max(1, maxDist)) * 0.06;
        }
        st.scale += (target - st.scale) * k;
        if (Math.abs(target - st.scale) > 0.0004) settled = false;
        st.el.style.transform = 'translate3d(0,0,0) scale(' + st.scale.toFixed(4) + ')';
      });

      if (!marqueePaused) drift += dt * 0.012; /* gentle continuous drift, px/ms */
      var targetShift = y * 0.2 + drift;
      marqueeShift += (targetShift - marqueeShift) * k;
      if (marqueeVisible) settled = false;
      else if (Math.abs(targetShift - marqueeShift) > 0.05) settled = false;
      marquees.forEach(function (el) {
        var dir = parseFloat(el.dataset.marquee || '1');
        var shift = (marqueeShift * Math.abs(dir)) % 340;
        var x = dir >= 0 ? -shift : shift - 340;
        el.style.transform = 'translate3d(' + x.toFixed(2) + 'px, 0, 0)';
      });

      rafId = settled ? null : window.requestAnimationFrame(frame);
      if (settled) lastTime = 0;
    };
    var wake = function () {
      if (rafId === null) rafId = window.requestAnimationFrame(frame);
    };
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', function () { measure(); wake(); }, { passive: true });
    window.addEventListener('load', function () { measure(); wake(); });
    measure();
    wake();

    if ('IntersectionObserver' in window && marquees.length) {
      var mio = new IntersectionObserver(function (entries) {
        marqueeVisible = entries.some(function (e) { return e.isIntersecting; });
        if (marqueeVisible) wake();
      }, { rootMargin: '40px' });
      marquees.forEach(function (el) {
        mio.observe(el);
        el.addEventListener('mouseenter', function () { marqueePaused = true; });
        el.addEventListener('mouseleave', function () { marqueePaused = false; wake(); });
        el.addEventListener('focusin', function () { marqueePaused = true; });
        el.addEventListener('focusout', function () { marqueePaused = false; wake(); });
      });
    }

    /* Pause floating decorations while off-screen or tab hidden */
    var floaters = document.querySelectorAll('.float-3d-a, .float-3d-b');
    if ('IntersectionObserver' in window && floaters.length) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          entry.target.style.animationPlayState = entry.isIntersecting ? '' : 'paused';
        });
      }, { rootMargin: '80px' });
      floaters.forEach(function (el) { io.observe(el); });
    }
  }

  /* Mobile navigation drawer */
  var menuToggle = document.getElementById('mobile-menu-toggle');
  var menuDrawer = document.getElementById('mobile-nav-drawer');
  var menuIcon = document.getElementById('mobile-menu-icon');
  function setMenuOpen(open) {
    if (!menuDrawer || !menuToggle || !menuIcon) return;
    menuDrawer.classList.toggle('hidden', !open);
    menuDrawer.classList.toggle('flex', open);
    menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    menuIcon.textContent = open ? 'close' : 'menu';
  }
  if (menuToggle) {
    menuToggle.addEventListener('click', function () {
      setMenuOpen(menuToggle.getAttribute('aria-expanded') !== 'true');
    });
  }
  document.querySelectorAll('.mobile-nav-link').forEach(function (link) {
    link.addEventListener('click', function () { setMenuOpen(false); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setMenuOpen(false);
  });

  /* Expand / collapse project galleries (touch + click; hover kept on desktop) */
  document.querySelectorAll('.toggle-expand-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var card = btn.closest('.branding-expand-card');
      if (!card) return;
      var expanded = card.classList.toggle('is-expanded');
      btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      btn.textContent = expanded ? 'SHOW LESS' : 'EXPAND ALL';
    });
  });

  /* Work experience carousel arrows (desktop export) */
  var expTrack = document.getElementById('exp-track');
  function scrollExperience(direction) {
    if (!expTrack) return;
    var card = expTrack.querySelector('article');
    var step = card ? card.offsetWidth + 20 : 408;
    expTrack.scrollBy({ left: direction * step, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }
  var expPrev = document.getElementById('exp-prev');
  var expNext = document.getElementById('exp-next');
  if (expPrev) expPrev.addEventListener('click', function () { scrollExperience(-1); });
  if (expNext) expNext.addEventListener('click', function () { scrollExperience(1); });

  /* Project detail modal (native <dialog>: Escape + focus handling built in) */
  var details = {
    dell: {
      cat: '01 // ENTERPRISE',
      title: 'Dell Product Brochure',
      desc: 'Designed the Dell Technologies Bags and Cases product brochure — EcoLoop sustainability storytelling, features-at-a-glance anatomy, series lineup and a choose-the-right-case selector, in Dell\u2019s enterprise visual system.',
      impact: 'Turned a dense accessories catalogue into a scannable, sustainability-led brochure system for enterprise buyers.',
      img: 'assets/images/dell-bags-cases-cover.jpg',
      alt: 'Dell Technologies Bags and Cases flat-lay cover'
    },
    branding: {
      cat: '02 // BRANDING',
      title: 'Brand Identity & Packaging Suite',
      desc: 'End-to-end visual identity guidelines, typography hierarchy, tactile packaging, and print-ready brand collateral.',
      impact: 'Drove stronger retail shelf recognition and unified all digital and print brand touchpoints.',
      img: 'assets/images/nexhub-identity-grid.jpg',
      alt: 'NexHub enterprise brand identity, negative space logo grid, and stationery'
    },
    uiux: {
      cat: '03 // LOGO & BRANDING',
      title: 'BORNE \u2014 Coffee Shop Identity & Packaging',
      desc: 'Refined the Borne caf\u00e9 logo mark, custom B monogram geometry, warm espresso-and-pastel color system, and takeaway cup, pastry pouch, and carry bag packaging for Davao City.',
      impact: 'Elevated an everyday neighborhood coffee stop into a confident, cohesive brand carried from the storefront counter to the street.',
      img: 'assets/images/borne-wordmark-cover.jpg',
      alt: 'Borne Coffee Shop retro-geometric wordmark cover'
    },
    haven: {
      cat: '04 // UI/UX DESIGN',
      title: 'HAVEN \u2014 Smart Home Control Mobile App',
      desc: 'Designed an intuitive smart-home mobile experience featuring AI voice/chat assistance, real-time energy usage analytics, room-by-room device switching, and granular air-purifier telemetry.',
      impact: 'Unified multi-room climate, lighting, and energy monitoring into a calm, high-contrast mobile interface.',
      img: 'assets/images/haven-handheld-dashboard.jpg',
      alt: 'HAVEN Smart Home Control Mobile App handheld home dashboard'
    }
  };

  var modal = document.getElementById('project-modal');
  var lastTrigger = null;
  document.querySelectorAll('.open-project-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var d = details[btn.dataset.project];
      if (!d || !modal) return;
      lastTrigger = btn;
      document.getElementById('pm-cat').textContent = d.cat;
      document.getElementById('pm-title').textContent = d.title;
      document.getElementById('pm-desc').textContent = d.desc;
      document.getElementById('pm-impact').textContent = d.impact;
      var img = document.getElementById('pm-image');
      if (img) { img.src = d.img; img.alt = d.alt; }
      if (typeof modal.showModal === 'function') modal.showModal();
      else modal.setAttribute('open', '');
    });
  });
  var pmClose = document.getElementById('pm-close');
  if (pmClose) pmClose.addEventListener('click', function () { if (modal) modal.close(); });
  if (modal) {
    modal.addEventListener('click', function (e) {
      var r = modal.getBoundingClientRect();
      var inside = e.clientX >= r.left && e.clientX <= r.right &&
                   e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) modal.close();
    });
    modal.addEventListener('close', function () {
      if (lastTrigger) lastTrigger.focus();
    });
  }

  /* Contact form: real submission only, honest mailto fallback */
  var form = document.getElementById('visitor-inquiry-form');
  var success = document.getElementById('visitor-inquiry-success');
  var successTitle = document.getElementById('inq-success-title');
  var resetBtn = document.getElementById('inq-reset-btn');
  var status = document.getElementById('inq-form-status');

  function setStatus(message) {
    if (!status) return;
    status.textContent = message || '';
    status.classList.toggle('hidden', !message);
  }
  function field(id) { return document.getElementById(id); }
  function markInvalid(input, invalid) {
    if (!input) return;
    input.setAttribute('aria-invalid', invalid ? 'true' : 'false');
    input.style.borderColor = invalid ? 'rgba(232,121,249,0.9)' : '';
  }

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = field('inq-name'), email = field('inq-email'),
          scope = field('inq-scope'), timeline = field('inq-timeline'),
          brief = field('inq-brief');
      var data = {
        name: name.value.trim(),
        email: email.value.trim(),
        projectType: scope.value,
        timeline: timeline.value,
        brief: brief.value.trim()
      };

      var firstInvalid = null;
      [[name, !data.name],
       [email, !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)],
       [brief, !data.brief]].forEach(function (pair) {
        markInvalid(pair[0], pair[1]);
        if (pair[1] && !firstInvalid) firstInvalid = pair[0];
      });
      if (firstInvalid) {
        setStatus('Please add your name, a valid email address and a short project brief.');
        firstInvalid.focus();
        return;
      }

      var submitBtn = form.querySelector('button[type="submit"]');

      if (!FORM_ENDPOINT) {
        var subject = 'Project inquiry: ' + data.projectType + ' \u2014 ' + data.name;
        var body = 'Name: ' + data.name + '\nEmail: ' + data.email +
          '\nProject type: ' + data.projectType + '\nTimeline: ' + data.timeline +
          '\n\nProject brief:\n' + data.brief;
        window.location.href = 'mailto:' + CONTACT_EMAIL +
          '?subject=' + encodeURIComponent(subject) +
          '&body=' + encodeURIComponent(body);
        setStatus('Your email app should open with this inquiry prefilled \u2014 press send there and it reaches Chinmay directly. No email app? Write to ' + CONTACT_EMAIL + '.');
        return;
      }

      if (submitBtn) { submitBtn.disabled = true; submitBtn.style.opacity = '0.65'; }
      setStatus('Sending your inquiry\u2026');
      fetch(FORM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(data)
      }).then(function (res) {
        if (!res.ok) throw new Error('Submission failed (' + res.status + ')');
        if (successTitle) {
          successTitle.textContent = 'Thanks for reaching out, ' + data.name + '!';
        }
        form.classList.add('hidden');
        if (success) { success.classList.remove('hidden'); success.classList.add('flex'); }
      }).catch(function () {
        setStatus('That did not go through. Please try again, or email ' + CONTACT_EMAIL + ' directly.');
      }).finally(function () {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.style.opacity = ''; }
      });
    });

    ['inq-name', 'inq-email', 'inq-brief'].forEach(function (id) {
      var input = field(id);
      if (input) input.addEventListener('input', function () { markInvalid(input, false); });
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      if (form) { form.reset(); form.classList.remove('hidden'); }
      if (success) { success.classList.add('hidden'); success.classList.remove('flex'); }
      setStatus('');
      var name = field('inq-name');
      if (name) name.focus();
    });
  }

  /* High-res image lightbox: every project + featured image is clickable */
  var lightbox = document.createElement('dialog');
  lightbox.id = 'lightbox';
  lightbox.setAttribute('aria-label', 'Expanded project image');
  lightbox.innerHTML =
    '<figure>' +
      '<img id="lb-image" src="assets/images/dell-bags-cases-cover.jpg" alt="">' +
      '<figcaption class="lb-bar">' +
        '<button type="button" class="lb-btn" id="lb-prev" aria-label="Previous image">' +
          '<span class="material-symbols-outlined" aria-hidden="true">arrow_back</span></button>' +
        '<div class="lb-meta"><p class="lb-project" id="lb-project"></p>' +
        '<p class="lb-caption" id="lb-caption"></p></div>' +
        '<span class="lb-count" id="lb-count"></span>' +
        '<button type="button" class="lb-btn" id="lb-next" aria-label="Next image">' +
          '<span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span></button>' +
        '<button type="button" class="lb-btn" id="lb-close" aria-label="Close expanded image">' +
          '<span class="material-symbols-outlined" aria-hidden="true">close</span></button>' +
      '</figcaption>' +
    '</figure>';
  document.body.appendChild(lightbox);

  var lbImage = document.getElementById('lb-image');
  var lbProject = document.getElementById('lb-project');
  var lbCaption = document.getElementById('lb-caption');
  var lbCount = document.getElementById('lb-count');
  var lbGallery = [], lbIndex = 0, lbTrigger = null;

  function fullRes(img) {
    var src = img.getAttribute('src') || '';
    return src.replace(/-800(\.jpg)$/, '$1'); /* always the 1600px original */
  }
  function projectLabel(img) {
    var card = img.closest('.branding-expand-card');
    if (card) {
      var cat = card.querySelector('.text-label-mono, [class*="tracking"]');
      var title = card.querySelector('h3, h4');
      var parts = [];
      if (title) parts.push(title.textContent.trim());
      return parts.join(' ');
    }
    var label = img.closest('figure, a, button, div');
    var cap = label ? label.querySelector('span, p') : null;
    return cap ? cap.textContent.trim() : 'Featured Work';
  }
  function showLightbox(index) {
    lbIndex = (index + lbGallery.length) % lbGallery.length;
    var img = lbGallery[lbIndex];
    lbImage.src = fullRes(img);
    lbImage.alt = img.alt || '';
    lbProject.textContent = projectLabel(img);
    lbCaption.textContent = img.alt || '';
    lbCount.textContent = (lbIndex + 1) + ' / ' + lbGallery.length;
    /* preload neighbours so next/prev feels instant */
    [lbIndex - 1, lbIndex + 1].forEach(function (i) {
      var n = lbGallery[(i + lbGallery.length) % lbGallery.length];
      if (n) { var pre = new Image(); pre.src = fullRes(n); }
    });
  }
  function openLightbox(img) {
    var card = img.closest('.branding-expand-card');
    var all = card
      ? Array.prototype.slice.call(card.querySelectorAll('img'))
      : [img];
    /* Skip duplicate photos (02 reuses the stationery shot for letterhead) */
    var seen = {};
    lbGallery = all.filter(function (candidate) {
      var key = fullRes(candidate);
      if (seen[key]) return false;
      seen[key] = true;
      return true;
    });
    lbTrigger = img;
    var startIndex = 0;
    lbGallery.forEach(function (candidate, i) {
      if (fullRes(candidate) === fullRes(img)) startIndex = i;
    });
    showLightbox(startIndex);
    if (typeof lightbox.showModal === 'function') lightbox.showModal();
    else lightbox.setAttribute('open', '');
    document.getElementById('lb-close').focus();
  }
  document.getElementById('lb-prev').addEventListener('click', function () { showLightbox(lbIndex - 1); });
  document.getElementById('lb-next').addEventListener('click', function () { showLightbox(lbIndex + 1); });
  document.getElementById('lb-close').addEventListener('click', function () { lightbox.close(); });
  lightbox.addEventListener('click', function (e) {
    var r = lightbox.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
      lightbox.close();
    }
  });
  lightbox.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') showLightbox(lbIndex - 1);
    if (e.key === 'ArrowRight') showLightbox(lbIndex + 1);
  });
  var touchX = null;
  lightbox.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX; }, { passive: true });
  lightbox.addEventListener('touchend', function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 48) showLightbox(lbIndex + (dx < 0 ? 1 : -1));
    touchX = null;
  }, { passive: true });
  lightbox.addEventListener('close', function () {
    if (lbTrigger) lbTrigger.focus();
  });

  var zoomable = document.querySelectorAll(
    '#projects .branding-expand-card img, [data-marquee] img');
  zoomable.forEach(function (img) {
    img.classList.add('zoomable');
    img.setAttribute('tabindex', '0');
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', 'Expand image: ' + (img.alt || 'project image'));
    img.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation(); /* Dell images sit inside modal buttons */
      openLightbox(img);
    }, true);
    img.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        openLightbox(img);
      }
    });
  });

})();
