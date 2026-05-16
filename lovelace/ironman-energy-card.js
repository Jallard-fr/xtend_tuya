/**
 * Iron Man Energy Card — JARVIS HUD Style
 * Custom Lovelace card for Home Assistant
 *
 * Config:
 *   solar_entity        (required) — power production in W
 *   grid_import_entity  (required) — grid import in W
 *   grid_export_entity  (required) — grid export in W
 *   clim_entity         (optional) — input_boolean or switch for climate
 *   title               (optional) — override header text
 */

const CARD_VERSION = '1.0.0';

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700&family=Share+Tech+Mono&display=swap');

  :host { display: block; }

  .card {
    position: relative;
    background: linear-gradient(160deg, #03060d 0%, #060f1c 50%, #03060d 100%);
    border: 1px solid rgba(0,212,255,0.25);
    border-radius: 10px;
    padding: 14px 16px 12px;
    overflow: hidden;
    box-shadow:
      0 0 30px rgba(0,212,255,0.06),
      inset 0 0 60px rgba(0,0,0,0.5);
    font-family: 'Share Tech Mono', 'Orbitron', 'Courier New', monospace;
  }

  /* HUD grid overlay */
  .card::before {
    content: '';
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(0,212,255,0.04) 1px, transparent 1px),
      linear-gradient(90deg, rgba(0,212,255,0.04) 1px, transparent 1px);
    background-size: 28px 28px;
    pointer-events: none;
    border-radius: inherit;
  }

  /* Scan line */
  .card::after {
    content: '';
    position: absolute;
    inset: 0;
    background: repeating-linear-gradient(
      transparent 0px, transparent 3px,
      rgba(0,0,0,0.15) 3px, rgba(0,0,0,0.15) 4px
    );
    pointer-events: none;
    border-radius: inherit;
    opacity: 0.4;
  }

  /* Corner HUD brackets */
  .hud-corner {
    position: absolute;
    width: 18px;
    height: 18px;
    z-index: 1;
  }
  .hud-corner::before,
  .hud-corner::after {
    content: '';
    position: absolute;
    background: #00d4ff;
  }
  .hud-corner::before { width: 100%; height: 2px; top: 0; left: 0; }
  .hud-corner::after  { width: 2px; height: 100%; top: 0; left: 0; }
  .hud-corner.tl { top: 6px; left: 6px; }
  .hud-corner.tr { top: 6px; right: 6px; transform: scaleX(-1); }
  .hud-corner.bl { bottom: 6px; left: 6px; transform: scaleY(-1); }
  .hud-corner.br { bottom: 6px; right: 6px; transform: scale(-1); }

  /* Title bar */
  .title-bar {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    margin-bottom: 4px;
  }
  .title-text {
    color: #00d4ff;
    font-size: 10px;
    letter-spacing: 4px;
    text-transform: uppercase;
    text-shadow: 0 0 12px rgba(0,212,255,0.7);
  }
  .status-dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: #00ff88;
    box-shadow: 0 0 8px #00ff88;
    animation: blink 2.4s ease-in-out infinite;
  }
  @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.3} }

  /* SVG container */
  .flow-svg {
    position: relative;
    z-index: 1;
    width: 100%;
    display: block;
  }

  /* Stats row */
  .stats-bar {
    position: relative;
    z-index: 1;
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 6px;
    margin-top: 8px;
    padding-top: 8px;
    border-top: 1px solid rgba(0,212,255,0.15);
  }
  .stat-item {
    text-align: center;
    padding: 6px 4px;
    background: rgba(0,212,255,0.04);
    border: 1px solid rgba(0,212,255,0.15);
    border-radius: 4px;
  }
  .stat-label {
    color: rgba(0,212,255,0.5);
    font-size: 8px;
    letter-spacing: 2px;
    text-transform: uppercase;
    margin-bottom: 3px;
  }
  .stat-value {
    font-size: 15px;
    font-weight: 700;
    color: #00d4ff;
    text-shadow: 0 0 8px rgba(0,212,255,0.5);
    line-height: 1;
  }
  .stat-unit {
    color: rgba(0,212,255,0.35);
    font-size: 9px;
  }
  .good  { color: #00ff88 !important; text-shadow: 0 0 8px rgba(0,255,136,0.5) !important; }
  .mid   { color: #ffaa00 !important; text-shadow: 0 0 8px rgba(255,170,0,0.5) !important; }
  .bad   { color: #ff4444 !important; text-shadow: 0 0 8px rgba(255,68,68,0.5) !important; }

  /* Timestamp */
  .timestamp {
    position: relative;
    z-index: 1;
    text-align: right;
    color: rgba(0,212,255,0.3);
    font-size: 8px;
    letter-spacing: 1px;
    margin-top: 4px;
  }
`;

// SVG template — viewBox 560 x 220
const SVG_TEMPLATE = `
<defs>
  <filter id="im-glow" x="-30%" y="-30%" width="160%" height="160%">
    <feGaussianBlur stdDeviation="2.5" result="blur"/>
    <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
  <filter id="im-glow-strong" x="-50%" y="-50%" width="200%" height="200%">
    <feGaussianBlur stdDeviation="5" result="blur"/>
    <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
  <radialGradient id="rg-solar" cx="50%" cy="50%" r="50%">
    <stop offset="0%" stop-color="#ff8800" stop-opacity="0.22"/>
    <stop offset="100%" stop-color="#ff8800" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="rg-grid" cx="50%" cy="50%" r="50%">
    <stop offset="0%" stop-color="#ff3333" stop-opacity="0.16"/>
    <stop offset="100%" stop-color="#ff3333" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="rg-home" cx="50%" cy="50%" r="50%">
    <stop offset="0%" stop-color="#00d4ff" stop-opacity="0.18"/>
    <stop offset="100%" stop-color="#00d4ff" stop-opacity="0"/>
  </radialGradient>
  <marker id="arrow-solar" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
    <path d="M0,0 L0,6 L6,3 Z" fill="#ff8800" opacity="0.6"/>
  </marker>
  <marker id="arrow-grid" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
    <path d="M0,0 L0,6 L6,3 Z" fill="#ff3333" opacity="0.6"/>
  </marker>
  <marker id="arrow-clim" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
    <path d="M0,0 L0,6 L6,3 Z" fill="#00aaff" opacity="0.6"/>
  </marker>
</defs>

<!-- Ambient halos -->
<ellipse cx="80" cy="90" rx="68" ry="68" fill="url(#rg-solar)"/>
<ellipse cx="480" cy="90" rx="68" ry="68" fill="url(#rg-grid)"/>
<ellipse cx="280" cy="80" rx="78" ry="78" fill="url(#rg-home)"/>

<!-- Flow paths -->
<path id="path-solar" d="M 124 90 C 180 90 220 80 236 80"
      stroke="#ff8800" stroke-width="1.5" fill="none" stroke-opacity="0.35"
      stroke-dasharray="5 4" marker-end="url(#arrow-solar)"/>
<path id="path-grid"  d="M 436 90 C 380 90 340 80 324 80"
      stroke="#ff3333" stroke-width="1.5" fill="none" stroke-opacity="0.35"
      stroke-dasharray="5 4" marker-end="url(#arrow-grid)"/>
<path id="path-clim"  d="M 280 124 L 280 169"
      stroke="#00aaff" stroke-width="1.5" fill="none" stroke-opacity="0.35"
      stroke-dasharray="4 4" marker-end="url(#arrow-clim)"/>

<!-- Particles group -->
<g id="im-particles"></g>

<!-- ── SOLAR NODE ─────────────────────────────────── -->
<g transform="translate(80,90)">
  <!-- Spinning outer ring -->
  <circle id="ring-solar" r="44" fill="none" stroke="#ff8800" stroke-width="1"
          stroke-opacity="0.5" stroke-dasharray="10 5"/>
  <!-- Main circle -->
  <circle r="36" fill="#0b0500" stroke="#ff8800" stroke-width="1.8"/>
  <!-- Sun rays -->
  <line x1="0" y1="-40" x2="0"   y2="-46" stroke="#ff8800" stroke-width="1.5" opacity="0.65"/>
  <line x1="28" y1="-28" x2="32" y2="-32" stroke="#ff8800" stroke-width="1.5" opacity="0.65"/>
  <line x1="40" y1="0"  x2="46"  y2="0"   stroke="#ff8800" stroke-width="1.5" opacity="0.65"/>
  <line x1="28" y1="28" x2="32"  y2="32"  stroke="#ff8800" stroke-width="1.5" opacity="0.65"/>
  <line x1="0"  y1="40" x2="0"   y2="46"  stroke="#ff8800" stroke-width="1.5" opacity="0.65"/>
  <line x1="-28" y1="28" x2="-32" y2="32" stroke="#ff8800" stroke-width="1.5" opacity="0.65"/>
  <line x1="-40" y1="0" x2="-46"  y2="0"  stroke="#ff8800" stroke-width="1.5" opacity="0.65"/>
  <line x1="-28" y1="-28" x2="-32" y2="-32" stroke="#ff8800" stroke-width="1.5" opacity="0.65"/>
  <!-- Concentric circles (solar panel look) -->
  <circle r="18" fill="none" stroke="#ff8800" stroke-width="0.6" opacity="0.35"/>
  <!-- Core icon -->
  <circle r="7" fill="#ff8800" opacity="0.85" filter="url(#im-glow)"/>
  <!-- Labels -->
  <text x="0" y="52" text-anchor="middle" font-size="8" fill="#ff8800"
        letter-spacing="2" font-family="monospace" opacity="0.85">SOLAIRE</text>
  <text x="0" y="65" text-anchor="middle" font-size="12" fill="#ffaa33"
        font-family="'Share Tech Mono', monospace" id="val-solar">-- W</text>
</g>

<!-- ── HOME NODE ──────────────────────────────────── -->
<g transform="translate(280,80)">
  <!-- Spinning outer ring -->
  <circle id="ring-home" r="52" fill="none" stroke="#00d4ff" stroke-width="1"
          stroke-opacity="0.35" stroke-dasharray="8 4"/>
  <!-- Main circle -->
  <circle r="44" fill="#00080f" stroke="#00d4ff" stroke-width="2.2"/>
  <!-- Inner decorative ring -->
  <circle r="36" fill="none" stroke="#00d4ff" stroke-width="0.5" opacity="0.3"/>
  <!-- Cross hairs -->
  <line x1="-44" y1="0" x2="-37" y2="0" stroke="#00d4ff" stroke-width="1" opacity="0.5"/>
  <line x1="44"  y1="0" x2="37"  y2="0" stroke="#00d4ff" stroke-width="1" opacity="0.5"/>
  <line x1="0" y1="-44" x2="0" y2="-37" stroke="#00d4ff" stroke-width="1" opacity="0.5"/>
  <!-- House icon (custom path) -->
  <g transform="translate(0,-2)" filter="url(#im-glow)">
    <!-- Roof -->
    <polygon points="0,-22 18,-8 -18,-8" fill="none" stroke="#00d4ff" stroke-width="2" stroke-linejoin="round"/>
    <!-- Walls -->
    <rect x="-13" y="-8" width="26" height="20" fill="none" stroke="#00d4ff" stroke-width="2"/>
    <!-- Door -->
    <rect x="-5" y="3" width="10" height="9" rx="1" fill="#00d4ff" opacity="0.7"/>
    <!-- Window -->
    <rect x="-11" y="-4" width="7" height="6" fill="#00d4ff" opacity="0.4"/>
    <rect x="4"   y="-4" width="7" height="6" fill="#00d4ff" opacity="0.4"/>
  </g>
  <!-- Labels -->
  <text x="0" y="58" text-anchor="middle" font-size="7" fill="#00d4ff"
        letter-spacing="2" font-family="monospace" opacity="0.8">CONSOMMATION</text>
  <text x="0" y="72" text-anchor="middle" font-size="13" fill="#00eeff"
        font-family="'Share Tech Mono', monospace" id="val-home">-- W</text>
</g>

<!-- ── GRID NODE ──────────────────────────────────── -->
<g transform="translate(480,90)">
  <!-- Spinning outer ring -->
  <circle id="ring-grid" r="44" fill="none" stroke="#ff3333" stroke-width="1"
          stroke-opacity="0.5" stroke-dasharray="10 5"/>
  <!-- Main circle -->
  <circle r="36" fill="#0d0000" stroke="#ff3333" stroke-width="1.8"/>
  <!-- Tower lines (pylon look) -->
  <line x1="-10" y1="-30" x2="0"   y2="28" stroke="#ff3333" stroke-width="0.8" opacity="0.4"/>
  <line x1="10"  y1="-30" x2="0"   y2="28" stroke="#ff3333" stroke-width="0.8" opacity="0.4"/>
  <line x1="-18" y1="-18" x2="18"  y2="-18" stroke="#ff3333" stroke-width="0.8" opacity="0.4"/>
  <line x1="-14" y1="-2"  x2="14"  y2="-2"  stroke="#ff3333" stroke-width="0.8" opacity="0.4"/>
  <!-- Lightning bolt (EDF) -->
  <path d="M5,-18 L-7,2 L3,2 L-5,18 L9,-2 L-1,-2 Z"
        fill="#ff3333" filter="url(#im-glow)" opacity="0.9"/>
  <!-- Labels -->
  <text x="0" y="52" text-anchor="middle" font-size="8" fill="#ff3333"
        letter-spacing="2" font-family="monospace" opacity="0.85">RÉSEAU EDF</text>
  <text x="0" y="65" text-anchor="middle" font-size="12" fill="#ff5555"
        font-family="'Share Tech Mono', monospace" id="val-grid">-- W</text>
</g>

<!-- ── CLIM NODE ─────────────────────────────────── -->
<g id="g-clim" transform="translate(280,186)">
  <rect id="rect-clim" x="-40" y="-17" width="80" height="34" rx="5"
        fill="#000c1a" stroke="#00aaff" stroke-width="1.5"/>
  <!-- Snowflake -->
  <g id="icon-clim" fill="#00aaff" opacity="0.9">
    <line x1="-22" y1="0" x2="-10" y2="0" stroke="#00aaff" stroke-width="1.5"/>
    <line x1="-19" y1="-3" x2="-16" y2="0" stroke="#00aaff" stroke-width="1"/>
    <line x1="-19" y1="3"  x2="-16" y2="0" stroke="#00aaff" stroke-width="1"/>
    <circle r="4" fill="#00aaff" filter="url(#im-glow)"/>
    <line x1="0" y1="-8" x2="0" y2="8"  stroke="#00aaff" stroke-width="1.5"/>
    <line x1="-4" y1="-6" x2="0" y2="-4" stroke="#00aaff" stroke-width="1"/>
    <line x1="4"  y1="-6" x2="0" y2="-4" stroke="#00aaff" stroke-width="1"/>
    <line x1="-4" y1="6"  x2="0" y2="4"  stroke="#00aaff" stroke-width="1"/>
    <line x1="4"  y1="6"  x2="0" y2="4"  stroke="#00aaff" stroke-width="1"/>
  </g>
  <text x="14" y="-4" font-size="7" fill="#00aaff" letter-spacing="2"
        font-family="monospace" id="label-clim">CLIM</text>
  <text x="14" y="9" font-size="11" fill="#00ccff"
        font-family="'Share Tech Mono', monospace" id="status-clim">--</text>
</g>
`;

class IronmanEnergyCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._raf = null;
    this._rotAngle = 0;
    this._particles = { solar: [], grid: [], clim: [] };
    this._power = { solar: 0, gridImport: 0, gridExport: 0, climOn: false };
    this._tsInterval = null;
  }

  setConfig(config) {
    if (!config.solar_entity) throw new Error('[ironman-energy-card] solar_entity is required');
    if (!config.grid_import_entity) throw new Error('[ironman-energy-card] grid_import_entity is required');
    this._config = config;
    this._build();
  }

  set hass(hass) {
    this._hass = hass;
    this._updateValues();
  }

  _s(id) { return this.shadowRoot.getElementById(id); }

  _stateNum(entity) {
    if (!this._hass || !entity) return 0;
    const s = this._hass.states[entity];
    return s ? (parseFloat(s.state) || 0) : 0;
  }

  _stateBool(entity) {
    if (!this._hass || !entity) return false;
    const s = this._hass.states[entity];
    return s ? s.state === 'on' : false;
  }

  _build() {
    const shadow = this.shadowRoot;
    // Cancel any running animation
    if (this._raf) cancelAnimationFrame(this._raf);
    if (this._tsInterval) clearInterval(this._tsInterval);

    shadow.innerHTML = '';
    const styleEl = document.createElement('style');
    styleEl.textContent = CSS;
    shadow.appendChild(styleEl);

    const card = document.createElement('div');
    card.className = 'card';

    const title = this._config.title || '⟨ ENERGY MANAGEMENT SYSTEM ⟩';

    card.innerHTML = `
      <div class="hud-corner tl"></div>
      <div class="hud-corner tr"></div>
      <div class="hud-corner bl"></div>
      <div class="hud-corner br"></div>
      <div class="title-bar">
        <div class="status-dot"></div>
        <div class="title-text">${title}</div>
        <div class="status-dot"></div>
      </div>
      <svg class="flow-svg" id="im-svg" viewBox="0 0 560 220"
           xmlns="http://www.w3.org/2000/svg">${SVG_TEMPLATE}</svg>
      <div class="stats-bar">
        <div class="stat-item">
          <div class="stat-label">Autonomie</div>
          <div><span class="stat-value" id="stat-autonomy">--</span><span class="stat-unit"> %</span></div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Export réseau</div>
          <div><span class="stat-value" id="stat-export">--</span><span class="stat-unit"> W</span></div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Solaire utilisé</div>
          <div><span class="stat-value" id="stat-direct">--</span><span class="stat-unit"> W</span></div>
        </div>
      </div>
      <div class="timestamp" id="im-ts"></div>
    `;

    shadow.appendChild(card);

    this._initParticles();
    this._startLoop();
    this._updateTimestamp();
    this._tsInterval = setInterval(() => this._updateTimestamp(), 30000);
  }

  _initParticles() {
    const svg = this._s('im-svg');
    if (!svg) return;
    const pGroup = svg.getElementById('im-particles');
    const ns = 'http://www.w3.org/2000/svg';

    const make = (color, r) => {
      const c = document.createElementNS(ns, 'circle');
      c.setAttribute('r', r);
      c.setAttribute('fill', color);
      c.setAttribute('opacity', '0');
      // Glow via filter not added here to avoid filter IDs conflicts — use CSS filter string
      c.style.filter = `drop-shadow(0 0 4px ${color})`;
      pGroup.appendChild(c);
      return c;
    };

    this._particles.solar = Array.from({ length: 7 }, (_, i) =>
      ({ el: make('#ffaa33', 3), t: i / 7 }));
    this._particles.grid = Array.from({ length: 5 }, (_, i) =>
      ({ el: make('#ff5555', 2.5), t: i / 5 }));
    this._particles.clim = Array.from({ length: 4 }, (_, i) =>
      ({ el: make('#00aaff', 2), t: i / 4 }));
  }

  _startLoop() {
    const svg = this._s('im-svg');
    if (!svg) return;

    const pathSolar = svg.getElementById('path-solar');
    const pathGrid  = svg.getElementById('path-grid');
    const pathClim  = svg.getElementById('path-clim');
    const ringSolar = svg.getElementById('ring-solar');
    const ringHome  = svg.getElementById('ring-home');
    const ringGrid  = svg.getElementById('ring-grid');

    const lenSolar = pathSolar ? pathSolar.getTotalLength() : 0;
    const lenGrid  = pathGrid  ? pathGrid.getTotalLength()  : 0;
    const lenClim  = pathClim  ? pathClim.getTotalLength()  : 0;

    const moveParticles = (particles, path, len, speed) => {
      if (!path || len === 0) return;
      particles.forEach(p => {
        if (speed > 0) {
          p.t = (p.t + speed) % 1;
          const pos = path.getPointAtLength(p.t * len);
          p.el.setAttribute('cx', pos.x);
          p.el.setAttribute('cy', pos.y);
          p.el.setAttribute('opacity', (Math.sin(p.t * Math.PI) * 0.9).toFixed(2));
        } else {
          p.el.setAttribute('opacity', '0');
        }
      });
    };

    const loop = () => {
      const p = this._power;

      // Speed: 0.003 base + proportional to watts, max 0.010
      const ss = p.solar      > 50 ? 0.003 + Math.min(p.solar      / 6000, 0.008) : 0;
      const gs = p.gridImport > 50 ? 0.003 + Math.min(p.gridImport / 6000, 0.008) : 0;
      const cs = p.climOn ? 0.006 : 0;

      moveParticles(this._particles.solar, pathSolar, lenSolar, ss);
      moveParticles(this._particles.grid,  pathGrid,  lenGrid,  gs);
      moveParticles(this._particles.clim,  pathClim,  lenClim,  cs);

      // Rotate outer rings
      this._rotAngle = (this._rotAngle + 0.25) % 360;
      if (ringSolar) ringSolar.setAttribute('transform', `rotate(${this._rotAngle})`);
      if (ringGrid)  ringGrid.setAttribute('transform',  `rotate(${-this._rotAngle})`);
      if (ringHome)  ringHome.setAttribute('transform',  `rotate(${this._rotAngle * 0.4})`);

      this._raf = requestAnimationFrame(loop);
    };

    loop();
  }

  _updateValues() {
    if (!this._hass || !this._config) return;

    const solar      = this._stateNum(this._config.solar_entity);
    const gridImport = this._stateNum(this._config.grid_import_entity);
    const gridExport = this._config.grid_export_entity
      ? this._stateNum(this._config.grid_export_entity) : 0;
    const climOn     = this._config.clim_entity
      ? this._stateBool(this._config.clim_entity) : false;
    const consumption = solar + gridImport;

    this._power = { solar, gridImport, gridExport, climOn, consumption };

    const fmt = v => v >= 1000 ? `${(v / 1000).toFixed(2)} kW` : `${Math.round(v)} W`;

    const sv = this._s('val-solar');  if (sv)  sv.textContent  = fmt(solar);
    const hv = this._s('val-home');   if (hv)  hv.textContent  = fmt(consumption);
    const gv = this._s('val-grid');   if (gv)  gv.textContent  = fmt(gridImport);

    // Autonomy
    const autonomy = consumption > 0 ? Math.min(100, Math.round(solar / consumption * 100)) : 0;
    const aEl = this._s('stat-autonomy');
    if (aEl) {
      aEl.textContent = autonomy;
      aEl.className = 'stat-value ' + (autonomy >= 75 ? 'good' : autonomy >= 35 ? 'mid' : 'bad');
    }

    const exEl = this._s('stat-export');
    if (exEl) exEl.textContent = Math.round(gridExport);

    // Direct solar use (solar - export)
    const directEl = this._s('stat-direct');
    if (directEl) directEl.textContent = Math.round(Math.max(0, solar - gridExport));

    // Clim node
    const svg = this._s('im-svg');
    if (svg) {
      const climColor  = climOn ? '#00aaff' : '#334466';
      const climColor2 = climOn ? '#00ccff' : '#334466';
      const rectClim   = svg.getElementById('rect-clim');
      const iconClim   = svg.getElementById('icon-clim');
      const labelClim  = svg.getElementById('label-clim');
      const statusClim = svg.getElementById('status-clim');
      if (rectClim)   rectClim.setAttribute('stroke', climColor);
      if (iconClim)   iconClim.setAttribute('fill', climColor);
      if (iconClim)   [...iconClim.querySelectorAll('line,circle')]
        .forEach(el => el.setAttribute('stroke', climColor));
      if (labelClim)  labelClim.setAttribute('fill', climColor);
      if (statusClim) {
        statusClim.textContent = climOn ? 'ON' : 'OFF';
        statusClim.setAttribute('fill', climColor2);
      }

      // Grid path hidden if no import
      const pGrid = svg.getElementById('path-grid');
      if (pGrid) pGrid.setAttribute('opacity', gridImport > 50 ? '1' : '0.15');
      const pSolar = svg.getElementById('path-solar');
      if (pSolar) pSolar.setAttribute('opacity', solar > 50 ? '1' : '0.15');
    }
  }

  _updateTimestamp() {
    const el = this._s('im-ts');
    if (!el) return;
    const now = new Date();
    el.textContent = `LAST UPDATE — ${now.toLocaleTimeString('fr-FR')}`;
  }

  disconnectedCallback() {
    if (this._raf) cancelAnimationFrame(this._raf);
    if (this._tsInterval) clearInterval(this._tsInterval);
  }

  getCardSize() { return 6; }
}

customElements.define('ironman-energy-card', IronmanEnergyCard);

window.customCards = window.customCards || [];
window.customCards.push({
  type: 'ironman-energy-card',
  name: 'Iron Man Energy Card',
  description: 'JARVIS HUD-style animated energy flow card',
  preview: true,
  documentationURL: 'https://github.com/jallard-fr/xtend_tuya',
});

console.info(
  `%c IRONMAN-ENERGY-CARD %c v${CARD_VERSION} `,
  'background:#00d4ff;color:#000;font-weight:700;padding:2px 4px;border-radius:3px 0 0 3px',
  'background:#040810;color:#00d4ff;padding:2px 4px;border-radius:0 3px 3px 0'
);
