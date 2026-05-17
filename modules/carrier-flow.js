import { setupCanvas, COLORS, mapRange, ParticlePool, createResizeObserver } from './utils.js';

let ctx, width, height, animId, observer;
let driftParticles, diffusionParticles;
let time = 0;
let fieldStrength = 0.5;
let concGradient = 0.5;

export function init(canvas, state, subscribe) {
    ({ ctx, width, height } = setupCanvas(canvas));
    driftParticles = new ParticlePool(80);
    diffusionParticles = new ParticlePool(80);

    const fieldSlider = document.getElementById('drift-field-slider');
    const concSlider = document.getElementById('diffusion-conc-slider');
    const fieldValue = document.getElementById('drift-field-value');
    const concValue = document.getElementById('diffusion-conc-value');

    if (fieldSlider) {
        fieldSlider.addEventListener('input', () => {
            fieldStrength = parseFloat(fieldSlider.value);
            if (fieldValue) fieldValue.textContent = fieldStrength.toFixed(1);
        });
    }

    if (concSlider) {
        concSlider.addEventListener('input', () => {
            concGradient = parseFloat(concSlider.value);
            if (concValue) concValue.textContent = concGradient.toFixed(1);
        });
    }

    observer = createResizeObserver(canvas, (dims) => {
        ({ ctx, width, height } = dims);
    });

    animate();
}

function draw() {
    ctx.fillStyle = COLORS.canvasBg;
    ctx.fillRect(0, 0, width, height);

    const midY = height / 2;
    const regionHeight = height * 0.35;
    const padding = 30;

    // Divider
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(padding, midY);
    ctx.lineTo(width - padding, midY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Labels
    ctx.font = '13px system-ui';
    ctx.fillStyle = COLORS.primary;
    ctx.textAlign = 'left';
    ctx.fillText('Drift Current (J = qnμE)', padding, 24);

    ctx.fillStyle = COLORS.secondary;
    ctx.fillText('Diffusion Current (J = qD∇n)', padding, midY + 24);

    // Drift region - field arrow
    const driftCenterY = midY * 0.5;
    ctx.strokeStyle = `rgba(255, 213, 79, ${fieldStrength * 0.5 + 0.2})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padding + 20, driftCenterY - regionHeight * 0.35);
    ctx.lineTo(padding + 20, driftCenterY + regionHeight * 0.35);
    ctx.stroke();

    // E-field label
    ctx.font = '10px monospace';
    ctx.fillStyle = COLORS.secondary;
    ctx.textAlign = 'left';
    ctx.fillText('E →', padding + 30, driftCenterY - regionHeight * 0.35);

    // Drift particles
    const driftSpeed = fieldStrength * 2.5;
    if (Math.random() < fieldStrength * 0.4) {
        const startX = padding + 50;
        const y = driftCenterY + (Math.random() - 0.5) * regionHeight * 0.5;
        driftParticles.spawn(startX, y, driftSpeed, (Math.random() - 0.5) * 0.3, 100);
    }

    driftParticles.update();
    driftParticles.forEach((p) => {
        if (p.x > width - padding) { p.life = 0; return; }
        const alpha = Math.min(1, p.life / 20) * 0.8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(79, 195, 247, ${alpha})`;
        ctx.fill();
    });

    // Drift equation display
    ctx.font = '11px monospace';
    ctx.fillStyle = COLORS.textDim;
    ctx.textAlign = 'right';
    const jDrift = (fieldStrength * 1.6).toFixed(2);
    ctx.fillText(`J_drift = ${jDrift} A/cm²`, width - padding, driftCenterY + regionHeight * 0.4);

    // Diffusion region - concentration gradient
    const diffCenterY = midY + midY * 0.5;
    const gradientWidth = width - padding * 2 - 40;

    // Concentration background gradient
    const grad = ctx.createLinearGradient(padding + 40, 0, width - padding, 0);
    grad.addColorStop(0, `rgba(105, 240, 174, ${concGradient * 0.15})`);
    grad.addColorStop(1, `rgba(105, 240, 174, 0.01)`);
    ctx.fillStyle = grad;
    ctx.fillRect(padding + 40, diffCenterY - regionHeight * 0.3, gradientWidth, regionHeight * 0.6);

    // Concentration label
    ctx.font = '10px monospace';
    ctx.fillStyle = COLORS.tertiary;
    ctx.textAlign = 'left';
    ctx.fillText('high n', padding + 45, diffCenterY - regionHeight * 0.3 - 5);
    ctx.textAlign = 'right';
    ctx.fillText('low n', width - padding - 5, diffCenterY - regionHeight * 0.3 - 5);

    // Diffusion particles (move from high to low concentration)
    if (Math.random() < concGradient * 0.35) {
        const startX = padding + 50 + Math.random() * 30;
        const y = diffCenterY + (Math.random() - 0.5) * regionHeight * 0.4;
        const speed = concGradient * 1.5 + Math.random() * 0.5;
        diffusionParticles.spawn(startX, y, speed, (Math.random() - 0.5) * 0.8, 90);
    }

    diffusionParticles.update();
    diffusionParticles.forEach((p) => {
        if (p.x > width - padding) { p.life = 0; return; }
        const alpha = Math.min(1, p.life / 20) * 0.7;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(105, 240, 174, ${alpha})`;
        ctx.fill();
    });

    // Diffusion equation
    ctx.font = '11px monospace';
    ctx.fillStyle = COLORS.textDim;
    ctx.textAlign = 'right';
    const jDiff = (concGradient * 1.2).toFixed(2);
    ctx.fillText(`J_diff = ${jDiff} A/cm²`, width - padding, diffCenterY + regionHeight * 0.4);

    time++;
}

function animate() {
    draw();
    animId = requestAnimationFrame(animate);
}

export function destroy() {
    cancelAnimationFrame(animId);
    if (observer) observer.disconnect();
    if (driftParticles) driftParticles.clear();
    if (diffusionParticles) diffusionParticles.clear();
}
