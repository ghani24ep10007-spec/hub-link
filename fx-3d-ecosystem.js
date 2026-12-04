(function () {
  if (window.__GHANI_3D_ACTIVE__) return;
  window.__GHANI_3D_ACTIVE__ = true;

  var enabled = localStorage.getItem('ghani_3d_fx') !== 'off';
  var accent = document.documentElement.getAttribute('data-3d-accent') || '#22d3ee';
  var accent2 = document.documentElement.getAttribute('data-3d-accent2') || '#6366f1';

  var style = document.createElement('style');
  style.textContent = [
    '.g3d-tilt{transform-style:preserve-3d;will-change:transform;transition:transform 0.22s cubic-bezier(0.16,1,0.3,1),box-shadow 0.25s ease;}',
    '.g3d-orb-wrap{position:fixed;left:16px;bottom:64px;z-index:42;width:74px;height:74px;border-radius:20px;background:rgba(6,11,24,0.82);backdrop-filter:blur(12px);border:1px solid rgba(34,211,238,0.38);box-shadow:0 14px 36px rgba(0,0,0,0.48);cursor:grab;display:flex;align-items:center;justify-content:center;user-select:none;transition:transform 0.25s ease,opacity 0.25s ease;}',
    '.g3d-orb-wrap:hover{transform:scale(1.08);border-color:#10b981;}',
    '.g3d-orb-wrap:active{cursor:grabbing;}',
    '.g3d-dock{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:43;display:flex;align-items:center;gap:5px;padding:6px 10px;border-radius:999px;background:rgba(6,10,22,0.86);backdrop-filter:blur(14px);border:1px solid rgba(148,163,184,0.28);box-shadow:0 14px 38px rgba(0,0,0,0.55);max-width:94vw;overflow-x:auto;}',
    '.g3d-dock a,.g3d-dock button{font-family:Segoe UI,system-ui,sans-serif;font-size:11px;font-weight:700;color:#e2e8f0;text-decoration:none;padding:6px 10px;border-radius:999px;border:1px solid transparent;background:transparent;cursor:pointer;white-space:nowrap;transition:all 0.2s ease;}',
    '.g3d-dock a:hover,.g3d-dock button:hover{background:rgba(99,102,241,0.28);border-color:rgba(34,211,238,0.45);color:#fff;transform:translateY(-2px);}',
    '.g3d-dock .g3d-pill-on{background:rgba(16,185,129,0.22);border-color:rgba(16,185,129,0.5);color:#6ee7b7;}',
    '@media print{.g3d-orb-wrap,.g3d-dock{display:none!important;}}',
    '@media (max-width:640px){.g3d-orb-wrap{width:56px;height:56px;bottom:68px;left:10px;}}'
  ].join('');
  document.head.appendChild(style);

  // 1. 3D Perspective Tilt + Specular Glare pada kartu/panel
  function attachTilt(el) {
    if (el.dataset.g3dBound) return;
    el.dataset.g3dBound = '1';
    el.classList.add('g3d-tilt');
    el.addEventListener('mousemove', function (e) {
      if (!enabled) return;
      var r = el.getBoundingClientRect();
      if (r.width < 80 || r.height < 60) return;
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      var rx = (-y * 9).toFixed(2);
      var ry = (x * 9).toFixed(2);
      el.style.transform = 'perspective(900px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg) translateY(-3px)';
    });
    el.addEventListener('mouseleave', function () {
      el.style.transform = '';
    });
  }

  function scanCards() {
    var sel = '.card-lift,.card,.glass-card,.qa-card,.art-card,.prod-item,.user-slot,.timer-box';
    document.querySelectorAll(sel).forEach(attachTilt);
  }
  scanCards();
  var mo = new MutationObserver(scanCards);
  mo.observe(document.body, { childList: true, subtree: true });

  // 2. Interactive 3D Rotating Wireframe Polyhedron (Pure 3D Projection Math, 60fps)
  var orb = document.createElement('div');
  orb.className = 'g3d-orb-wrap';
  orb.title = 'Drag untuk memutar objek 3D interaktif | Klik 2x reset';
  var cv = document.createElement('canvas');
  cv.width = 72; cv.height = 72;
  orb.appendChild(cv);
  document.body.appendChild(orb);

  var ctx = cv.getContext('2d');
  var verts = [
    [-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],
    [-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1],
    [0,-1.55,0],[0,1.55,0]
  ];
  var edges = [
    [0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],
    [0,4],[1,5],[2,6],[3,7],[0,8],[1,8],[4,8],[5,8],
    [2,9],[3,9],[6,9],[7,9]
  ];
  var ax = 0.5, ay = 0.7, vx = 0.012, vy = 0.018, dragging = false, lx = 0, ly = 0;

  orb.addEventListener('pointerdown', function (e) { dragging = true; lx = e.clientX; ly = e.clientY; });
  window.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    ay += (e.clientX - lx) * 0.02;
    ax += (e.clientY - ly) * 0.02;
    lx = e.clientX; ly = e.clientY;
  });
  window.addEventListener('pointerup', function () { dragging = false; });
  orb.addEventListener('dblclick', function () { ax = 0.5; ay = 0.7; });

  function draw3D() {
    ctx.clearRect(0, 0, 72, 72);
    if (!dragging && enabled) { ax += vx; ay += vy; }
    var sx = Math.sin(ax), cx = Math.cos(ax), sy = Math.sin(ay), cy = Math.cos(ay);
    var proj = verts.map(function (v) {
      var x1 = v[0] * cy - v[2] * sy;
      var z1 = v[0] * sy + v[2] * cy;
      var y2 = v[1] * cx - z1 * sx;
      var z2 = v[1] * sx + z1 * cx;
      var scale = 68 / (4.1 - z2);
      return [36 + x1 * scale, 36 + y2 * scale, z2];
    });
    for (var i = 0; i < edges.length; i++) {
      var a = proj[edges[i][0]], b = proj[edges[i][1]];
      ctx.strokeStyle = i < 12 ? accent : accent2;
      ctx.lineWidth = i < 12 ? 1.5 : 1.1;
      ctx.globalAlpha = enabled ? 0.9 : 0.3;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
    for (var j = 0; j < proj.length; j++) {
      ctx.fillStyle = j >= 8 ? '#10b981' : '#ffffff';
      ctx.beginPath();
      ctx.arc(proj[j][0], proj[j][1], j >= 8 ? 2.4 : 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(draw3D);
  }
  draw3D();

  // 3. Global 3D Ecosystem Switcher Dock (Akses Cepat Seluruh WebApp .my.id)
  var dock = document.createElement('nav');
  dock.className = 'g3d-dock';
  dock.setAttribute('aria-label', 'Ghani Ecosystem 3D Dock');
  var links = [
    ['App OS', 'https://ghani-jasa-secsion.vercel.app/'],
    ['Kasir', 'https://kasir.syifanur.my.id/'],
    ['Invoice', 'https://invoice.syifanur.my.id/'],
    ['DevTools', 'https://tools.ghanisyifa.my.id/'],
    ['WiFi', 'https://wifi.ghanisyifa.my.id/'],
    ['Syifa', 'https://selamanya.syifanur.my.id/'],
    ['Portofolio', 'https://rizqighaniadinata.my.id/']
  ];
  links.forEach(function (it) {
    var a = document.createElement('a');
    a.href = it[1];
    a.textContent = it[0];
    if (location.href.indexOf(it[1].replace('https://', '').replace('/', '')) !== -1) {
      a.className = 'g3d-pill-on';
    }
    dock.appendChild(a);
  });
  var tBtn = document.createElement('button');
  tBtn.type = 'button';
  tBtn.className = enabled ? 'g3d-pill-on' : '';
  tBtn.textContent = enabled ? '3D: ON' : '3D: OFF';
  tBtn.onclick = function () {
    enabled = !enabled;
    localStorage.setItem('ghani_3d_fx', enabled ? 'on' : 'off');
    tBtn.textContent = enabled ? '3D: ON' : '3D: OFF';
    tBtn.className = enabled ? 'g3d-pill-on' : '';
    orb.style.opacity = enabled ? '1' : '0.35';
  };
  dock.appendChild(tBtn);
  document.body.appendChild(dock);
})();