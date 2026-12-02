const panel = document.querySelector('.flavors');
const flavorPouches = [...panel.querySelectorAll('[data-pouch]')];
const flavorText = document.querySelector('#flavor-description');
const flavorDetails = {
  tradicional: ['Tradicional', 'Com frutas, na tigela do café da manhã.'],
  cacau: ['Cacau', 'Para uma tigela de granola com sabor de cacau.'],
  salgada: ['Salgada', 'Uma cobertura crocante para saladas.'],
};
const choices = [...document.querySelectorAll('[data-key]')];
for (const button of choices) {
  button.addEventListener('click', () => {
    const key = button.dataset.key;
    const [, description] = flavorDetails[key];
    panel.dataset.flavor = key;
    for (const pouch of flavorPouches) {
      const active = pouch.dataset.pouch === key;
      pouch.classList.toggle('is-active', active);
      pouch.setAttribute('aria-hidden', String(!active));
    }
    flavorText.textContent = description;
    for (const option of choices) option.setAttribute('aria-pressed', String(option === button));
  });
}
const pour = document.querySelector('#pour-video');
const pourScene = document.querySelector('.pour-scene');
const videoToggle = document.querySelector('#video-toggle');
if (pour && pourScene && videoToggle) {
  const initialVideoLabel = videoToggle.textContent;
  let revealTimer;
  let hasPlayed = false;

  videoToggle.addEventListener('click', async () => {
    clearTimeout(revealTimer);
    if (!pour.paused) {
      pour.pause();
      return;
    }
    try { await pour.play(); }
    catch { videoToggle.textContent = 'Tentar reproduzir'; }
  });
  pour.addEventListener('playing', () => {
    hasPlayed = true;
    pourScene.classList.add('is-playing');
    videoToggle.textContent = 'Pausar vídeo';
  });
  pour.addEventListener('pause', () => {
    videoToggle.textContent = hasPlayed ? 'Continuar vídeo' : initialVideoLabel;
  });

  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const revealPour = new IntersectionObserver(([entry], observer) => {
      clearTimeout(revealTimer);
      if (hasPlayed) { observer.disconnect(); return; }
      if (entry.intersectionRatio < .55) return;
      revealTimer = setTimeout(() => {
        observer.disconnect();
        pour.play().catch(() => {});
      }, 1150);
    }, { threshold: .55 });
    revealPour.observe(pourScene);
  }
}

const full = document.querySelector('#full');
if (!document.fullscreenEnabled) full.hidden = true;
full.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { full.hidden = true; }
});
document.addEventListener('fullscreenchange', () => {
  full.textContent = document.fullscreenElement ? 'Sair da tela cheia' : 'Tela cheia';
});
const scenes = document.querySelectorAll('.scroll-scene');
const showcase = document.querySelector('.line-showcase');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let queued = false;
function draw() {
  queued = false;
  if (reduced.matches) return;
  const lineup = showcase.getBoundingClientRect();
  if (lineup.bottom > 0 && lineup.top < innerHeight) {
    const phase = Math.min(1, Math.max(0, (innerHeight - lineup.top) / (innerHeight + lineup.height)));
    const light = Math.sin(Math.PI * phase);
    showcase.style.setProperty('--beam', (8 + phase * 84) + '%');
    showcase.style.setProperty('--glow', String(.10 + light * .36));
    showcase.style.setProperty('--float-left', (20 - phase * 40) + 'px');
    showcase.style.setProperty('--float-center', (28 - phase * 56) + 'px');
    showcase.style.setProperty('--float-right', (11 - phase * 22) + 'px');
  }
  for (const scene of scenes) {
    const bounds = scene.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, (innerHeight - bounds.top) / (innerHeight + bounds.height)));
    scene.style.setProperty('--scene-zoom', String(1 + progress * .18));
    scene.style.setProperty('--scene-drift', (16 - progress * 32) + 'px');
  }
}
function requestDraw() {
  if (!queued) { queued = true; requestAnimationFrame(draw); }
}
addEventListener('scroll', requestDraw, { passive: true });
addEventListener('resize', requestDraw);
draw();

if ('IntersectionObserver' in window) {
  const titles = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-rising');
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -12% 0px', threshold: .12 });
  document.querySelectorAll('[data-rise]').forEach(title => titles.observe(title));
}

if ('IntersectionObserver' in window) {
  const launchStage = document.querySelector('.launch-stage');
  const revealLaunch = new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    launchStage.classList.add('is-revealed');
    observer.disconnect();
  }, { threshold: .28 });
  revealLaunch.observe(launchStage);
}

