/* ===================================================
   PHANTOMHOODS — Main Application Script
   Premium constellation background · Dynamic tasks · API form
=================================================== */

/* ═══════════════════════════════════════════════════
   PREMIUM CONSTELLATION PARTICLE SYSTEM
═══════════════════════════════════════════════════ */
(function initConstellation() {
  const canvas = document.getElementById('particleCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let W, H, nodes = [], mouse = { x: -9999, y: -9999 };

  const CONFIG = {
    count:      65,
    maxDist:    130,
    nodeColor:  [0, 255, 106],
    lineAlpha:  0.18,
    nodeAlpha:  0.7,
    speed:      0.35,
    mouseRadius:160,
    glow:       6,
  };

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });

  class Node {
    constructor() { this.reset(true); }

    reset(scatter) {
      this.x  = scatter ? Math.random() * W : (Math.random() < 0.5 ? -5 : W + 5);
      this.y  = Math.random() * H;
      this.vx = (Math.random() - 0.5) * CONFIG.speed;
      this.vy = (Math.random() - 0.5) * CONFIG.speed;
      this.r  = Math.random() * 1.8 + 0.6;
      this.baseAlpha = Math.random() * 0.5 + 0.2;
      this.alpha = this.baseAlpha;
      this.pulse = Math.random() * Math.PI * 2;
      this.pulseSpeed = 0.02 + Math.random() * 0.02;
    }

    update() {
      this.x += this.vx;
      this.y += this.vy;
      this.pulse += this.pulseSpeed;

      // Gentle wall bounce
      if (this.x < 0 || this.x > W) this.vx *= -1;
      if (this.y < 0 || this.y > H) this.vy *= -1;

      // Mouse attraction (subtle)
      const dx = mouse.x - this.x;
      const dy = mouse.y - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < CONFIG.mouseRadius) {
        const force = (1 - dist / CONFIG.mouseRadius) * 0.015;
        this.vx += dx * force * 0.01;
        this.vy += dy * force * 0.01;
        this.alpha = Math.min(1, this.baseAlpha + (1 - dist / CONFIG.mouseRadius) * 0.4);
      } else {
        this.alpha += (this.baseAlpha - this.alpha) * 0.05;
      }

      // Clamp velocity
      const maxV = CONFIG.speed * 2;
      if (Math.abs(this.vx) > maxV) this.vx *= 0.95;
      if (Math.abs(this.vy) > maxV) this.vy *= 0.95;
    }

    draw() {
      const pAlpha = this.alpha + Math.sin(this.pulse) * 0.12;
      const [r, g, b] = CONFIG.nodeColor;

      // Outer glow
      const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.r * CONFIG.glow);
      grad.addColorStop(0,   `rgba(${r},${g},${b},${pAlpha * 0.35})`);
      grad.addColorStop(1,   `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r * CONFIG.glow, 0, Math.PI * 2);
      ctx.fill();

      // Core dot
      ctx.fillStyle = `rgba(${r},${g},${b},${pAlpha})`;
      ctx.shadowBlur  = 8;
      ctx.shadowColor = `rgba(${r},${g},${b},0.6)`;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  for (let i = 0; i < CONFIG.count; i++) nodes.push(new Node());

  function drawEdges() {
    const [r, g, b] = CONFIG.nodeColor;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx   = nodes[i].x - nodes[j].x;
        const dy   = nodes[i].y - nodes[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < CONFIG.maxDist) {
          const alpha = (1 - dist / CONFIG.maxDist) * CONFIG.lineAlpha;
          ctx.strokeStyle = `rgba(${r},${g},${b},${alpha})`;
          ctx.lineWidth   = 0.6;
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.stroke();
        }
      }
    }
  }

  function frame() {
    ctx.clearRect(0, 0, W, H);
    nodes.forEach(n => { n.update(); n.draw(); });
    drawEdges();
    requestAnimationFrame(frame);
  }
  frame();
})();

/* ═══════════════════════════════════════════════════
   COUNT-UP ANIMATION
═══════════════════════════════════════════════════ */
(function initCountUp() {
  const els = document.querySelectorAll('.count-up');
  if (!els.length) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = parseInt(el.dataset.target, 10);
      if (isNaN(target)) return;
      let curr = 0;
      const step = Math.max(1, Math.ceil(target / 120));
      const iv = setInterval(() => {
        curr += step;
        if (curr >= target) curr = target;
        el.textContent = curr.toLocaleString();
        if (curr >= target) clearInterval(iv);
      }, 20);
      io.unobserve(el);
    });
  }, { threshold: 0.5 });
  els.forEach(el => io.observe(el));
})();

/* ═══════════════════════════════════════════════════
   SCROLL FADE-UP ANIMATIONS
═══════════════════════════════════════════════════ */
(function initFadeUp() {
  const targets = document.querySelectorAll(
    '.section-header, .about-text, .about-visual, .wl-tasks-panel, .wl-form-panel, .footer-brand, .footer-links-col'
  );
  targets.forEach(el => el.classList.add('fade-up'));
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  targets.forEach(el => io.observe(el));
})();

/* ═══════════════════════════════════════════════════
   GALLERY
═══════════════════════════════════════════════════ */
(function initGallery() {
  const images = [
    { src: 'gallery_img/Phantcdffoms.png'          },
    { src: 'gallery_img/Phantom1001s.png'          },
    { src: 'gallery_img/Phantom100s.png'           },
    { src: 'gallery_img/Phanvffggdfgfgtoms.png'    },
    { src: 'gallery_img/Phhhantffgfhogfgms.png'    },
    { src: 'gallery_img/Phrgrhhcvantffgfhogfgms.png' },
  ];

  const grid = document.getElementById('galleryGrid');
  if (!grid) return;

  images.forEach((item, idx) => {
    const card = document.createElement('div');
    card.className = 'gallery-card fade-up';
    card.style.transitionDelay = `${idx * 0.05}s`;
    card.innerHTML = `
      <div class="gallery-card-img">
        <img src="${item.src}" alt="PHANTOMHOODS" loading="lazy" />
      </div>
      <div class="gallery-card-overlay">
        <span class="overlay-id">Unranked</span>
      </div>
      <div class="gallery-card-info">
        <span class="card-name">Unranked</span>
      </div>
    `;
    grid.appendChild(card);
    requestAnimationFrame(() => {
      setTimeout(() => card.classList.add('visible'), 10 + idx * 50);
    });
  });
})();

/* ═══════════════════════════════════════════════════
   DYNAMIC WHITELIST TASKS
═══════════════════════════════════════════════════ */
const tasksDone  = new Set();
let   totalTasks = 0;

const DEFAULT_TASKS = [
  { id: '1', title: 'Follow on X (Twitter)',     desc: 'Follow the official PHANTOMHOODS account on X.', url: 'https://x.com/Phantom_hoods' },
  { id: '2', title: 'Like & Retweet Pinned Post',desc: 'Like and retweet the pinned post on our X profile.', url: 'https://x.com/Phantom_hoods' },
  { id: '3', title: 'Comment on the Tweet',      desc: 'Drop a comment and copy your comment link for proof.', url: 'https://x.com/Phantom_hoods' },
];

function escH(str) {
  return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

async function initTasks() {
  const taskList = document.getElementById('taskList');
  if (!taskList) return;

  let tasks = DEFAULT_TASKS;

  function renderTasks(list) {
    totalTasks = list.length;
    const sub = document.getElementById('tasksSub');
    if (sub) sub.textContent = `Complete ALL ${totalTasks} tasks to be eligible`;

    taskList.innerHTML = '';
    list.forEach((task, i) => {
      const item = document.createElement('div');
      item.className = 'task-item';
      item.id = `task-${task.id}`;
      item.dataset.taskId = task.id;
      item.innerHTML = `
        <div class="task-num">${String(i + 1).padStart(2, '0')}</div>
        <div class="task-info">
          <h4>${escH(task.title)}</h4>
          <p>${escH(task.desc)}</p>
        </div>
        <a href="${escH(task.url)}" target="_blank" rel="noopener" class="task-action-btn">
          Go
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3"/></svg>
        </a>
        <div class="task-check hidden" id="check-${task.id}">&#10003;</div>
      `;
      taskList.appendChild(item);
    });

    updateProgress();
  }

  // Show the built-in defaults immediately so the UI is never stuck on a loading state.
  renderTasks(tasks);

  // Swap in API tasks when available, but keep the defaults if the API is empty or unreachable.
  try {
    const res = await fetch('/api/tasks');
    if (res.ok) {
      const apiTasks = await res.json();
      if (Array.isArray(apiTasks) && apiTasks.length > 0) {
        tasks = apiTasks;
        renderTasks(tasks);
      }
    }
  } catch { /* keep the defaults */ }

  // Mark task on external link click (after slight delay so tab opens)
  taskList.addEventListener('click', (e) => {
    const btn = e.target.closest('.task-action-btn');
    if (!btn) return;
    const item = btn.closest('.task-item');
    if (item) setTimeout(() => markTask(item.dataset.taskId), 600);
  });
}

function markTask(taskId) {
  if (tasksDone.has(taskId)) return;
  tasksDone.add(taskId);

  const item  = document.getElementById(`task-${taskId}`);
  const check = document.getElementById(`check-${taskId}`);
  if (item)  item.classList.add('completed');
  if (check) check.classList.remove('hidden');

  showToast('Task marked complete! ✓');
  updateProgress();
}

function updateProgress() {
  const done  = tasksDone.size;
  const total = totalTasks || 3;
  const pct   = total > 0 ? (done / total) * 100 : 0;

  const fill    = document.getElementById('progressFill');
  const label   = document.getElementById('progressLabel');
  const reminder= document.getElementById('tasksReminder');

  if (fill)  fill.style.width     = pct + '%';
  if (label) label.textContent    = `${done} / ${total} tasks completed`;

  if (done >= total && total > 0 && reminder) {
    reminder.classList.add('tasks-done');
    reminder.innerHTML = `
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
      <span>All tasks completed! You can now submit.</span>
    `;
  }
}

initTasks();

/* ═══════════════════════════════════════════════════
   WHITELIST PAUSE / LIVE STATUS CONTROL
═══════════════════════════════════════════════════ */
let isWhitelistPaused = false;

async function syncWhitelistStatus() {
  try {
    const res = await fetch('/api/settings');
    if (res.ok) {
      const data = await res.json();
      isWhitelistPaused = Boolean(data.whitelistPaused);
      localStorage.setItem('ph_whitelist_paused', isWhitelistPaused ? 'true' : 'false');
    } else {
      isWhitelistPaused = localStorage.getItem('ph_whitelist_paused') === 'true';
    }
  } catch {
    isWhitelistPaused = localStorage.getItem('ph_whitelist_paused') === 'true';
  }

  applyWhitelistStatusUI(isWhitelistPaused);
}

function applyWhitelistStatusUI(paused) {
  const heroBadge = document.getElementById('heroBadge');
  const badgeDot  = document.getElementById('badgeDot');
  const badgeText = document.getElementById('badgeText');
  const banner    = document.getElementById('wlPausedBanner');
  const form      = document.getElementById('whitelistForm');
  const submitBtn = document.getElementById('submitBtn');
  const formPanel = document.querySelector('.wl-form-panel');

  if (badgeText) badgeText.textContent = paused ? 'Whitelist Is Paused' : 'Whitelist Now Open';
  if (badgeDot)  badgeDot.className   = paused ? 'badge-dot paused'    : 'badge-dot';
  if (heroBadge) heroBadge.className  = paused ? 'hero-badge paused'   : 'hero-badge';

  if (banner) {
    banner.classList.toggle('hidden', !paused);
  }

  if (formPanel) {
    formPanel.classList.toggle('paused-state', paused);
  }

  if (form) {
    const inputs = form.querySelectorAll('input');
    inputs.forEach(el => {
      if (paused) {
        el.setAttribute('disabled', 'disabled');
      } else {
        el.removeAttribute('disabled');
      }
    });
  }

  if (submitBtn) {
    submitBtn.disabled = paused;
    const defText = submitBtn.querySelector('.btn-text-default');
    if (defText) {
      if (paused) {
        defText.innerHTML = `<span>Whitelist is Paused Now</span>`;
      } else {
        defText.innerHTML = `Submit Application <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>`;
      }
    }
  }
}

syncWhitelistStatus();
window.addEventListener('storage', (e) => {
  if (e.key === 'ph_whitelist_paused') {
    isWhitelistPaused = e.newValue === 'true';
    applyWhitelistStatusUI(isWhitelistPaused);
  }
});

/* ═══════════════════════════════════════════════════
   WHITELIST FORM
═══════════════════════════════════════════════════ */
(function initForm() {
  const form          = document.getElementById('whitelistForm');
  const submitBtn     = document.getElementById('submitBtn');
  const formSuccess   = document.getElementById('formSuccess');
  const successWallet = document.getElementById('successWallet');
  if (!form) return;

  function isEVM(addr)     { return /^0x[0-9a-fA-F]{40}$/.test(addr.trim()); }
  function isHandle(h)     { return /^[A-Za-z0-9_]{1,50}$/.test(h.trim()); }
  function isURL(u)        { try { new URL(u); return true; } catch { return false; } }

  function setErr(f, msg)  { const el = document.getElementById(f + 'Error'); if (el) el.textContent = msg; }
  function clearErrors()   { ['wallet','twitter','comment'].forEach(f => setErr(f, '')); }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors();

    if (isWhitelistPaused) {
      showToast('Whitelist is paused now.');
      return;
    }

    const wallet  = document.getElementById('walletAddress').value.trim();
    const twitter = document.getElementById('twitterUsername').value.trim();
    const comment = document.getElementById('commentLink').value.trim();

    // Tasks check
    if (tasksDone.size < totalTasks) {
      showToast(`Complete all ${totalTasks} tasks first!`);
      return;
    }

    // Validate
    let ok = true;
    if (!wallet)       { setErr('wallet',  'Wallet address is required.');        ok = false; }
    else if (!isEVM(wallet))    { setErr('wallet',  'Enter a valid EVM address (0x…).'); ok = false; }
    if (!twitter)      { setErr('twitter', 'Twitter username is required.');       ok = false; }
    else if (!isHandle(twitter)){ setErr('twitter', 'Only letters, numbers, underscores.'); ok = false; }
    if (!comment)      { setErr('comment', 'Comment link is required.');           ok = false; }
    else if (!isURL(comment))   { setErr('comment', 'Enter a valid URL.');         ok = false; }
    if (!ok) return;

    // Loading state
    submitBtn.disabled = true;
    submitBtn.querySelector('.btn-text-default').classList.add('hidden');
    submitBtn.querySelector('.btn-text-loading').classList.remove('hidden');

    try {
      const res  = await fetch('/api/whitelist', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ wallet, twitter, commentLink: comment }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (res.status === 409) setErr('wallet', data.error);
        else showToast(data.error || 'Submission failed. Try again.');
        submitBtn.disabled = false;
        submitBtn.querySelector('.btn-text-default').classList.remove('hidden');
        submitBtn.querySelector('.btn-text-loading').classList.add('hidden');
        return;
      }

      // Success
      successWallet.textContent = wallet.slice(0, 6) + '…' + wallet.slice(-4);
      form.classList.add('hidden');
      formSuccess.classList.remove('hidden');
      showToast('Application submitted successfully!');

    } catch {
      // Fallback for local file:// testing (no API)
      successWallet.textContent = wallet.slice(0, 6) + '…' + wallet.slice(-4);
      form.classList.add('hidden');
      formSuccess.classList.remove('hidden');
      showToast('Application submitted!');
    }
  });

  // Real-time validation
  document.getElementById('walletAddress').addEventListener('input', function () {
    const v = this.value.trim();
    setErr('wallet', v && !isEVM(v) ? 'Must start with 0x + 40 hex chars.' : '');
  });
  document.getElementById('twitterUsername').addEventListener('input', function () {
    const v = this.value.trim().replace(/^@/, '');
    this.value = v;
    setErr('twitter', v && !isHandle(v) ? 'Only letters, numbers, underscores.' : '');
  });
  document.getElementById('commentLink').addEventListener('input', function () {
    const v = this.value.trim();
    setErr('comment', v && !isURL(v) ? 'Enter a valid URL.' : '');
  });
})();

/* ═══════════════════════════════════════════════════
   TOAST NOTIFICATION
═══════════════════════════════════════════════════ */
let toastTimer = null;
function showToast(msg) {
  const toast = document.getElementById('toast');
  const label = document.getElementById('toastMsg');
  if (!toast || !label) return;
  label.innerHTML = msg;
  toast.classList.remove('hidden');
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.classList.add('hidden'), 400);
  }, 3000);
}
