/* ============================================================
   F.I.G. WORLD — script.js
   ============================================================ */


/* ----------------------------------------------------------
   helpers
   ---------------------------------------------------------- */
const Store = {
    set: (key, val) => sessionStorage.setItem('fig_' + key, JSON.stringify(val)),
    get: (key)      => { try { return JSON.parse(sessionStorage.getItem('fig_' + key)); } catch { return null; } }
};

/** Generate a random 6-digit ticket number and persist it so it
 *  stays the same for the whole session. */
function getTicketNumber() {
    let n = Store.get('ticketNumber');
    if (!n) {
        n = String(Math.floor(100000 + Math.random() * 900000));
        Store.set('ticketNumber', n);
    }
    return n;
}

/**
 * Draw the concert sign onto a canvas and trigger a PNG download.
 * We draw everything manually so we are never dependent on
 * html2canvas capturing a web font — Press Start 2P is loaded
 * via FontFace API first to guarantee it is available.
 */
async function downloadSignAsCanvas(text, bgColor, borderColor) {
    // --- ensure the font is loaded before we draw ---
    try {
        await document.fonts.load('bold 28px "Press Start 2P"');
    } catch (e) { /* fallback to monospace if it fails */ }

    const PADDING   = 40;
    const WIDTH     = 900;
    const FONT_SIZE = 28;
    const LINE_H    = FONT_SIZE * 1.8;
    const BORDER    = 8;

    // Measure and word-wrap the text
    const offscreen = document.createElement('canvas');
    offscreen.width  = WIDTH;
    offscreen.height = 10;
    const octx = offscreen.getContext('2d');
    octx.font = `bold ${FONT_SIZE}px "Press Start 2P", monospace`;

    const words   = (text || 'YOUR MESSAGE').toUpperCase().split(' ');
    const maxW    = WIDTH - PADDING * 2 - BORDER * 2;
    const lines   = [];
    let   current = '';

    words.forEach(word => {
        const test = current ? current + ' ' + word : word;
        if (octx.measureText(test).width > maxW && current) {
            lines.push(current);
            current = word;
        } else {
            current = test;
        }
    });
    if (current) lines.push(current);

    const HEIGHT = Math.max(180, lines.length * LINE_H + PADDING * 2 + BORDER * 2);

    // --- draw onto the real canvas ---
    const canvas = document.createElement('canvas');
    canvas.width  = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext('2d');

    // background fill
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // pixel-style outer border (solid rectangle frame)
    ctx.strokeStyle = borderColor;
    ctx.lineWidth   = BORDER;
    ctx.strokeRect(BORDER / 2, BORDER / 2, WIDTH - BORDER, HEIGHT - BORDER);

    // dark bevel (bottom-right inner shadow)
    ctx.strokeStyle = shadeColor(borderColor, -30);
    ctx.lineWidth   = 4;
    ctx.beginPath();
    ctx.moveTo(BORDER + 4, HEIGHT - BORDER - 4);
    ctx.lineTo(WIDTH - BORDER - 4, HEIGHT - BORDER - 4);
    ctx.lineTo(WIDTH - BORDER - 4, BORDER + 4);
    ctx.stroke();

    // light bevel (top-left inner highlight)
    ctx.strokeStyle = lightenColor(bgColor, 40);
    ctx.lineWidth   = 4;
    ctx.beginPath();
    ctx.moveTo(BORDER + 4, HEIGHT - BORDER - 4);
    ctx.lineTo(BORDER + 4, BORDER + 4);
    ctx.lineTo(WIDTH - BORDER - 4, BORDER + 4);
    ctx.stroke();

    // text
    ctx.font      = `bold ${FONT_SIZE}px "Press Start 2P", monospace`;
    ctx.fillStyle = borderColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const totalTextH = lines.length * LINE_H;
    const startY     = (HEIGHT - totalTextH) / 2 + LINE_H / 2;

    lines.forEach((line, i) => {
        // subtle drop shadow
        ctx.fillStyle = shadeColor(borderColor, -40);
        ctx.fillText(line, WIDTH / 2 + 3, startY + i * LINE_H + 3);
        // main text
        ctx.fillStyle = borderColor;
        ctx.fillText(line, WIDTH / 2, startY + i * LINE_H);
    });

    // trigger download
    const link = document.createElement('a');
    link.download = 'fig-world-sign.png';
    link.href     = canvas.toDataURL('image/png');
    link.click();
}

