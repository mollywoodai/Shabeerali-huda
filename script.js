(() => {
  const cover = document.querySelector('#cover');
  const seal = document.querySelector('.seal-hit');
  const audio = document.querySelector('#wedding-audio');
  const music = document.querySelector('.music-control');
  const saveCard = document.querySelector('#save-card');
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
  function getCountdownValues(now = Date.now()) {
    const remaining = Math.max(0, target.getTime() - now);
    return [
      Math.floor(remaining / 86400000),
      Math.floor((remaining % 86400000) / 3600000),
      Math.floor((remaining % 3600000) / 60000),
      Math.floor((remaining % 60000) / 1000)
    ];
  }
  function updateCountdown() {
    const values = getCountdownValues();
    slots.forEach((slot, index) => { slot.querySelector('strong').textContent = String(values[index]); });
  }
  updateCountdown();
  window.setInterval(updateCountdown, 1000);

  const cardPageFiles = [
    '01-cover.png', '02-invitation.png', '03-couple.png', '04-verse.png',
    '05-forever.png', '06-countdown.png', '07-venue.png'
  ];
  const pdfText = value => new TextEncoder().encode(value);
  function joinBytes(parts) {
    const length = parts.reduce((sum, part) => sum + part.length, 0);
    const joined = new Uint8Array(length);
    let offset = 0;
    parts.forEach(part => { joined.set(part, offset); offset += part.length; });
    return joined;
  }
  function imageBytesFromCanvas(canvas) {
    const encoded = canvas.toDataURL('image/jpeg', 0.97).split(',')[1];
    const binary = atob(encoded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }
  function loadCardImage(filename) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(`Could not load ${filename}`));
      image.src = new URL(`assets/${filename}`, document.baseURI).href;
      if (image.complete && image.naturalWidth) resolve(image);
    });
  }
  function drawCountdownSnapshot(context, values) {
    const centers = [0.232, 0.411, 0.590, 0.769];
    const labels = ['DAYS', 'HOURS', 'MINUTES', 'SECONDS'];
    const centerY = 0.548 * context.canvas.height;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = '#52191d';
    context.font = '600 64px "Cormorant Garamond", Georgia, serif';
    values.forEach((value, index) => {
      const x = centers[index] * context.canvas.width;
      context.fillText(String(value), x, centerY - 18);
      context.font = '600 22px Georgia, serif';
      context.letterSpacing = '1.5px';
      context.fillText(labels[index], x, centerY + 36);
      context.font = '600 64px "Cormorant Garamond", Georgia, serif';
    });
  }
  async function drawClosingCardPage() {
    const canvas = document.createElement('canvas');
    canvas.width = 1254;
    canvas.height = 1254;
    const context = canvas.getContext('2d', {alpha: false});
    if (!context) throw new Error('Canvas is unavailable in this browser.');
    const size = canvas.width;
    const background = context.createLinearGradient(0, 0, size, size);
    background.addColorStop(0, '#4b1822');
    background.addColorStop(.58, '#3d111a');
    background.addColorStop(1, '#2b080d');
    context.fillStyle = background;
    context.fillRect(0, 0, size, size);
    const glow = context.createRadialGradient(size/2, size*.30, 20, size/2, size*.48, size*.55);
    glow.addColorStop(0, '#78414a');
    glow.addColorStop(1, '#2b080d00');
    context.fillStyle = glow;
    context.fillRect(0, 0, size, size);
    context.strokeStyle = '#d5ad68';
    context.lineWidth = 2;
    context.strokeRect(26, 26, size-52, size-52);
    context.strokeStyle = '#e3c17b75';
    context.lineWidth = 1;
    context.strokeRect(43, 43, size-86, size-86);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = '#edce8d';
    context.font = '26px Georgia, serif';
    [[68,68],[size-68,68],[68,size-68],[size-68,size-68]].forEach(([x,y]) => context.fillText('✦', x, y));

    context.fillStyle = '#fff3dc';
    context.font = '400 118px "Great Vibes", "Brush Script MT", cursive';
    context.fillText('See you there', size/2, 250);
    context.fillStyle = '#f0d696';
    context.font = '400 66px "Amiri", "Noto Naskh Arabic", serif';
    context.fillText('إِنْ شَاءَ اللَّهُ', size/2, 365);
    context.fillStyle = '#e9c881';
    context.font = '500 23px Georgia, serif';
    context.letterSpacing = '5px';
    context.fillText('IN SHA ALLAH', size/2, 423);
    context.fillStyle = '#f1d18a';
    context.font = '500 84px "Cormorant Garamond", Georgia, serif';
    context.letterSpacing = '4px';
    context.fillText('S & H', size/2, 555);

    context.strokeStyle = '#d9af68';
    context.lineWidth = 1.5;
    context.beginPath(); context.moveTo(320, 625); context.lineTo(560, 625); context.moveTo(694, 625); context.lineTo(934, 625); context.stroke();
    context.fillStyle = '#efcf8c'; context.font = '30px Georgia, serif'; context.letterSpacing = '0px'; context.fillText('✧', size/2, 625);
    context.fillStyle = '#fff0d9';
    context.font = 'italic 46px "Cormorant Garamond", Georgia, serif';
    context.fillText('Together with the blessings', size/2, 742);
    context.fillStyle = '#ead9c4';
    context.font = 'italic 34px "Cormorant Garamond", Georgia, serif';
    context.fillText('and heartfelt prayers of our beloved families', size/2, 808);
    context.fillStyle = '#f1d18a';
    context.font = '500 67px "Cormorant Garamond", Georgia, serif';
    context.fillText('Panangadan & Vengassery', size/2, 920);
    context.beginPath(); context.moveTo(380, 993); context.lineTo(570, 993); context.moveTo(684, 993); context.lineTo(874, 993); context.stroke();
    context.fillStyle = '#efcf8c'; context.font = '34px Georgia, serif'; context.fillText('❧', size/2, 993);
    const image = {width: canvas.width, height: canvas.height, bytes: imageBytesFromCanvas(canvas)};
    canvas.width = 0; canvas.height = 0;
    return image;
  }
  async function makeWeddingCardPdf(countdownSnapshot) {
    const pageImages = [];
    try {
      await Promise.all([
        document.fonts.load('600 64px "Cormorant Garamond"'),
        document.fonts.load('400 118px "Great Vibes"'),
        document.fonts.load('400 66px "Amiri"')
      ]);
    } catch (error) { /* Use the serif fallback if the fonts are unavailable. */ }
    for (let index = 0; index < cardPageFiles.length; index++) {
      const image = await loadCardImage(cardPageFiles[index]);
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d', {alpha: false});
      if (!context) throw new Error('Canvas is unavailable in this browser.');
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      if (cardPageFiles[index] === '06-countdown.png') drawCountdownSnapshot(context, countdownSnapshot);
      pageImages.push({width: canvas.width, height: canvas.height, bytes: imageBytesFromCanvas(canvas)});
      canvas.width = 0;
      canvas.height = 0;
    }
    pageImages.push(await drawClosingCardPage());

    const objectCount = 2 + pageImages.length * 3;
    const objects = new Array(objectCount + 1);
    const childRefs = [];
    pageImages.forEach((page, index) => {
      const pageId = 3 + index * 3;
      const contentId = pageId + 1;
      const imageId = pageId + 2;
      const pageWidth = page.width * 72 / 200;
      const pageHeight = page.height * 72 / 200;
      childRefs.push(`${pageId} 0 R`);
      objects[pageId] = pdfText(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth.toFixed(3)} ${pageHeight.toFixed(3)}] /Resources << /XObject << /Im0 ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`);
      const content = pdfText(`q\n${pageWidth.toFixed(3)} 0 0 ${pageHeight.toFixed(3)} 0 0 cm\n/Im0 Do\nQ\n`);
      objects[contentId] = joinBytes([pdfText(`<< /Length ${content.length} >>\nstream\n`), content, pdfText('endstream')]);
      objects[imageId] = joinBytes([
        pdfText(`<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.bytes.length} >>\nstream\n`),
        page.bytes,
        pdfText('\nendstream')
      ]);
    });
    objects[1] = pdfText('<< /Type /Catalog /Pages 2 0 R >>');
    objects[2] = pdfText(`<< /Type /Pages /Kids [${childRefs.join(' ')}] /Count ${pageImages.length} >>`);

    const parts = [new Uint8Array([37,80,68,70,45,49,46,52,10,37,226,227,207,211,10])];
    const offsets = new Array(objectCount + 1).fill(0);
    let cursor = parts[0].length;
    for (let id = 1; id <= objectCount; id++) {
      const prefix = pdfText(`${id} 0 obj\n`);
      const suffix = pdfText('\nendobj\n');
      offsets[id] = cursor;
      parts.push(prefix, objects[id], suffix);
      cursor += prefix.length + objects[id].length + suffix.length;
    }
    const xrefOffset = cursor;
    let xref = `xref\n0 ${objectCount + 1}\n0000000000 65535 f \n`;
    for (let id = 1; id <= objectCount; id++) xref += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
    xref += `trailer\n<< /Size ${objectCount + 1} /Root 1 0 R /Info << /Title (Shabeerali and Huda Wedding Card) >> >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
    parts.push(pdfText(xref));
    return new Blob(parts, {type: 'application/pdf'});
  }
  saveCard.addEventListener('click', async () => {
    if (saveCard.disabled) return;
    const countdownSnapshot = getCountdownValues(Date.now());
    const label = saveCard.querySelector('span');
    saveCard.disabled = true;
    saveCard.setAttribute('aria-busy', 'true');
    label.textContent = 'PREPARING CARD…';
    try {
      const pdf = await makeWeddingCardPdf(countdownSnapshot);
      const url = URL.createObjectURL(pdf);
      const download = document.createElement('a');
      download.href = url;
      download.download = 'Shabeerali-Huda-Wedding-Card.pdf';
      document.body.appendChild(download);
      download.click();
      download.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (error) {
      console.error('Wedding card PDF could not be prepared.', error);
      window.alert('The wedding card could not be prepared. Please check your connection and try again.');
    } finally {
      label.textContent = 'SAVE THE WEDDING CARD';
      saveCard.disabled = false;
      saveCard.removeAttribute('aria-busy');
    }
  });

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

