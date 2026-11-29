/* Piccolo motore 3D su canvas 2D: scatole con facce colorate o con texture,
   prospettiva, ombreggiatura, ordinamento per profondità. Funziona uguale su ogni browser. */
window.View3D = (function () {
  const D2R = Math.PI / 180;

  function makeTex(w, h, draw) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h); return c;
  }
  const TEX = {
    steel: () => makeTex(256, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#d3d6da"); gr.addColorStop(1, "#a9adb3");
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .06})`; g.fillRect(Math.random() * w, Math.random() * h, 40 + Math.random() * 80, 1); }
    }),
    coil: () => makeTex(256, 224, (g, w, h) => {
      g.fillStyle = "#2b0d06"; g.fillRect(0, 0, w, h);
      g.strokeStyle = "#ff4a1c"; g.lineWidth = 7; g.lineCap = "round"; g.shadowColor = "#ff6a2a"; g.shadowBlur = 10;
      g.beginPath(); const n = 9, m = 14;
      for (let i = 0; i < n; i++) { const x = m + i * (w - 2 * m) / (n - 1); if (i % 2 === 0) { g.moveTo(x, m); g.lineTo(x, h - m); } else { g.moveTo(x, h - m); g.lineTo(x, m); } }
      g.stroke();
      g.beginPath(); for (let i = 0; i < n - 1; i++) { const x1 = m + i * (w - 2 * m) / (n - 1), x2 = m + (i + 1) * (w - 2 * m) / (n - 1), y = i % 2 === 0 ? h - m : m; g.moveTo(x1, y); g.lineTo(x2, y); } g.stroke();
    }),
    filter: () => makeTex(128, 128, (g, w, h) => {
      g.fillStyle = "#1b1b1b"; g.fillRect(0, 0, w, h); g.fillStyle = "#454545";
      for (let y = 3; y < h; y += 6) for (let x = 3; x < w; x += 6) { g.beginPath(); g.arc(x, y, 1.3, 0, 7); g.fill(); }
    }),
    chamber: () => makeTex(128, 128, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#e6e8ea"); gr.addColorStop(1, "#bfc3c8");
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    })
  };

  function loadImg(src) { const i = new Image(); i.decoding = "async"; i.src = src; return i; }

  // corner order per face: TL, TR, BR, BL seen from outside; normals in local space
  const FACES = {
    front: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], [0, 0, 1]],
    back: [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1], [0, 0, -1]],
    left: [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, 0, 0]],
    right: [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1], [1, 0, 0]],
    top: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], [0, -1, 0]],
    bottom: [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1], [0, 1, 0]]
  };
  const LIGHT = (() => { const v = [-.35, -.85, .55], l = Math.hypot(...v); return v.map(x => x / l); })();

  function texTri(ctx, img, p0, p1, p2, t0, t1, t2) {
    // affine map from texture triangle (t) to screen triangle (p)
    const [x0, y0] = p0, [x1, y1] = p1, [x2, y2] = p2;
    const [u0, v0] = t0, [u1, v1] = t1, [u2, v2] = t2;
    const det = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0);
    if (!det) return;
    const a = ((x1 - x0) * (v2 - v0) - (x2 - x0) * (v1 - v0)) / det;
    const b = ((x2 - x0) * (u1 - u0) - (x1 - x0) * (u2 - u0)) / det;
    const c = ((y1 - y0) * (v2 - v0) - (y2 - y0) * (v1 - v0)) / det;
    const d = ((y2 - y0) * (u1 - u0) - (y1 - y0) * (u2 - u0)) / det;
    const e = x0 - a * u0 - b * v0, f = y0 - c * u0 - d * v0;
    ctx.save();
    const cx = (x0 + x1 + x2) / 3, cy = (y0 + y1 + y2) / 3, g = .8; // grow a little to hide seams
    ctx.beginPath();
    [p0, p1, p2].forEach(([x, y], i) => { const dx = x - cx, dy = y - cy, L = Math.hypot(dx, dy) || 1; const X = x + dx / L * g, Y = y + dy / L * g; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); });
    ctx.closePath(); ctx.clip();
    ctx.transform(a, c, b, d, e, f);
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  }

  class Scene {
    constructor(canvas) {
      this.cv = canvas; this.ctx = canvas.getContext("2d");
      this.boxes = []; this.rx = -18; this.ry = -32; this.scale = 1; this.panX = 0; this.panY = 0;
      this.f = 1700; this.cy = .55; this.floor = null; this.dpr = 1;
      this.resize();
    }
    resize() {
      const r = this.cv.getBoundingClientRect(); this.dpr = Math.min(2, window.devicePixelRatio || 1);
      this.W = r.width; this.H = r.height;
      this.cv.width = Math.round(r.width * this.dpr); this.cv.height = Math.round(r.height * this.dpr);
    }
    rot([x, y, z]) {
      const cy = Math.cos(this.ry * D2R), sy = Math.sin(this.ry * D2R), cx = Math.cos(this.rx * D2R), sx = Math.sin(this.rx * D2R);
      const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
      const y2 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
      return [x1, y2, z2];
    }
    proj([x, y, z]) {
      const k = this.f / (this.f - z) * this.scale;
      return [this.W / 2 + this.panX + x * k, this.H * this.cy + this.panY + y * k, z];
    }
    project(p) { return this.proj(this.rot(p)); }
    draw() {
      const g = this.ctx; g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.clearRect(0, 0, this.W, this.H);
      if (this.floor) this.floor(g, this);
      const polys = [];
      for (const b of this.boxes) {
        if (b.hidden) continue;
        const hw = b.w / 2, hh = b.h / 2, hd = b.d / 2, [ox, oy, oz] = b.pos;
        for (const name in FACES) {
          const sk = b.skin[name]; if (!sk) continue;
          const F = FACES[name];
          const wp = F.slice(0, 4).map(([a, c, e]) => this.rot([ox + a * hw, oy + c * hh, oz + e * hd]));
          const n = this.rot(F[4]);
          const ctr = wp.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4, s[2] + p[2] / 4], [0, 0, 0]);
          const toCam = [-ctr[0], -ctr[1], this.f - ctr[2]];
          const facing = n[0] * toCam[0] + n[1] * toCam[1] + n[2] * toCam[2];
          if (facing <= 0 && !sk.double) continue;
          const nn = facing <= 0 ? n.map(v => -v) : n;
          const light = .52 + .48 * Math.max(0, nn[0] * LIGHT[0] + nn[1] * LIGHT[1] + nn[2] * LIGHT[2]);
          polys.push({ pts: wp.map(p => this.proj(p)), wp, depth: ctr[2], sk, light, alpha: b.alpha == null ? 1 : b.alpha, glow: b.glow && name === "top" });
        }
      }
      polys.sort((a, b) => a.depth - b.depth);
      for (const P of polys) {
        const [p0, p1, p2, p3] = P.pts; g.globalAlpha = P.alpha;
        const path = () => { g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.lineTo(p3[0], p3[1]); g.closePath(); };
        const img = P.sk.img;
        if (P.glow) { g.save(); path(); g.shadowColor = "rgba(255,80,30,.85)"; g.shadowBlur = 28 * this.scale; g.fillStyle = "#3a1208"; g.fill(); g.restore(); }
        if (img && P.alpha >= 1 && (img.naturalWidth || img.width)) {
          const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
          const N = P.sk.sub || 1;
          if (N === 1) {
            texTri(g, img, p0, p1, p2, [0, 0], [iw, 0], [iw, ih]);
            texTri(g, img, p0, p2, p3, [0, 0], [iw, ih], [0, ih]);
          } else {
            // subdivide the face in a grid so the photo follows the perspective without bending
            const [A, B, C, Dd] = P.wp, grid = [];
            for (let r = 0; r <= N; r++) {
              const row = [], t = r / N;
              for (let q = 0; q <= N; q++) {
                const s = q / N, w = [0, 1, 2].map(i => (A[i] * (1 - s) + B[i] * s) * (1 - t) + (Dd[i] * (1 - s) + C[i] * s) * t);
                row.push(this.proj(w));
              }
              grid.push(row);
            }
            for (let r = 0; r < N; r++) for (let q = 0; q < N; q++) {
              const u0 = iw * q / N, u1 = iw * (q + 1) / N, v0 = ih * r / N, v1 = ih * (r + 1) / N;
              const a0 = grid[r][q], a1 = grid[r][q + 1], a2 = grid[r + 1][q + 1], a3 = grid[r + 1][q];
              texTri(g, img, a0, a1, a2, [u0, v0], [u1, v0], [u1, v1]);
              texTri(g, img, a0, a2, a3, [u0, v0], [u1, v1], [u0, v1]);
            }
          }
        } else { path(); g.fillStyle = P.sk.color || P.sk.flat || "#8f9399"; g.fill(); }
        if (!P.sk.noShade) { path(); g.fillStyle = `rgba(0,0,0,${(1 - P.light) * .85})`; g.fill(); }
        if (P.sk.edge !== false && P.alpha >= 1) { path(); g.strokeStyle = "rgba(255,255,255,.08)"; g.lineWidth = .6; g.stroke(); }
      }
      g.globalAlpha = 1;
    }
  }
  return { Scene, TEX, loadImg };
})();