/**
 * Draw the ticket card onto a canvas and trigger a PNG download.
 * Same approach — manual canvas drawing, no html2canvas dependency.
 */
async function downloadTicketAsCanvas(concert, ticketNum) {
    try {
        await document.fonts.load('bold 16px "Press Start 2P"');
    } catch (e) { /* fallback */ }

    const W = 700, H = 900;
    const canvas  = document.createElement('canvas');
    canvas.width  = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // --- card background ---
    ctx.fillStyle = '#fce8ee';
    ctx.fillRect(0, 0, W, H);

    // outer border
    ctx.strokeStyle = '#7a2340';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, W - 6, H - 6);

    // inset highlight (top-left bevel)
    ctx.strokeStyle = '#fff5f8';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(9, H - 9); ctx.lineTo(9, 9); ctx.lineTo(W - 9, 9); ctx.stroke();

    // inset shadow (bottom-right bevel)
    ctx.strokeStyle = '#d96080';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(9, H - 9); ctx.lineTo(W - 9, H - 9); ctx.lineTo(W - 9, 9); ctx.stroke();

    // drop shadow (drawn as filled rect underneath — fake it with offset fill)
    // (not possible after-the-fact; handled by outer glow on screen only)

    // --- star row ---
    ctx.fillStyle = '#c24a6a';
    ctx.fillRect(6, 6, W - 12, 36);
    ctx.font      = 'bold 12px "Press Start 2P", monospace';
    ctx.fillStyle = '#ffc5d8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const stars = ['✦','✧','✦','✧','✦','✧','✦'];
    stars.forEach((s, i) => {
        ctx.fillText(s, 50 + i * ((W - 100) / (stars.length - 1)), 24);
    });

    // --- header block ---
    const headerH = 190;
    ctx.fillStyle = '#d95f7e';
    ctx.fillRect(6, 42, W - 12, headerH);
    ctx.strokeStyle = '#7a2340';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(6, 42 + headerH); ctx.lineTo(W - 6, 42 + headerH); ctx.stroke();

    // artist name
    ctx.font      = 'bold 26px "Press Start 2P", monospace';
    ctx.fillStyle = '#fff0f5';
    ctx.textAlign = 'center';
    ctx.shadowColor   = '#7a2340';
    ctx.shadowOffsetX = 3; ctx.shadowOffsetY = 3; ctx.shadowBlur = 0;
    ctx.fillText('Naomi Scott', W / 2, 110);
    ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;

    // tour name
    ctx.font      = 'bold 11px "Press Start 2P", monospace';
    ctx.fillStyle = '#ffd6e8';
    ctx.fillText('\u2726 F.I.G. World Tour \u2726', W / 2, 152);

    // subtitle
    ctx.font      = 'bold 9px "Press Start 2P", monospace';
    ctx.fillStyle = 'rgba(255,240,245,0.65)';
    ctx.fillText('fall into grace', W / 2, 178);

    // --- tear-off divider 1 ---
    const div1Y = 42 + headerH + 10;
    drawDivider(ctx, W, div1Y);

    // --- info body ---
    const bodyY  = div1Y + 22;
    const fields = [
        ['date',   concert.date  || '—'],
        ['time',   concert.time  || '—'],
        ['venue',  concert.venue || '—'],
        ['city',   concert.city  || '—'],
        ['admit',  'one (1) fan \u2661'],
        ['section','\u2661 F.I.G. \u2661'],
    ];

    ctx.textAlign = 'left';
    fields.forEach(([label, value], i) => {
        const y = bodyY + i * 52 + 30;

        ctx.font      = 'bold 9px "Press Start 2P", monospace';
        ctx.fillStyle = '#b94f6e';
        ctx.fillText(label.toUpperCase(), 50, y);

        ctx.font      = 'bold 11px "Press Start 2P", monospace';
        ctx.fillStyle = '#7a2340';
        ctx.fillText(value, 200, y);
    });

    // --- tear-off divider 2 ---
    const div2Y = bodyY + fields.length * 52 + 10;
    drawDivider(ctx, W, div2Y);

    // --- stub ---
    const stubY = div2Y + 20;
    ctx.fillStyle = '#c24a6a';
    ctx.fillRect(6, stubY, W - 12, H - stubY - 6);

    // stub label
    ctx.font      = 'bold 9px "Press Start 2P", monospace';
    ctx.fillStyle = '#ffc5d8';
    ctx.textAlign = 'left';
    ctx.shadowColor = '#7a2340'; ctx.shadowOffsetX = 1; ctx.shadowOffsetY = 1;
    ctx.fillText('F.I.G. WORLD', 50, stubY + 28);
    ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;

    // ticket number
    ctx.font      = 'bold 8px "Press Start 2P", monospace';
    ctx.fillStyle = 'rgba(255,197,216,0.7)';
    ctx.fillText('#' + ticketNum, 50, stubY + 48);

    // pixel barcode
    const barHeights = [24, 14, 20, 11, 24, 17, 13, 22, 10, 18, 24, 14];
    const barX0 = 50, barY0 = stubY + 62, barW = 5, barGap = 3;
    ctx.fillStyle = '#ffc5d8';
    barHeights.forEach((bh, i) => {
        ctx.fillRect(barX0 + i * (barW + barGap), barY0 + (24 - bh), barW, bh);
    });

    // stamp circle
    const stampCX = W - 80, stampCY = stubY + (H - stubY - 6) / 2;
    ctx.strokeStyle = '#ffc5d8';
    ctx.lineWidth   = 3;
    ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.arc(stampCX, stampCY, 38, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.font      = 'bold 7px "Press Start 2P", monospace';
    ctx.fillStyle = '#ffc5d8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ['\u2726', 'admit', 'one', '\u2726'].forEach((word, i) => {
        ctx.fillText(word, stampCX, stampCY - 14 + i * 10);
    });

    // trigger download
    const link = document.createElement('a');
    link.download = 'fig-world-ticket.png';
    link.href     = canvas.toDataURL('image/png');
    link.click();
}

