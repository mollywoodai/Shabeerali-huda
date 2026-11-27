(() => {
  const cover = document.querySelector('#cover');
  const seal = document.querySelector('.seal-hit');
  const audio = document.querySelector('#wedding-audio');
  const music = document.querySelector('.music-control');
  let opened = false;

  function syncMusic() {
    const playing = !audio.paused;
    music.classList.toggle('playing', playing);
    music.setAttribute('aria-pressed', String(playing));
    music.setAttribute('aria-label', playing ? 'Pause wedding music' : 'Play wedding music');
    music.querySelector('.music-label').textContent = playing ? 'Playing' : 'Music';
  }
  function finishOpening() {
    if (!cover.isConnected) return;
    cover.remove();
    document.body.classList.add('invitation-open');

    // Removing the full-screen cover collapses the document to the invitation.
    // Reset any mobile scroll restoration, then leave the first image at the top.
    const root = document.documentElement;
    const previousScrollBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    root.style.scrollBehavior = previousScrollBehavior;
    document.querySelector('#invitation').scrollIntoView({behavior: 'auto', block: 'start'});
  }

  function startInvitation() {
    if (opened) return;
    opened = true;
    cover.classList.add('opening');
    try {
      const playback = audio.play();
      if (playback && typeof playback.catch === 'function') playback.catch(syncMusic);
    } catch (err) { syncMusic(); }
    syncMusic();
    window.setTimeout(finishOpening, 1250);
  }
  seal.addEventListener('click', startInvitation);
  audio.addEventListener('play', syncMusic);
  audio.addEventListener('pause', syncMusic);
  audio.addEventListener('ended', syncMusic);
  music.addEventListener('click', async () => {
    if (audio.paused) {
      try { await audio.play(); } catch (err) { syncMusic(); }
    } else audio.pause();
    syncMusic();
  });

  const sections = document.querySelectorAll('.reveal');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, {threshold: 0.1, rootMargin: '0px 0px -5% 0px'});
  sections.forEach(section => observer.observe(section));

  const target = new Date('2026-12-20T16:30:00+05:30');
  const slots = [...document.querySelectorAll('.count-slot')];
  function updateCountdown() {
    let remaining = Math.max(0, target.getTime() - Date.now());
    const values = [
      Math.floor(remaining / 86400000),
      Math.floor((remaining % 86400000) / 3600000),
      Math.floor((remaining % 3600000) / 60000),
      Math.floor((remaining % 60000) / 1000)
    ];
    slots.forEach((slot, index) => { slot.querySelector('strong').textContent = String(values[index]); });
  }
  updateCountdown();
  window.setInterval(updateCountdown, 1000);

  function paintScratch(canvas) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = rect.width, h = rect.height;
    const inset = Math.max(2, Math.min(w, h) * 0.035);
    const x = inset, y = inset, cw = w - inset * 2, ch = h - inset * 2;
    const radius = Math.min(15, cw * .16);
    const round = (left, top, width, height, r) => {
      ctx.beginPath(); ctx.moveTo(left + r, top); ctx.arcTo(left + width, top, left + width, top + height, r);
      ctx.arcTo(left + width, top + height, left, top + height, r); ctx.arcTo(left, top + height, left, top, r);
      ctx.arcTo(left, top, left + width, top, r); ctx.closePath();
    };
    const gradient = ctx.createLinearGradient(x, y, x + cw, y + ch);
    gradient.addColorStop(0, '#f4d891'); gradient.addColorStop(.48, '#c58a35'); gradient.addColorStop(1, '#f8e2a9');
    round(x, y, cw, ch, radius); ctx.fillStyle = gradient; ctx.fill();
    ctx.save(); round(x, y, cw, ch, radius); ctx.clip();
    ctx.globalAlpha = .13; ctx.strokeStyle = '#fff5d4'; ctx.lineWidth = 1;
    for (let xx = -ch; xx < cw + ch; xx += 7) { ctx.beginPath(); ctx.moveTo(x + xx, y); ctx.lineTo(x + xx + ch, y + ch); ctx.stroke(); }
    ctx.restore();
    round(x + 1, y + 1, cw - 2, ch - 2, Math.max(2, radius - 1)); ctx.strokeStyle = '#fff0bd'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#57222a';
    ctx.font = `600 ${Math.max(7, Math.min(13, w * .14))}px Georgia,serif`;
    ctx.letterSpacing = '1.5px'; ctx.fillText('SCRATCH', w / 2, h / 2);
  }
  const canvases = [...document.querySelectorAll('.scratch')];
  let resizeTimer;
  function initializeCanvases() { canvases.forEach(canvas => { if (!canvas.closest('.count-slot').classList.contains('revealed')) paintScratch(canvas); }); }
  initializeCanvases();
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(initializeCanvases, 100); });
  canvases.forEach(canvas => {
    let drawing = false, revealed = false, scratched = 0, moved = false, startX = 0, startY = 0;
    const slot = canvas.closest('.count-slot');
    const ctx = canvas.getContext('2d');
    function eraseAt(event) {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const x = (event.clientX - rect.left) * dpr, y = (event.clientY - rect.top) * dpr;
      ctx.save(); ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath(); ctx.arc(x, y, Math.max(11, rect.width * dpr * .17), 0, Math.PI * 2); ctx.fill(); ctx.restore();
      scratched += 1;
      if (scratched > 7) {
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let transparent = 0;
        for (let i = 3; i < pixels.length; i += 4) if (pixels[i] < 32) transparent++;
        if (transparent / (pixels.length / 4) > .50) reveal();
      }
    }
    function reveal() {
      if (revealed) return;
      revealed = true; slot.classList.add('revealed'); canvas.setAttribute('aria-label', 'Countdown value revealed');
      canvas.style.opacity = '0';
    }
    canvas.addEventListener('pointerdown', event => {
      if (revealed) return;
      event.preventDefault(); drawing = true; scratched = 0; moved = false; startX = event.clientX; startY = event.clientY; canvas.setPointerCapture(event.pointerId); eraseAt(event);
    });
    canvas.addEventListener('pointermove', event => { if (drawing && !revealed) { if (Math.hypot(event.clientX - startX, event.clientY - startY) > 8) moved = true; eraseAt(event); } });
    const stop = () => { if (drawing && !revealed && !moved) reveal(); drawing = false; };
    canvas.addEventListener('pointerup', stop); canvas.addEventListener('pointercancel', stop); canvas.addEventListener('lostpointercapture', stop);
    canvas.addEventListener('keydown', event => { if (!revealed && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); reveal(); } });
    canvas.addEventListener('click', event => {
      if (revealed || scratched > 0) return;
      const rect = canvas.getBoundingClientRect(); const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const x = (event.clientX - rect.left) * dpr, y = (event.clientY - rect.top) * dpr;
      ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(x, y, Math.max(11, rect.width * dpr * .17), 0, Math.PI * 2); ctx.fill(); ctx.restore();
      setTimeout(() => { if (!revealed) reveal(); }, 420);
    });
  });
})();