const proteinFlip = document.querySelector('#protein-flip');
if (proteinFlip) proteinFlip.addEventListener('click', () => {
  const pair = document.querySelector('.protein-pair');
  const flipped = pair.classList.toggle('is-flipped');
  proteinFlip.setAttribute('aria-pressed', String(flipped));
});

const kitPhoto = document.querySelector('#kit-photo');
const kitColors = [...document.querySelectorAll('[data-kit-color]')];
const kitImages = {
  verde: 'kit-granoly-verde.webp',
  creme: 'kit-granoly-creme.webp',
};
if (kitPhoto && kitColors.length) {
  for (const btn of kitColors) btn.addEventListener('click', () => {
    const color = btn.dataset.kitColor;
    kitPhoto.src = kitImages[color];
    kitPhoto.alt = `Mockup do kit da Corrida Granoly: uma camiseta ${color}, medalha de participação, número de peito, quatro granolas e duas águas minerais.`;
    for (const option of kitColors) option.setAttribute('aria-pressed', String(option === btn));
  });
  const otherKit = new Image();
  otherKit.src = kitImages.creme;
}

// Não sobrepor o áudio do jingle ao filme da campanha.
const campaignFilm = document.querySelector('#granoly-film');
const campaignJingle = document.querySelector('#granoly-jingle');
if (campaignFilm && campaignJingle) {
  campaignFilm.addEventListener('play', () => campaignJingle.pause());
  campaignJingle.addEventListener('play', () => campaignFilm.pause());
}

// Granoly Studio: waveform derived from the actual jingle and keyboard-accessible seek.
if (campaignFilm && campaignJingle) {
  const studio = document.querySelector('.studio-music');
  const button = document.querySelector('#jingle-play');
  const seek = document.querySelector('#jingle-seek');
  const time = document.querySelector('#jingle-time');
  const length = document.querySelector('#jingle-length');
  const bars = [...document.querySelectorAll('.waveform-bars i')];
  const fmt = value => Math.floor(value / 60) + ':' + String(Math.floor(value % 60)).padStart(2,'0');
  const update = () => {
    const duration = Number.isFinite(campaignJingle.duration) ? campaignJingle.duration : 44.067;
    seek.max = duration;
    seek.value = campaignJingle.currentTime;
    const progress = campaignJingle.currentTime / duration;
    bars.forEach((bar,i) => bar.classList.toggle('played', (i+.5)/bars.length <= progress));
    time.textContent = fmt(campaignJingle.currentTime);
    length.textContent = fmt(duration);
    seek.setAttribute('aria-valuetext', fmt(campaignJingle.currentTime) + ' de ' + fmt(duration));
  };
  if (studio && button && seek) {
    studio.classList.add('has-player');
    button.addEventListener('click', async () => {
      if (!campaignJingle.paused) campaignJingle.pause();
      else {
        try { await campaignJingle.play(); }
        catch { studio.classList.remove('has-player'); }
      }
    });
    seek.addEventListener('input', () => { campaignJingle.currentTime = Number(seek.value); update(); });
    ['timeupdate','loadedmetadata','durationchange','seeked'].forEach(event=>campaignJingle.addEventListener(event,update));
    const state = () => {
      const playing = !campaignJingle.paused && !campaignJingle.ended;
      studio.classList.toggle('is-playing',playing);
      button.setAttribute('aria-pressed',String(playing));
      button.setAttribute('aria-label',playing?'Pausar jingle':'Ouvir jingle');
      const label = document.querySelector('#jingle-button-label');
      if (label) label.textContent = playing ? 'Pausar jingle' : 'Ouvir jingle';
      update();
    };
    ['play','pause','ended'].forEach(event=>campaignJingle.addEventListener(event,state));
    update();
  }
  const filmStart = document.querySelector('#film-start');
  if(filmStart) {
    const playFilm = async () => {
      filmStart.hidden = true;
      try { await campaignFilm.play(); } catch { campaignFilm.controls = true; }
    };
    filmStart.addEventListener('click',playFilm);
    campaignFilm.addEventListener('play',()=>filmStart.hidden=true);
  }
}


// Slideshow de fundo da seção inicial da Lefiora
(() => {
  const slides = [...document.querySelectorAll('.lefiora-slideshow .slide')];
  if (slides.length < 2) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let current = 0;
  setInterval(() => {
    slides[current].classList.remove('is-active');
    current = (current + 1) % slides.length;
    slides[current].classList.add('is-active');
  }, 4500);
})();