/** Helper — draw a dashed tear-off divider line with two circle holes */
function drawDivider(ctx, W, y) {
    ctx.strokeStyle = '#e07090';
    ctx.lineWidth   = 3;
    ctx.setLineDash([10, 6]);
    ctx.beginPath(); ctx.moveTo(30, y); ctx.lineTo(W - 30, y); ctx.stroke();
    ctx.setLineDash([]);

    [12, W - 12].forEach(cx => {
        ctx.beginPath();
        ctx.arc(cx, y, 11, 0, Math.PI * 2);
        ctx.fillStyle   = '#e8759a';
        ctx.fill();
        ctx.strokeStyle = '#7a2340';
        ctx.lineWidth   = 3;
        ctx.stroke();
    });
}

/** Darken a hex colour by `amount` (0-255). */
function shadeColor(hex, amount) {
    const n = parseInt(hex.replace('#',''), 16);
    const r = Math.max(0, Math.min(255, (n >> 16) + amount));
    const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amount));
    const b = Math.max(0, Math.min(255, (n & 0xff) + amount));
    return '#' + [r,g,b].map(v => v.toString(16).padStart(2,'0')).join('');
}

/** Lighten a hex colour by `amount` (0-255). */
function lightenColor(hex, amount) { return shadeColor(hex, amount); }


/* ----------------------------------------------------------
   shared nav bar
   ---------------------------------------------------------- */
(function initNavBar() {
    const backBtn = document.getElementById('navBack');
    const homeBtn = document.getElementById('navHome');
    if (backBtn) backBtn.addEventListener('click', () => { history.back(); });
    if (homeBtn) homeBtn.addEventListener('click', () => { window.location.href = 'index.html'; });
})();


/* ==========================================================
   welcome screen  (index.html)
   ========================================================== */
(function initWelcome() {
    const btn = document.getElementById('enterBtn');
    if (!btn) return;

    btn.addEventListener('click', () => { window.location.href = 'concert-select.html'; });
    btn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); btn.click(); }
    });
})();


