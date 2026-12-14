(() => {
  'use strict';

  // Always start from the very top (prevent browser scroll restoration across reloads)
  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  window.scrollTo({ top: 0, behavior: 'instant' });

  // --- Toast Helper ---
  const toastContainer = document.getElementById('toast-container');
  function showToast(message, type = 'success') {
    if (!toastContainer) return;
    const toast = document.createElement('div');
    toast.className =
      'toast-item pointer-events-auto flex items-center gap-2 rounded-full px-4 py-2.5 text-xs sm:text-sm font-medium shadow-xl border backdrop-blur-md opacity-0 translate-y-2';
    if (type === 'error') {
      toast.style.backgroundColor = 'rgba(127, 29, 29, 0.95)';
      toast.style.borderColor = 'rgba(252, 165, 165, 0.45)';
      toast.style.color = '#fecaca';
    } else {
      toast.style.backgroundColor = 'rgba(104, 14, 14, 0.95)';
      toast.style.borderColor = 'rgba(233, 206, 158, 0.55)';
      toast.style.color = 'rgb(233, 206, 158)';
    }
    toast.textContent = message;
    toastContainer.appendChild(toast);

    requestAnimationFrame(() => {
      toast.classList.remove('opacity-0', 'translate-y-2');
    });

    setTimeout(() => {
      toast.classList.add('opacity-0', '-translate-y-2');
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  }

  // --- Parallax Background ---
  const bgTop = document.getElementById('parallax-bg-top');
  const bgBottom = document.getElementById('parallax-bg-bottom');
  let ticking = false;

  function updateParallax() {
    const y = window.scrollY || 0;
    if (bgTop) {
      bgTop.style.transform = `translate(-50%, ${Math.round(y * 0.06 * 10) / 10}px)`;
    }
    if (bgBottom) {
      bgBottom.style.transform = `translate(-50%, ${Math.round(y * 0.02 * 10) / 10}px) scaleY(-1)`;
    }
    ticking = false;
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        requestAnimationFrame(updateParallax);
        ticking = true;
      }
    },
    { passive: true }
  );

  // --- 3D Coverflow Photo Carousel & Lightbox ---
  const GALLERY_IMAGES = [
    'assets/images/album/optimized/0919-vip-khanh-hoa-van-chinh.jpg',
    'assets/images/album/optimized/0956-vip-khanh-hoa-van-chinh.jpg',
    'assets/images/album/optimized/1001-vip-khanh-hoa-van-chinh.jpg',
    'assets/images/album/optimized/1068-vip-khanh-hoa-van-chinh.jpg',
    'assets/images/album/optimized/1078-vip-khanh-hoa-van-chinh.jpg',
    'assets/images/album/optimized/1096-vip-khanh-hoa-van-chinh.jpg',
  ];

  let currentSlide = 0;
  const slideEls = Array.from(document.querySelectorAll('[data-carousel-slide]'));
  const dotEls = Array.from(document.querySelectorAll('[data-carousel-dot]'));
  const prevBtn = document.getElementById('carousel-prev');
  const nextBtn = document.getElementById('carousel-next');
  const carouselViewport = document.getElementById('carousel-viewport');
  const lightboxDialog = document.getElementById('lightbox-modal');

  function normalizeOffset(index, active, total) {
    let diff = index - active;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  }

  function renderCarousel() {
    const total = slideEls.length;
    slideEls.forEach((el, idx) => {
      const offset = normalizeOffset(idx, currentSlide, total);
      const abs = Math.abs(offset);
      const translateX = offset * 60;
      const translateZ = -abs * 150;
      const rotateY = offset * 45;
      const scale = Math.max(0.55, 1 - abs * 0.15);
      const opacity = abs === 0 ? 1 : abs === 1 ? 0.75 : abs === 2 ? 0.5 : 0;
      const zIndex = 100 - abs;

      el.style.transform = `translateX(${translateX}%) translateZ(${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`;
      el.style.opacity = String(opacity);
      el.style.zIndex = String(zIndex);
      el.style.pointerEvents = abs <= 2 ? 'auto' : 'none';

      if (abs === 0) {
        el.classList.add('ring-2', 'ring-white/30');
      } else {
        el.classList.remove('ring-2', 'ring-white/30');
      }
    });

    dotEls.forEach((dot, idx) => {
      if (idx === currentSlide) {
        dot.className = 'rounded-full transition-all duration-300 w-6 h-2 bg-current opacity-70';
      } else {
        dot.className = 'rounded-full transition-all duration-300 w-2 h-2 bg-current opacity-25 hover:opacity-40';
      }
    });
  }

  function preloadImage(index) {
    const image = new Image();
    image.decoding = 'async';
    image.src = GALLERY_IMAGES[((index % GALLERY_IMAGES.length) + GALLERY_IMAGES.length) % GALLERY_IMAGES.length];
  }

  function goToSlide(index) {
    const total = GALLERY_IMAGES.length;
    currentSlide = ((index % total) + total) % total;
    renderCarousel();
  }

  // Auto-slide with hold pause & 1-minute inactivity resume
  const SLIDE_INTERVAL_MS = 3500;
  const SLIDE_INACTIVITY_RESUME_MS = 60000; // 1 minute
  let slideIntervalId = null;
  let slideResumeTimeoutId = null;
  let isHoldingSlide = false;

  const envelopeOverlay = document.getElementById('envelope-overlay');
  const openInvitationBtn = document.getElementById('open-invitation-btn');
  const invitationWrapper = document.getElementById('invitation-wrapper');
  const musicFloatingWrap = document.getElementById('music-floating-wrap');
  let isInvitationOpened = !envelopeOverlay;

  function stopAutoSlide() {
    if (slideIntervalId !== null) {
      clearInterval(slideIntervalId);
      slideIntervalId = null;
    }
  }

  function startAutoSlide() {
    stopAutoSlide();
    if (!isInvitationOpened || isHoldingSlide) return;
    slideIntervalId = setInterval(() => {
      if (isHoldingSlide) return;
      if (lightboxDialog && lightboxDialog.open) return;
      goToSlide(currentSlide + 1);
    }, SLIDE_INTERVAL_MS);
  }

  function registerSlideInteraction(isHoldStart = false) {
    if (isHoldStart) {
      isHoldingSlide = true;
    }
    stopAutoSlide();
    if (slideResumeTimeoutId !== null) {
      clearTimeout(slideResumeTimeoutId);
    }
    slideResumeTimeoutId = setTimeout(() => {
      isHoldingSlide = false;
      startAutoSlide();
    }, SLIDE_INACTIVITY_RESUME_MS);
  }

  function releaseSlideHold() {
    if (!isHoldingSlide) return;
    isHoldingSlide = false;
    // Keep the 1-minute inactivity timer running from the moment of release
    if (slideResumeTimeoutId !== null) {
      clearTimeout(slideResumeTimeoutId);
    }
    slideResumeTimeoutId = setTimeout(() => {
      startAutoSlide();
    }, SLIDE_INACTIVITY_RESUME_MS);
  }

  slideEls.forEach((el, idx) => {
    // Hold detection on each photo
    el.addEventListener('pointerdown', () => registerSlideInteraction(true));
    el.addEventListener('pointerup', releaseSlideHold);
    el.addEventListener('pointercancel', releaseSlideHold);
    el.addEventListener('pointerleave', releaseSlideHold);

    el.addEventListener('click', () => {
      registerSlideInteraction(false);
      if (idx === currentSlide) {
        openLightbox(idx);
      } else {
        goToSlide(idx);
      }
    });
  });

  dotEls.forEach((dot, idx) => {
    dot.addEventListener('click', () => {
      registerSlideInteraction(false);
      goToSlide(idx);
    });
  });

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      registerSlideInteraction(false);
      goToSlide(currentSlide - 1);
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      registerSlideInteraction(false);
      goToSlide(currentSlide + 1);
    });
  }

  if (carouselViewport) {
    let touchStartX = 0;
    carouselViewport.addEventListener(
      'touchstart',
      (e) => {
        touchStartX = e.changedTouches[0].clientX;
        registerSlideInteraction(true);
      },
      { passive: true }
    );
    carouselViewport.addEventListener(
      'touchend',
      (e) => {
        releaseSlideHold();
        const dx = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(dx) > 40) {
          registerSlideInteraction(false);
          goToSlide(dx < 0 ? currentSlide + 1 : currentSlide - 1);
        }
      },
      { passive: true }
    );
  }

  renderCarousel();
  // Decode the next images while the browser is idle so changing slides stays smooth.
  const schedulePreload = window.requestIdleCallback || ((callback) => setTimeout(callback, 250));
  schedulePreload(() => {
    for (let offset = 1; offset < GALLERY_IMAGES.length; offset += 1) {
      preloadImage(currentSlide + offset);
    }
  });
  startAutoSlide();

  // --- Lightbox Modal ---
  const lightboxImg = document.getElementById('lightbox-image');
  const lightboxCounter = document.getElementById('lightbox-counter');
  const lightboxPrev = document.getElementById('lightbox-prev');
  const lightboxNext = document.getElementById('lightbox-next');
  const lightboxClose = document.getElementById('lightbox-close');
  const lightboxThumbs = Array.from(document.querySelectorAll('[data-lightbox-thumb]'));
  let lightboxIndex = 0;

  function renderLightbox() {
    if (!lightboxImg || !lightboxCounter) return;
    lightboxImg.src = GALLERY_IMAGES[lightboxIndex];
    lightboxImg.alt = `Ảnh cưới ${lightboxIndex + 1}`;
    lightboxCounter.textContent = `${lightboxIndex + 1} / ${GALLERY_IMAGES.length}`;

    lightboxThumbs.forEach((thumb, idx) => {
      if (idx === lightboxIndex) {
        thumb.classList.add('scale-105', 'shadow-lg');
        thumb.classList.remove('opacity-60', 'hover:opacity-100');
        thumb.style.outline = 'rgb(233, 206, 158) solid 2px';
        thumb.style.outlineOffset = '2px';
        thumb.setAttribute('aria-current', 'true');
      } else {
        thumb.classList.remove('scale-105', 'shadow-lg');
        thumb.classList.add('opacity-60', 'hover:opacity-100');
        thumb.style.outline = 'none';
        thumb.removeAttribute('aria-current');
      }
    });
  }

  function openLightbox(index) {
    lightboxIndex = index;
    renderLightbox();
    if (lightboxDialog && !lightboxDialog.open) {
      lightboxDialog.showModal();
    }
  }

  function stepLightbox(delta) {
    registerSlideInteraction(false);
    const total = GALLERY_IMAGES.length;
    lightboxIndex = ((lightboxIndex + delta) % total + total) % total;
    renderLightbox();
  }

  if (lightboxPrev) lightboxPrev.addEventListener('click', () => stepLightbox(-1));
  if (lightboxNext) lightboxNext.addEventListener('click', () => stepLightbox(1));
  if (lightboxClose && lightboxDialog) {
    lightboxClose.addEventListener('click', () => lightboxDialog.close());
  }
  lightboxThumbs.forEach((thumb, idx) => {
    thumb.addEventListener('click', () => {
      registerSlideInteraction(false);
      lightboxIndex = idx;
      renderLightbox();
    });
  });

  if (lightboxDialog) {
    lightboxDialog.addEventListener('click', (e) => {
      if (e.target === lightboxDialog || e.target.id === 'lightbox-stage') {
        lightboxDialog.close();
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (lightboxDialog && lightboxDialog.open) {
      if (e.key === 'ArrowLeft') stepLightbox(-1);
      else if (e.key === 'ArrowRight') stepLightbox(1);
    }
  });

  // --- Map Switcher (Nhà Trai / Nhà Gái) ---
  const MAP_VENUES = {
    groom: {
      label: 'Tư Gia Nhà Trai: Ngõ 12, Phố Việt Thắng, Phường Việt Hòa, TP Hải Dương',
      query: '20.9495990,106.2956858',
      embedUrl:
        'https://www.google.com/maps/embed?pb=!1m26!1m12!1m3!1d158598.70260054583!2d106.10851515734859!3d20.938633997906358!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!4m11!3e0!4m5!1s0x3135ab128da87f09%3A0x6065b8f5fae02ec7!2zMjY2IMSQ4buZaSBD4bqlbiwgTmfhu41jIEjDoCwgSMOgIE7hu5lpLCBWaeG7h3QgTmFt!3m2!1d21.0362609!2d105.81588909999999!4m3!3m2!1d20.949599!2d106.2956858!5e0!3m2!1svi!2s!4v1796821209267!5m2!1svi!2s',
    },
    bride: {
      label: 'Tư Gia Nhà Gái: Thôn Tân Nghĩa, Xã Văn Giang, Tỉnh Hưng Yên',
      query: '20.909635,105.942845',
      embedUrl:
        'https://www.google.com/maps/embed?pb=!1m26!1m12!1m3!1d75092.60230687268!2d105.87439150200926!3d20.990034498816744!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!4m11!3e0!4m5!1s0x3135ab128da87f09%3A0x6065b8f5fae02ec7!2zMjY2IMSQ4buZaSBD4bqlbiwgTmfhu41jIEjDoCwgSMOgIE7hu5lpLCBWaeG7h3QgTmFt!3m2!1d21.0362609!2d105.81588909999999!4m3!3m2!1d20.909634999999998!2d105.94284499999999!5e0!3m2!1svi!2s!4v1796821144826!5m2!1svi!2s',
    },
  };

  const mapTabGroom = document.getElementById('map-tab-groom');
  const mapTabBride = document.getElementById('map-tab-bride');
  const mapAddressText = document.getElementById('map-address-text');
  const mapIframe = document.getElementById('map-iframe');
  const mapDirectionsLink = document.getElementById('map-directions-link');

  function selectVenue(side) {
    const venue = MAP_VENUES[side];
    if (!venue) return;
    if (mapAddressText) mapAddressText.textContent = venue.label;
    if (mapIframe) {
      mapIframe.src = venue.embedUrl;
    }
    if (mapDirectionsLink) {
      mapDirectionsLink.href = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(venue.query)}`;
    }

    if (mapTabGroom && mapTabBride) {
      const activeStyle = {
        bg: 'rgb(233, 206, 158)',
        color: 'rgb(85, 63, 24)',
        border: 'rgb(233, 206, 158)',
      };
      const inactiveStyle = {
        bg: 'transparent',
        color: 'rgb(233, 206, 158)',
        border: 'rgba(233, 206, 158, 0.4)',
      };
      const applyBtnStyle = (btn, s) => {
        btn.style.backgroundColor = s.bg;
        btn.style.color = s.color;
        btn.style.borderColor = s.border;
      };
      applyBtnStyle(mapTabGroom, side === 'groom' ? activeStyle : inactiveStyle);
      applyBtnStyle(mapTabBride, side === 'bride' ? activeStyle : inactiveStyle);
    }
  }

  if (mapTabGroom) mapTabGroom.addEventListener('click', () => selectVenue('groom'));
  if (mapTabBride) mapTabBride.addEventListener('click', () => selectVenue('bride'));

  // --- RSVP Modal ---
  const rsvpBtn = document.getElementById('open-rsvp-btn');
  const rsvpModal = document.getElementById('rsvp-modal');
  const rsvpClose = document.getElementById('rsvp-close');
  const rsvpForm = document.getElementById('rsvp-form');

  if (rsvpBtn && rsvpModal) {
    rsvpBtn.addEventListener('click', () => rsvpModal.showModal());
  }
  if (rsvpClose && rsvpModal) {
    rsvpClose.addEventListener('click', () => rsvpModal.close());
  }
  if (rsvpModal) {
    rsvpModal.addEventListener('click', (e) => {
      if (e.target === rsvpModal) rsvpModal.close();
    });
  }
  if (rsvpForm && rsvpModal) {
    rsvpForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const formData = new FormData(rsvpForm);
      const entry = {
        name: String(formData.get('name') || '').trim(),
        attending: String(formData.get('attending') || 'yes'),
        guests: Number(formData.get('guests') || 1),
        side: String(formData.get('side') || 'groom'),
        note: String(formData.get('note') || '').trim(),
        submittedAt: new Date().toISOString(),
      };
      if (!entry.name) {
        showToast('Vui lòng nhập họ tên của bạn.', 'error');
        return;
      }
      try {
        const existing = JSON.parse(localStorage.getItem('thiepcuoi_rsvps_vckh') || '[]');
        existing.unshift(entry);
        localStorage.setItem('thiepcuoi_rsvps_vckh', JSON.stringify(existing));
      } catch (_) {}

      rsvpForm.reset();
      rsvpModal.close();
      showToast(
        entry.attending === 'yes'
          ? `Cảm ơn ${entry.name} đã xác nhận tham dự!`
          : `Cảm ơn ${entry.name} đã gửi phản hồi!`
      );
    });
  }

  // --- QR Download ---

  document.querySelectorAll('[data-download-qr]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const src = btn.getAttribute('data-download-qr');
      const filename = btn.getAttribute('data-filename') || 'qr-mung-cuoi.png';
      if (!src) return;
      const a = document.createElement('a');
      a.href = src;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast('Đang tải xuống mã QR...');
    });
  });

  // --- Guestbook ("Sổ lưu bút") ---
  const DEFAULT_WISHES = [
    {
      name: 'Bạn thân Chú Rể',
      timestamp: '03/12/2026',
      message: 'Chúc Văn Chính & Khánh Hòa trăm năm hạnh phúc, sớm đón tin vui nhé!',
    },
    {
      name: 'Hội bạn Cô Dâu',
      timestamp: '02/12/2026',
      message: 'Chúc hai bạn mãi mãi yêu thương nhau như ngày đầu tiên, gia đình luôn ngập tràn tiếng cười!',
    },
  ];

  const AI_WISH_PRESETS = [
    'Chúc hai bạn Văn Chính & Khánh Hòa trăm năm hạnh phúc, thủy chung son sắt, sớm đón thiên thần nhỏ đáng yêu!',
    'Chúc mừng hạnh phúc đôi uyên ương! Mong hai bạn luôn nắm chặt tay nhau đi qua mọi chặng đường cuộc đời.',
    'Chúc tân lang tân nương bách niên giai lão, gia đình luôn rộn rã tiếng cười và ngập tràn yêu thương.',
    'Hôm nay là ngày tuyệt vời nhất của hai bạn. Chúc Văn Chính & Khánh Hòa mãi hạnh phúc như thuở ban đầu!',
    'Chúc hai bạn trăm năm hạnh phúc, vạn sự như ý, gia đình mãi ấm êm!',
  ];

  const guestbookList = document.getElementById('guestbook-list');
  const guestbookForm = document.getElementById('guestbook-form');
  const guestNameInput = document.getElementById('guest-name-input');
  const guestWishInput = document.getElementById('guest-wish-input');
  const aiWishBtn = document.getElementById('ai-wish-btn');
  let aiPresetIndex = 0;

  function formatTimestamp(date) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getHours()}:${pad(date.getMinutes())}:${pad(date.getSeconds())} ${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;
  }

  function getSavedWishes() {
    try {
      return JSON.parse(localStorage.getItem('thiepcuoi_wishes_vckh') || '[]');
    } catch (_) {
      return [];
    }
  }

  function renderWishes() {
    if (!guestbookList) return;
    const allWishes = [...getSavedWishes(), ...DEFAULT_WISHES];
    guestbookList.innerHTML = '';

    allWishes.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'rounded-xl border p-4 text-sm shadow';
      card.style.borderColor = 'rgba(233, 206, 158, 0.4)';
      card.style.backgroundColor = 'rgba(255, 255, 255, 0.11)';

      const header = document.createElement('div');
      header.className = 'flex items-start justify-between gap-2';

      const nameEl = document.createElement('span');
      nameEl.className = 'font-semibold';
      nameEl.style.color = 'rgb(233, 206, 158)';
      nameEl.textContent = item.name;

      const timeEl = document.createElement('span');
      timeEl.className = 'text-xs opacity-70 shrink-0';
      timeEl.textContent = item.timestamp;

      header.appendChild(nameEl);
      header.appendChild(timeEl);

      const msgEl = document.createElement('p');
      msgEl.className = 'mt-2 leading-relaxed whitespace-pre-line';
      msgEl.textContent = item.message;

      card.appendChild(header);
      card.appendChild(msgEl);
      guestbookList.appendChild(card);
    });
  }

  if (aiWishBtn && guestWishInput) {
    aiWishBtn.addEventListener('click', () => {
      guestWishInput.value = AI_WISH_PRESETS[aiPresetIndex % AI_WISH_PRESETS.length];
      aiPresetIndex += 1;
      guestWishInput.focus();
      showToast('Đã gợi ý lời chúc!');
    });
  }

  if (guestbookForm && guestNameInput && guestWishInput) {
    guestbookForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = guestNameInput.value.trim();
      const message = guestWishInput.value.trim();
      if (!name || !message) {
        showToast('Vui lòng nhập tên và lời chúc.', 'error');
        return;
      }
      const newWish = {
        name,
        message,
        timestamp: formatTimestamp(new Date()),
      };
      try {
        const saved = getSavedWishes();
        saved.unshift(newWish);
        localStorage.setItem('thiepcuoi_wishes_vckh', JSON.stringify(saved));
      } catch (_) {}

      guestbookForm.reset();
      renderWishes();
      showToast('Cảm ơn bạn đã gửi lời chúc!');
    });
  }

  renderWishes();

  // --- Background Music Player (Auto-play on open / first interaction) ---
  const musicAudio = document.getElementById('bg-music');
  const musicBtn = document.getElementById('music-toggle-btn');
  const musicIconNote = document.getElementById('music-icon-note');
  const musicIconBars = document.getElementById('music-icon-bars');
  const musicRing = document.getElementById('music-disc-ring');
  let isPlaying = false;
  let userManuallyPaused = false;
  let startMusicOnOpen = () => {};

  function updateMusicUI() {
    if (!musicBtn) return;
    if (isPlaying) {
      musicBtn.setAttribute('aria-label', 'Tạm dừng nhạc');
      if (musicIconNote) musicIconNote.classList.add('hidden');
      if (musicIconBars) musicIconBars.classList.remove('hidden');
      if (musicRing) musicRing.classList.add('animate-spin-cd');
    } else {
      musicBtn.setAttribute('aria-label', 'Phát nhạc');
      if (musicIconNote) musicIconNote.classList.remove('hidden');
      if (musicIconBars) musicIconBars.classList.add('hidden');
      if (musicRing) musicRing.classList.remove('animate-spin-cd');
    }
  }

  if (musicBtn && musicAudio) {
    const unlockEvents = ['pointerdown', 'touchstart', 'keydown', 'click'];

    const removeUnlockListeners = () => {
      unlockEvents.forEach((ev) => document.removeEventListener(ev, onFirstGesture, true));
    };

    const tryAutoPlayMusic = () => {
      if (!musicAudio.paused || userManuallyPaused) return;
      const playPromise = musicAudio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            isPlaying = true;
            updateMusicUI();
            removeUnlockListeners();
          })
          .catch(() => {
            isPlaying = false;
            updateMusicUI();
          });
      } else {
        isPlaying = !musicAudio.paused;
        updateMusicUI();
        if (isPlaying) removeUnlockListeners();
      }
    };

    musicAudio.addEventListener('play', () => {
      isPlaying = true;
      updateMusicUI();
      removeUnlockListeners();
    });

    musicAudio.addEventListener('pause', () => {
      isPlaying = false;
      updateMusicUI();
    });

    musicBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!musicAudio.paused) {
        musicAudio.pause();
        isPlaying = false;
        userManuallyPaused = true;
        updateMusicUI();
        return;
      }

      userManuallyPaused = false;
      const playPromise = musicAudio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            isPlaying = true;
            updateMusicUI();
          })
          .catch(() => {
            isPlaying = false;
            updateMusicUI();
            showToast('Không thể phát nhạc lúc này.', 'error');
          });
      } else {
        isPlaying = !musicAudio.paused;
        updateMusicUI();
      }
    });

    // Attempt immediate autoplay; browser policy may require the first user gesture.
    function onFirstGesture(e) {
      if (musicBtn.contains(e.target)) return;
      tryAutoPlayMusic();
    }

    unlockEvents.forEach((ev) => document.addEventListener(ev, onFirstGesture, { capture: true, passive: true }));
    startMusicOnOpen = tryAutoPlayMusic;
    tryAutoPlayMusic();
  }

  // --- Slow Auto-Scroll after 20s of inactivity (pauses on touch/hold/scroll/open dialog) ---
  let autoScrollActive = false;
  let autoScrollRafId = null;
  let autoScrollIdleTimer = null;
  let isUserHolding = false;
  let lastFrameTime = null;
  let scrollFloatY = window.scrollY || 0;
  let expectedScrollY = window.scrollY || 0;
  const SCROLL_SPEED_PX_PER_SEC = 36; // Gentle, readable pace
  const AUTO_SCROLL_IDLE_MS = 20000; // 20 seconds without interaction or open dialog

  function isAnyDialogOpen() {
    return Boolean(document.querySelector('dialog[open]'));
  }

  function stopAutoScroll() {
    autoScrollActive = false;
    lastFrameTime = null;
    if (autoScrollRafId !== null) {
      cancelAnimationFrame(autoScrollRafId);
      autoScrollRafId = null;
    }
  }

  function startAutoScroll() {
    if (autoScrollActive || isUserHolding || isAnyDialogOpen()) return;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if ((window.scrollY || 0) >= maxScroll - 1) return;

    autoScrollActive = true;
    lastFrameTime = null;
    scrollFloatY = window.scrollY || 0;
    expectedScrollY = scrollFloatY;
    autoScrollRafId = requestAnimationFrame(stepAutoScroll);
  }

  function scheduleAutoScrollAfterIdle() {
    if (!isInvitationOpened) return;
    if (autoScrollIdleTimer !== null) {
      clearTimeout(autoScrollIdleTimer);
    }
    autoScrollIdleTimer = setTimeout(() => {
      autoScrollIdleTimer = null;
      if (isUserHolding || isAnyDialogOpen()) {
        scheduleAutoScrollAfterIdle();
        return;
      }
      startAutoScroll();
    }, AUTO_SCROLL_IDLE_MS);
  }

  function handleUserActivity() {
    stopAutoScroll();
    scheduleAutoScrollAfterIdle();
  }

  function stepAutoScroll(timestamp) {
    if (!autoScrollActive) return;

    if (isUserHolding || isAnyDialogOpen()) {
      handleUserActivity();
      return;
    }

    if (lastFrameTime === null) {
      lastFrameTime = timestamp;
      scrollFloatY = window.scrollY || 0;
      expectedScrollY = scrollFloatY;
    }

    const dt = Math.min(0.1, (timestamp - lastFrameTime) / 1000);
    lastFrameTime = timestamp;

    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if ((window.scrollY || 0) >= maxScroll - 1) {
      stopAutoScroll();
      return;
    }

    scrollFloatY = Math.min(maxScroll, scrollFloatY + SCROLL_SPEED_PX_PER_SEC * dt);
    expectedScrollY = scrollFloatY;
    window.scrollTo({ top: scrollFloatY, behavior: 'instant' });

    autoScrollRafId = requestAnimationFrame(stepAutoScroll);
  }

  // Pause and reset 20s idle timer on touch, hold, wheel, keys, or manual scroll
  const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);

  window.addEventListener('wheel', handleUserActivity, { passive: true });
  window.addEventListener('touchstart', () => {
    isUserHolding = true;
    handleUserActivity();
  }, { passive: true });
  window.addEventListener('touchend', () => {
    isUserHolding = false;
    scheduleAutoScrollAfterIdle();
  }, { passive: true });
  window.addEventListener('touchcancel', () => {
    isUserHolding = false;
    scheduleAutoScrollAfterIdle();
  }, { passive: true });

  window.addEventListener('pointerdown', (e) => {
    if (musicBtn && musicBtn.contains(e.target)) return;
    isUserHolding = true;
    handleUserActivity();
  }, { passive: true });
  window.addEventListener('pointerup', () => {
    if (!isUserHolding) return;
    isUserHolding = false;
    scheduleAutoScrollAfterIdle();
  }, { passive: true });
  window.addEventListener('pointercancel', () => {
    if (!isUserHolding) return;
    isUserHolding = false;
    scheduleAutoScrollAfterIdle();
  }, { passive: true });

  window.addEventListener('keydown', (e) => {
    if (SCROLL_KEYS.has(e.key) || isAnyDialogOpen()) {
      handleUserActivity();
    }
  });

  document.querySelectorAll('dialog').forEach((dlg) => {
    dlg.addEventListener('close', handleUserActivity);
  });

  // Detect manual/scrollbar scroll: if scrollY diverges from expectedScrollY by > 4px, reset 20s timer
  window.addEventListener(
    'scroll',
    () => {
      if (!autoScrollActive) {
        scheduleAutoScrollAfterIdle();
        return;
      }
      if (Math.abs((window.scrollY || 0) - expectedScrollY) > 4) {
        handleUserActivity();
      }
    },
    { passive: true }
  );

  // --- Dynamic Guest Name from URL (?guest=..., ?to=..., ?name=..., ?moi=..., ?khach=...) ---
  const envelopeGuestEl = document.getElementById('envelope-guest-name');
  if (envelopeGuestEl) {
    try {
      const params = new URLSearchParams(window.location.search);
      const guestParam =
        params.get('guest') ||
        params.get('to') ||
        params.get('name') ||
        params.get('moi') ||
        params.get('khach') ||
        '';
      const guestName = guestParam.trim().slice(0, 120);
      if (guestName) {
        envelopeGuestEl.textContent = guestName;
        envelopeGuestEl.classList.remove('hidden');
      }
    } catch (_) {}
  }

  // --- Envelope / Cover Screen ("Mở thiệp") ---
  function spawnEnvelopeBurst(originEl) {
    if (!originEl) return;
    const rect = originEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const colors = ['#e9ce9e', '#facc15', '#fff3c4', '#d9bc86', '#f97316'];

    for (let i = 0; i < 18; i += 1) {
      const dot = document.createElement('span');
      dot.className = 'envelope-burst-dot';
      const angle = (Math.PI * 2 * i) / 18 + (Math.random() - 0.5) * 0.3;
      const dist = 70 + Math.random() * 110;
      const tx = Math.round(Math.cos(angle) * dist);
      const ty = Math.round(Math.sin(angle) * dist - 20);
      const rot = Math.round((Math.random() - 0.5) * 360);

      dot.style.left = `${cx}px`;
      dot.style.top = `${cy}px`;
      dot.style.setProperty('--tx', `${tx}px`);
      dot.style.setProperty('--ty', `${ty}px`);
      dot.style.setProperty('--rot', `${rot}deg`);
      dot.style.color = colors[i % colors.length];
      dot.style.fontSize = `${10 + Math.round(Math.random() * 10)}px`;
      dot.textContent = i % 2 === 0 ? '✦' : '•';

      document.body.appendChild(dot);
      setTimeout(() => dot.remove(), 950);
    }
  }

  const envelopeCard = envelopeOverlay ? envelopeOverlay.querySelector('.envelope-card') : null;

  if (envelopeOverlay && openInvitationBtn) {
    openInvitationBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (isInvitationOpened) return;
      isInvitationOpened = true;

      // Start music directly inside the user click gesture
      startMusicOnOpen();

      // Phase 1: Gentle shake + gold sparkle burst
      spawnEnvelopeBurst(openInvitationBtn);
      if (envelopeCard) {
        envelopeCard.classList.add('is-shaking');
      }

      // Phase 2: Slide ONLY the red card upward & fade out while fading overlay and revealing main invitation
      setTimeout(() => {
        if (envelopeCard) {
          envelopeCard.classList.remove('is-shaking');
          envelopeCard.classList.add('is-sliding-up');
        }
        envelopeOverlay.classList.add('is-opening');

        // Reveal main wedding invitation underneath from the very top
        document.body.classList.remove('envelope-locked');
        window.scrollTo({ top: 0, behavior: 'instant' });
        scrollFloatY = 0;
        expectedScrollY = 0;
        if (invitationWrapper) {
          invitationWrapper.classList.remove('is-hidden');
          invitationWrapper.classList.add('is-revealed');
        }
        if (musicFloatingWrap) {
          musicFloatingWrap.classList.remove('opacity-0', 'pointer-events-none');
        }
      }, 240);

      setTimeout(() => {
        envelopeOverlay.style.display = 'none';
        isUserHolding = false;
        window.scrollTo({ top: 0, behavior: 'instant' });
        scrollFloatY = 0;
        expectedScrollY = 0;
        startAutoSlide();
        startAutoScroll();
      }, 1150);
    });
  } else {
    // Fallback if overlay is not present
    scheduleAutoScrollAfterIdle();
  }
})();
