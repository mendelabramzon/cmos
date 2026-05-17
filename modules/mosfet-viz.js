import { setupCanvas, COLORS, lerp, mapRange, clamp, ParticlePool, createResizeObserver } from './utils.js';

let ctx, width, height, animId, observer;
let particles;
let time = 0;
let currentVgs = 0, currentVds = 0;
let setState;

export function init(canvas, state, subscribe, setStateFn) {
    ({ ctx, width, height } = setupCanvas(canvas));
    particles = new ParticlePool(150);
    setState = setStateFn;

    const vgsSlider = document.getElementById('vgs-slider');
    const vdsSlider = document.getElementById('vds-slider');
    const vgsValue = document.getElementById('vgs-value');
    const vdsValue = document.getElementById('vds-value');

    if (vgsSlider) {
        vgsSlider.addEventListener('input', () => {
            const val = parseFloat(vgsSlider.value);
            if (vgsValue) vgsValue.textContent = val.toFixed(2);
            if (setState) setState({ vgs: val });
        });
    }

    if (vdsSlider) {
        vdsSlider.addEventListener('input', () => {
            const val = parseFloat(vdsSlider.value);
            if (vdsValue) vdsValue.textContent = val.toFixed(2);
            if (setState) setState({ vds: val });
        });
    }

    observer = createResizeObserver(canvas, (dims) => {
        ({ ctx, width, height } = dims);
    });

    subscribe((s) => {
        currentVgs = s.vgs;
        currentVds = s.vds;
    });

    animate();
}

function getDeviceRegions() {
    const m = 0.08;
    return {
        bodyTop: height * 0.45,
        bodyBottom: height * 0.88,
        gateTop: height * 0.18,
        gateBottom: height * 0.30,
        oxideTop: height * 0.30,
        oxideBottom: height * 0.45,
        sourceLeft: width * m,
        sourceRight: width * (m + 0.2),
        drainLeft: width * (1 - m - 0.2),
        drainRight: width * (1 - m),
        channelLeft: width * (m + 0.2),
        channelRight: width * (1 - m - 0.2),
        gateLeft: width * (m + 0.15),
        gateRight: width * (1 - m - 0.15),
    };
}