/* ==========================================================
   concert select  (concert-select.html)
   ========================================================== */
(function initConcertSelect() {
    const btns = document.querySelectorAll('.concert-btn');
    if (!btns.length) return;

    btns.forEach(btn => {
        btn.addEventListener('click', () => {
            Store.set('concert', {
                date:  btn.dataset.date,
                time:  btn.dataset.time,
                venue: btn.dataset.venue,
                city:  btn.dataset.city,
            });
            window.location.href = 'main-menu.html';
        });
    });
})();


/* ==========================================================
   main menu  (main-menu.html)
   ========================================================== */
(function initMainMenu() {
    const timerEl = document.getElementById('countdownTimer');
    if (!timerEl) return;

    const concert        = Store.get('concert');
    const concertDateStr = concert ? concert.date : null;

    function updateCountdown() {
        const daysEl = document.getElementById('countDays');
        const hrsEl  = document.getElementById('countHours');
        const minsEl = document.getElementById('countMins');
        const secsEl = document.getElementById('countSecs');
        if (!daysEl || !concertDateStr) return;

        const diff = new Date(concertDateStr).getTime() - Date.now();
        if (diff <= 0) {
            [daysEl, hrsEl, minsEl, secsEl].forEach(el => { el.textContent = '00'; });
            return;
        }

        daysEl.textContent = String(Math.floor(diff / 86400000)).padStart(2, '0');
        hrsEl.textContent  = String(Math.floor((diff % 86400000) / 3600000)).padStart(2, '0');
        minsEl.textContent = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
        secsEl.textContent = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
    }

    updateCountdown();
    setInterval(updateCountdown, 1000);

    const toChecklist = document.getElementById('toChecklist');
    const toSignMaker = document.getElementById('toSignMaker');
    const toTicket    = document.getElementById('toTicket');

    if (toChecklist) toChecklist.addEventListener('click', () => { window.location.href = 'checklist.html'; });
    if (toSignMaker) toSignMaker.addEventListener('click', () => { window.location.href = 'sign-maker.html'; });
    if (toTicket)    toTicket.addEventListener('click',    () => { window.location.href = 'ticket.html'; });
})();


/* ==========================================================
   checklist  (checklist.html)
   ========================================================== */
(function initChecklist() {
    const listEl = document.getElementById('checklistItems');
    if (!listEl) return;

    const DEFAULT_ITEMS = [
        'Buy / print your ticket',
        'Plan your outfit',
        'Make or buy a concert sign',
        'Download the setlist (no spoilers!)',
        'Charge your phone & portable charger',
        'Pack light snacks & water',
        'Arrange transport to the venue',
        'Screenshot your e-ticket',
        'Bring cash (merch!)',
        'Arrive early for good spots',
        'Protect your ears (earplugs!)',
        'Tell a friend your plans',
    ];

    let items = Store.get('checklist');
    if (!items || items.length !== DEFAULT_ITEMS.length) {
        items = DEFAULT_ITEMS.map(text => ({ text, done: false }));
        Store.set('checklist', items);
    }

    function renderList() {
        listEl.innerHTML = '';
        items.forEach((item, i) => {
            const li = document.createElement('li');
            li.className = 'checklist-item' + (item.done ? ' done' : '');
            li.innerHTML = `
                <span class="checklist-checkbox">${item.done ? '✓' : ''}</span>
                <span class="checklist-text">${item.text}</span>
            `;
            li.addEventListener('click', () => {
                items[i].done = !items[i].done;
                Store.set('checklist', items);
                renderList();
            });
            listEl.appendChild(li);
        });

        const done   = items.filter(it => it.done).length;
        const progEl = document.getElementById('checklistProgress');
        if (progEl) progEl.textContent = `${done} / ${items.length} done`;
    }

    renderList();

    const resetBtn = document.getElementById('resetChecklist');
    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            items.forEach(it => { it.done = false; });
            Store.set('checklist', items);
            renderList();
        });
    }
})();


/* ==========================================================
   sign maker  (sign-maker.html)
   ========================================================== */
