'use strict';
const $ = (id) => document.getElementById(id);

/* ---------- Navigation (sidebar + cards) ---------- */
function show(tab) {
  document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === tab));
  document.querySelectorAll('.side nav button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  document.body.classList.toggle('on-home', tab === 'home');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  type('nexora@toolkit:~$ open ' + tab);
}
document.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => show(b.dataset.tab)));

/* ---------- Terminal typing + mouse spotlight ---------- */
let typeTimer;
function type(text) {
  clearTimeout(typeTimer);
  const el = $('typed');
  let i = 0;
  el.textContent = '';
  (function step() {
    el.textContent = text.slice(0, ++i);
    if (i < text.length) typeTimer = setTimeout(step, 28);
  })();
}
type('nexora@toolkit:~$ ./start --mode=local');
window.addEventListener('pointermove', (e) => {
  document.body.style.setProperty('--mx', e.clientX + 'px');
  document.body.style.setProperty('--my', e.clientY + 'px');
});

/* ---------- Password checker ---------- */
const COMMON = ['password','123456','qwerty','admin','letmein','welcome','iloveyou','abc123','111111'];
$('pwIn').addEventListener('input', () => {
  const p = $('pwIn').value;
  const tips = [];
  let pool = 0;
  if (/[a-z]/.test(p)) pool += 26; else tips.push('Add lowercase letters');
  if (/[A-Z]/.test(p)) pool += 26; else tips.push('Add uppercase letters');
  if (/\d/.test(p)) pool += 10; else tips.push('Add numbers');
  if (/[^A-Za-z0-9]/.test(p)) pool += 32; else tips.push('Add symbols');
  if (p.length < 12) tips.push('Use 12+ characters');
  let bits = p ? p.length * Math.log2(pool || 1) : 0;
  if (COMMON.some((c) => p.toLowerCase().includes(c))) { bits = Math.min(bits, 20); tips.push('Avoid common words like "password"'); }
  if (/(.)\1{2,}/.test(p)) { bits -= 10; tips.push('Avoid repeated characters'); }
  bits = Math.max(bits, 0);
  const levels = [[28,'Very weak','#ff2e4d'],[40,'Weak','#ff7a2d'],[60,'Fair','#f5b942'],[80,'Strong','#7bd88f'],[1e9,'Very strong','#22d3a0']];
  const lv = levels.find((l) => bits < l[0]);
  $('pwBar').style.width = p ? Math.min(100, bits * 1.1) + '%' : '0%';
  $('pwBar').style.background = lv[2];
  $('pwBar').style.color = lv[2];
  $('pwLabel').textContent = p ? lv[1] : '';
  $('pwLabel').style.color = lv[2];
  $('pwTime').textContent = p ? 'Estimated crack time (10 billion guesses/sec): ' + crackTime(bits) : '';
  const ul = $('pwTips'); ul.replaceChildren();
  tips.forEach((t) => { const li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
});
function crackTime(bits) {
  const s = Math.pow(2, bits) / 2 / 1e10;
  if (s < 1) return 'instantly';
  if (s > 31536000 * 1e9) return 'billions of years or more';
  const u = [[31536000*1e3,'thousand years'],[31536000,'years'],[86400,'days'],[3600,'hours'],[60,'minutes'],[1,'seconds']];
  for (const [sec, name] of u) if (s >= sec) return Math.round(s / sec).toLocaleString() + ' ' + name;
  return 'instantly';
}

/* ---------- Password generator ---------- */
$('genBtn').addEventListener('click', () => {
  const len = Math.min(64, Math.max(8, parseInt($('genLen').value) || 16));
  let chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  if ($('genSym').checked) chars += '!@#$%^&*()-_=+[]{}?';
  const lim = Math.floor(4294967296 / chars.length) * chars.length;
  let out = '';
  while (out.length < len) {
    const n = crypto.getRandomValues(new Uint32Array(1))[0];
    if (n < lim) out += chars[n % chars.length];
  }
  $('genOut').textContent = out;
});
$('genCopy').addEventListener('click', async () => {
  const t = $('genOut').textContent;
  if (!t) return;
  try { await navigator.clipboard.writeText(t); $('genCopy').textContent = 'Copied!'; }
  catch (e) { $('genCopy').textContent = 'Copy failed'; }
  setTimeout(() => { $('genCopy').textContent = 'Copy'; }, 1500);
});

/* ---------- Hash ---------- */
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
async function hashAll(bytes) {
  const out = [];
  for (const a of ['SHA-1', 'SHA-256', 'SHA-512']) out.push(a + ':\n' + hex(await crypto.subtle.digest(a, bytes)) + '\n');
  return out.join('\n');
}
$('hashBtn').addEventListener('click', async () => {
  $('hashOut').textContent = await hashAll(new TextEncoder().encode($('hashIn').value));
});
$('hashFile').addEventListener('change', async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  $('hashOut').textContent = 'File: ' + f.name + '\n\n' + await hashAll(await f.arrayBuffer());
});

/* ---------- Encoder / Decoder ---------- */
const rot = (s, n) => s.replace(/[a-z]/gi, (c) => {
  const base = c <= 'Z' ? 65 : 97;
  return String.fromCharCode((c.charCodeAt(0) - base + n + 26) % 26 + base);
});
function transform(decode) {
  const t = $('encType').value, s = $('encIn').value;
  const shift = (parseInt($('shift').value) || 3) % 26;
  try {
    if (t === 'base64') {
      if (!decode) return btoa(String.fromCharCode(...new TextEncoder().encode(s)));
      return new TextDecoder().decode(Uint8Array.from(atob(s.trim()), (c) => c.charCodeAt(0)));
    }
    if (t === 'hex') {
      if (!decode) return [...new TextEncoder().encode(s)].map((b) => b.toString(16).padStart(2, '0')).join(' ');
      const clean = s.replace(/\s+/g, '');
      if (!/^([0-9a-f]{2})+$/i.test(clean)) throw new Error('bad hex');
      return new TextDecoder().decode(Uint8Array.from(clean.match(/../g), (h) => parseInt(h, 16)));
    }
    if (t === 'url') return decode ? decodeURIComponent(s) : encodeURIComponent(s);
    if (t === 'rot13') return rot(s, 13);
    return rot(s, decode ? -shift : shift);
  } catch (e) { return 'Error: input is not valid for this format.'; }
}
$('encBtn').addEventListener('click', () => { $('encOut').textContent = transform(false); });
$('decBtn').addEventListener('click', () => { $('encOut').textContent = transform(true); });

/* ---------- JWT ---------- */
function b64url(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
}
$('jwtBtn').addEventListener('click', () => {
  const parts = $('jwtIn').value.trim().split('.');
  const out = $('jwtOut');
  if (parts.length !== 3) { out.textContent = 'Invalid JWT: it must have 3 parts separated by dots.'; return; }
  try {
    const h = JSON.parse(b64url(parts[0])), p = JSON.parse(b64url(parts[1]));
    let text = 'HEADER:\n' + JSON.stringify(h, null, 2) + '\n\nPAYLOAD:\n' + JSON.stringify(p, null, 2);
    if (p.exp) text += '\n\nExpires: ' + new Date(p.exp * 1000).toLocaleString() + (p.exp * 1000 < Date.now() ? '  (EXPIRED)' : '  (still valid by time)');
    if (String(h.alg).toLowerCase() === 'none') text += '\n\nWARNING: alg "none" means unsigned token. Dangerous.';
    text += '\n\nSignature NOT verified.';
    out.textContent = text;
  } catch (e) { out.textContent = 'Could not decode: token is malformed.'; }
});

/* ---------- Log analyzer ---------- */
const SAMPLE = [
  'Nov 27 10:01:02 sshd: Failed password for root from 203.0.113.9 port 51022',
  'Nov 27 10:01:04 sshd: Failed password for admin from 203.0.113.9 port 51023',
  'Nov 27 10:01:06 sshd: Failed password for ubuntu from 203.0.113.9 port 51024',
  'Nov 27 10:01:08 sshd: Failed password for root from 203.0.113.9 port 51025',
  'Nov 27 10:01:10 sshd: Failed password for test from 203.0.113.9 port 51026',
  'Nov 27 10:02:00 sshd: Accepted password for divyansh from 198.51.100.4 port 40000',
  'Nov 27 10:03:00 sshd: Failed password for divyansh from 198.51.100.4 port 40001'
].join('\n');
$('logSample').addEventListener('click', () => { $('logIn').value = SAMPLE; });
$('logBtn').addEventListener('click', () => {
  const lines = $('logIn').value.split('\n').filter((l) => l.trim());
  const fails = {}, users = {};
  let ok = 0, bad = 0;
  lines.forEach((l) => {
    const ip = (l.match(/\b\d{1,3}(?:\.\d{1,3}){3}\b/) || [])[0];
    if (/failed|invalid|denied/i.test(l)) {
      bad++;
      if (ip) {
        fails[ip] = (fails[ip] || 0) + 1;
        (users[ip] = users[ip] || new Set()).add((l.match(/for (?:invalid user )?(\S+)/i) || [])[1]);
      }
    } else if (/accepted|success/i.test(l)) ok++;
  });
  if (!lines.length) { $('logOut').textContent = 'Paste some logs first.'; return; }
  let t = 'Lines: ' + lines.length + '\nFailed: ' + bad + '\nSuccessful: ' + ok + '\n\n';
  const ips = Object.entries(fails).sort((a, b) => b[1] - a[1]);
  if (!ips.length) t += 'No failed attempts with IP addresses found.';
  ips.forEach(([ip, n]) => {
    const flag = n >= 5 ? 'LIKELY BRUTE FORCE' : n >= 3 ? 'Suspicious' : 'Normal';
    t += ip + ': ' + n + ' failures, ' + users[ip].size + ' usernames tried  [' + flag + ']\n';
  });
  t += '\nHeuristic only. 5+ failures from one IP is a common brute-force signal.';
  $('logOut').textContent = t;
});

/* ---------- 3D hero (Three.js) ---------- */
(function () {
  const cv = $('stage');
  if (typeof THREE === 'undefined') { cv.style.display = 'none'; console.warn('three.min.js not found: 3D hero skipped.'); return; }
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: innerWidth > 760, alpha: true }); }
  catch (e) { cv.style.display = 'none'; return; }

  const small = innerWidth < 760;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.75));

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x08060a, 0.06);
  const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  cam.position.set(0, 0.4, 8);
  const world = new THREE.Group();
  scene.add(world);

  // glowing core
  const core = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 1), new THREE.MeshBasicMaterial({ color: 0xff2e4d, wireframe: true }));
  const inner = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 0),
    new THREE.MeshStandardMaterial({ color: 0x1a0508, emissive: 0x7a0f22, roughness: 0.35, metalness: 0.8, flatShading: true }));
  core.add(shell, inner);
  world.add(core);

  // rings
  function ring(r, color, rx, rz) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.018, 12, 160), new THREE.MeshBasicMaterial({ color }));
    m.rotation.x = rx; m.rotation.z = rz;
    world.add(m);
    return m;
  }
  const ring1 = ring(2.3, 0xff5a70, 1.35, 0);
  const ring2 = ring(3.0, 0xc1127a, 1.1, 0.4);

  // lights
  scene.add(new THREE.AmbientLight(0xffffff, 0.25));
  const pl = new THREE.PointLight(0xff2e4d, 2.2, 20); pl.position.set(2, 3, 4); scene.add(pl);
  const pl2 = new THREE.PointLight(0xc1127a, 1.4, 20); pl2.position.set(-3, -2, 3); scene.add(pl2);

  // floating debris
  const geo = new THREE.DodecahedronGeometry(1, 0);
  const mat = new THREE.MeshStandardMaterial({ color: 0x2a0c12, emissive: 0x2a0510, roughness: 0.6, metalness: 0.5, flatShading: true });
  const debris = [];
  const N = small ? 35 : 80;
  for (let i = 0; i < N; i++) {
    const m = new THREE.Mesh(geo, mat);
    m.scale.setScalar(0.04 + Math.random() * 0.16);
    m.userData = {
      a: Math.random() * Math.PI * 2,
      r: 2.6 + Math.random() * 2.6,
      y: (Math.random() - 0.5) * 3,
      sp: (0.05 + Math.random() * 0.18) * (Math.random() < 0.5 ? -1 : 1),
      rs: Math.random() * 2
    };
    world.add(m);
    debris.push(m);
  }

  // dust particles
  const P = small ? 250 : 700;
  const pos = new Float32Array(P * 3);
  for (let i = 0; i < P * 3; i++) pos[i] = (Math.random() - 0.5) * (i % 3 === 1 ? 10 : 18);
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xff6b7d, size: 0.03, transparent: true, opacity: 0.7 }));
  scene.add(dust);

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    world.position.set(w > 900 ? 2.4 : 0, w > 900 ? 0 : -1.4, 0);
    world.scale.setScalar(w > 900 ? 1 : 0.8);
  }
  window.addEventListener('resize', resize);
  resize();

  let mx = 0, my = 0;
  window.addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });

  if (calm) { renderer.render(scene, cam); return; }

  const t0 = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    if (!document.body.classList.contains('on-home') || document.hidden) return;
    const t = (now - t0) / 1000;
    core.rotation.y = t * 0.35;
    core.rotation.x = t * 0.18;
    shell.scale.setScalar(1 + Math.sin(t * 1.5) * 0.03);
    ring1.rotation.z = t * 0.4;
    ring2.rotation.z = 0.4 - t * 0.25;
    debris.forEach((m) => {
      const d = m.userData, a = d.a + t * d.sp;
      m.position.set(Math.cos(a) * d.r, d.y + Math.sin(t + d.a) * 0.15, Math.sin(a) * d.r);
      m.rotation.x = t * d.rs;
      m.rotation.y = t * d.rs * 0.7;
    });
    dust.rotation.y = t * 0.02;
    world.rotation.y += (mx * 0.6 - world.rotation.y) * 0.04;
    world.rotation.x += (my * 0.35 - world.rotation.x) * 0.04;
    cam.position.x += (mx * 1.2 - cam.position.x) * 0.03;
    cam.lookAt(0, 0, 0);
    renderer.render(scene, cam);
  }
  requestAnimationFrame(frame);
})();