function draw() {
    ctx.fillStyle = COLORS.canvasBg;
    ctx.fillRect(0, 0, width, height);

    const r = getDeviceRegions();
    const vth = 0.7;
    const channelStrength = clamp(mapRange(currentVgs, vth * 0.5, 2, 0, 1), 0, 1);
    const isOn = currentVgs > vth;
    const isSaturated = isOn && currentVds > (currentVgs - vth);

    // P-type body
    ctx.fillStyle = COLORS.pType;
    ctx.globalAlpha = 0.3;
    ctx.fillRect(r.sourceLeft, r.bodyTop, r.drainRight - r.sourceLeft, r.bodyBottom - r.bodyTop);
    ctx.globalAlpha = 1;

    // Body label
    ctx.font = '11px monospace';
    ctx.fillStyle = COLORS.pType;
    ctx.textAlign = 'center';
    ctx.fillText('p-type body', width / 2, r.bodyBottom - 8);

    // Source n+ region
    ctx.fillStyle = COLORS.nType;
    ctx.globalAlpha = 0.5;
    ctx.fillRect(r.sourceLeft, r.bodyTop, r.sourceRight - r.sourceLeft, (r.bodyBottom - r.bodyTop) * 0.5);
    ctx.globalAlpha = 1;
    ctx.font = '11px monospace';
    ctx.fillStyle = COLORS.nType;
    ctx.textAlign = 'center';
    ctx.fillText('n+ source', (r.sourceLeft + r.sourceRight) / 2, r.bodyTop + 30);

    // Drain n+ region
    ctx.fillStyle = COLORS.nType;
    ctx.globalAlpha = 0.5;
    ctx.fillRect(r.drainLeft, r.bodyTop, r.drainRight - r.drainLeft, (r.bodyBottom - r.bodyTop) * 0.5);
    ctx.globalAlpha = 1;
    ctx.font = '11px monospace';
    ctx.fillStyle = COLORS.nType;
    ctx.textAlign = 'center';
    ctx.fillText('n+ drain', (r.drainLeft + r.drainRight) / 2, r.bodyTop + 30);

    // Channel region (intensity based on Vgs)
    if (channelStrength > 0) {
        ctx.fillStyle = COLORS.channel;
        ctx.globalAlpha = channelStrength * 0.4;
        const channelHeight = 12 + channelStrength * 8;
        ctx.fillRect(r.channelLeft, r.bodyTop, r.channelRight - r.channelLeft, channelHeight);
        ctx.globalAlpha = 1;

        if (isOn) {
            ctx.font = '10px monospace';
            ctx.fillStyle = COLORS.channel;
            ctx.globalAlpha = channelStrength;
            ctx.textAlign = 'center';
            ctx.fillText('n-channel', width / 2, r.bodyTop + 10 + channelHeight);
            ctx.globalAlpha = 1;
        }
    }

    // Gate oxide
    const oxideGradient = ctx.createLinearGradient(0, r.oxideTop, 0, r.oxideBottom);
    oxideGradient.addColorStop(0, 'rgba(66, 165, 245, 0.3)');
    oxideGradient.addColorStop(1, 'rgba(66, 165, 245, 0.15)');
    ctx.fillStyle = oxideGradient;
    ctx.fillRect(r.gateLeft, r.oxideTop, r.gateRight - r.gateLeft, r.oxideBottom - r.oxideTop);

    ctx.strokeStyle = COLORS.oxide;
    ctx.lineWidth = 1;
    ctx.strokeRect(r.gateLeft, r.oxideTop, r.gateRight - r.gateLeft, r.oxideBottom - r.oxideTop);

    ctx.font = '10px monospace';
    ctx.fillStyle = COLORS.oxide;
    ctx.textAlign = 'center';
    ctx.fillText('SiO₂', width / 2, (r.oxideTop + r.oxideBottom) / 2 + 4);

    // Gate metal
    ctx.fillStyle = COLORS.gate;
    ctx.fillRect(r.gateLeft, r.gateTop, r.gateRight - r.gateLeft, r.gateBottom - r.gateTop);

    ctx.font = '12px monospace';
    ctx.fillStyle = COLORS.text;
    ctx.textAlign = 'center';
    ctx.fillText('GATE', width / 2, (r.gateTop + r.gateBottom) / 2 + 4);

    // Gate voltage indicator
    ctx.font = '10px monospace';
    ctx.fillStyle = COLORS.secondary;
    ctx.textAlign = 'center';
    ctx.fillText(`V_gs = ${currentVgs.toFixed(2)}V`, width / 2, r.gateTop - 8);

    // Electric field lines from gate through oxide
    if (currentVgs > 0.1) {
        const numFieldLines = Math.floor(mapRange(currentVgs, 0.1, 2, 2, 8));
        const fieldAlpha = mapRange(currentVgs, 0.1, 2, 0.2, 0.7);
        const fieldRegionWidth = r.gateRight - r.gateLeft;
        const fieldSpacing = fieldRegionWidth / (numFieldLines + 1);

        ctx.strokeStyle = `rgba(255, 213, 79, ${fieldAlpha})`;
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);

        for (let i = 1; i <= numFieldLines; i++) {
            const x = r.gateLeft + fieldSpacing * i;
            const wobble = Math.sin(time * 0.03 + i) * 1.5;
            ctx.beginPath();
            ctx.moveTo(x + wobble, r.gateBottom + 2);
            ctx.lineTo(x + wobble, r.bodyTop + 15);
            ctx.stroke();

            // Arrowhead
            ctx.fillStyle = `rgba(255, 213, 79, ${fieldAlpha})`;
            ctx.beginPath();
            ctx.moveTo(x + wobble, r.bodyTop + 15);
            ctx.lineTo(x + wobble - 3, r.bodyTop + 9);
            ctx.lineTo(x + wobble + 3, r.bodyTop + 9);
            ctx.closePath();
            ctx.fill();
        }
        ctx.setLineDash([]);
    }

    // Carrier particles (electrons flowing when ON)
    if (isOn && currentVds > 0.05) {
        const spawnRate = mapRange(currentVds, 0.05, 1.8, 0.3, 3);
        if (Math.random() < spawnRate) {
            const y = r.bodyTop + Math.random() * 10 + 2;
            const speed = mapRange(currentVds, 0.05, 1.8, 0.5, 3);
            particles.spawn(r.channelLeft, y, speed, (Math.random() - 0.5) * 0.3, 80);
        }
    }

    particles.update();
    particles.forEach((p) => {
        if (p.x > r.channelRight + 20) {
            p.life = 0;
            return;
        }
        const alpha = Math.min(1, p.life / 20);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(79, 195, 247, ${alpha * 0.8})`;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(79, 195, 247, ${alpha * 0.2})`;
        ctx.fill();
    });

    // Terminal contacts
    ctx.fillStyle = '#555';
    const contactH = 10;
    ctx.fillRect(r.sourceLeft + 10, r.bodyTop - contactH, 30, contactH);
    ctx.fillRect(r.drainRight - 40, r.bodyTop - contactH, 30, contactH);

    // Terminal labels
    ctx.font = '10px monospace';
    ctx.fillStyle = COLORS.textDim;
    ctx.textAlign = 'center';
    ctx.fillText('S', r.sourceLeft + 25, r.bodyTop - contactH - 5);
    ctx.fillText('D', r.drainRight - 25, r.bodyTop - contactH - 5);

    // Status badge
    let status, statusClass;
    if (!isOn && channelStrength < 0.1) {
        status = 'OFF';
        statusClass = 'off';
    } else if (!isOn) {
        status = 'FORMING';
        statusClass = 'forming';
    } else if (isSaturated) {
        status = 'SATURATED';
        statusClass = 'saturated';
    } else {
        status = 'ON';
        statusClass = 'on';
    }

    const badge = document.getElementById('mosfet-status');
    if (badge) {
        badge.textContent = status;
        badge.className = 'status-badge ' + statusClass;
    }

    // Current indicator
    if (isOn) {
        const id = computeId(currentVgs, currentVds);
        ctx.font = '11px monospace';
        ctx.fillStyle = COLORS.tertiary;
        ctx.textAlign = 'right';
        ctx.fillText(`I_d ≈ ${id.toFixed(2)} mA`, width - 12, height - 12);
    }
}

function computeId(vgs, vds) {
    const vth = 0.7;
    const k = 0.5;
    if (vgs <= vth) return 0;
    const vov = vgs - vth;
    if (vds < vov) {
        return k * (vov * vds - vds * vds / 2);
    }
    return k * vov * vov / 2;
}

function animate() {
    time++;
    draw();
    animId = requestAnimationFrame(animate);
}

export function destroy() {
    cancelAnimationFrame(animId);
    if (observer) observer.disconnect();
    if (particles) particles.clear();
}