(function initSignMaker() {
    const preview = document.getElementById('signPreview');
    if (!preview) return;

    const signTextEl     = document.getElementById('signText');
    const signInput      = document.getElementById('signInput');
    const colorSwatches  = document.getElementById('colorSwatches');
    const borderSwatches = document.getElementById('borderSwatches');
    const downloadBtn    = document.getElementById('downloadSign');

    const BG_COLORS = [
        { label: 'blush',    hex: '#f7c5d5' },
        { label: 'rose',     hex: '#d95f7e' },
        { label: 'cream',    hex: '#fff5e6' },
        { label: 'lavender', hex: '#ddc8f0' },
        { label: 'mint',     hex: '#c8f0e0' },
        { label: 'sky',      hex: '#c8e4f0' },
        { label: 'butter',   hex: '#f5f0c0' },
    ];

    const BORDER_COLORS = [
        { label: 'dark rose', hex: '#7a2340' },
        { label: 'crimson',   hex: '#b20020' },
        { label: 'plum',      hex: '#6b2280' },
        { label: 'navy',      hex: '#1a2880' },
        { label: 'forest',    hex: '#1a6020' },
        { label: 'charcoal',  hex: '#333333' },
    ];

    let currentBg     = BG_COLORS[0].hex;
    let currentBorder = BORDER_COLORS[0].hex;

    function renderSwatches(container, palette, onSelect, getActive) {
        container.innerHTML = '';
        palette.forEach(({ label, hex }) => {
            const sw = document.createElement('button');
            sw.className        = 'swatch' + (getActive() === hex ? ' active' : '');
            sw.style.background = hex;
            sw.title            = label;
            sw.setAttribute('aria-label', label);
            sw.addEventListener('click', () => { onSelect(hex); renderAll(); });
            container.appendChild(sw);
        });
    }

    function renderAll() {
        preview.style.background  = currentBg;
        preview.style.borderColor = currentBorder;
        preview.style.boxShadow   = `inset -4px -4px 0 ${currentBorder}, inset 4px 4px 0 rgba(255,255,255,0.5), 6px 6px 0 rgba(0,0,0,0.2)`;
        if (signTextEl) signTextEl.style.color = currentBorder;

        renderSwatches(colorSwatches,  BG_COLORS,     (hex) => { currentBg     = hex; }, () => currentBg);
        renderSwatches(borderSwatches, BORDER_COLORS, (hex) => { currentBorder = hex; }, () => currentBorder);
    }

    renderAll();

    if (signInput) {
        signInput.addEventListener('input', () => {
            if (signTextEl) signTextEl.textContent = signInput.value.toUpperCase() || 'YOUR MESSAGE';
        });
    }

    if (downloadBtn) {
        downloadBtn.addEventListener('click', () => {
            const text = signInput ? signInput.value.trim() : '';
            downloadSignAsCanvas(text || 'YOUR MESSAGE', currentBg, currentBorder);
        });
    }
})();


/* ==========================================================
   ticket  (ticket.html)
   ========================================================== */
(function initTicket() {
    const ticketCard = document.getElementById('ticketCard');
    if (!ticketCard) return;

    const concert   = Store.get('concert');
    const ticketNum = getTicketNumber();

    // populate on-screen fields
    if (concert) {
        const dateEl  = document.getElementById('ticketDate');
        const timeEl  = document.getElementById('ticketTime');
        const venueEl = document.getElementById('ticketVenue');
        const cityEl  = document.getElementById('ticketCity');
        if (dateEl)  dateEl.textContent  = concert.date  || '—';
        if (timeEl)  timeEl.textContent  = concert.time  || '—';
        if (venueEl) venueEl.textContent = concert.venue || '—';
        if (cityEl)  cityEl.textContent  = concert.city  || '—';
    }

    // show ticket number in stub
    const numEl = document.getElementById('ticketNumber');
    if (numEl) numEl.textContent = '#' + ticketNum;

    // download button
    const downloadBtn = document.getElementById('downloadTicket');
    if (downloadBtn) {
        downloadBtn.addEventListener('click', () => {
            downloadTicketAsCanvas(concert || {}, ticketNum);
        });
    }
})();