import { setupCanvas, COLORS, lerp, mapRange, drawArrow, createResizeObserver } from './utils.js';

let ctx, width, height, animId, observer;
let chargeSlider, chargeValue;
let time = 0;

export function init(canvas, state, subscribe) {
    ({ ctx, width, height } = setupCanvas(canvas));
    chargeSlider = document.getElementById('charge-density-slider');
    chargeValue = document.getElementById('charge-density-value');

    if (chargeSlider) {
        chargeSlider.addEventListener('input', () => {
            const val = parseFloat(chargeSlider.value);
            if (chargeValue) chargeValue.textContent = val.toFixed(1);
            draw(val);
        });
    }

    observer = createResizeObserver(canvas, (dims) => {
        ({ ctx, width, height } = dims);
        draw(chargeSlider ? parseFloat(chargeSlider.value) : 1.0);
    });

    draw(chargeSlider ? parseFloat(chargeSlider.value) : 1.0);
    animate();
}

function draw(chargeDensity) {
    ctx.fillStyle = COLORS.canvasBg;
    ctx.fillRect(0, 0, width, height);

    const cx = width / 2;
    const cy = height / 2;
    const plateWidth = width * 0.6;
    const plateHeight = 6;
    const separation = height * 0.5;

    // Draw plates
    ctx.fillStyle = COLORS.gate;
    ctx.fillRect(cx - plateWidth / 2, cy - separation / 2 - plateHeight, plateWidth, plateHeight);
    ctx.fillRect(cx - plateWidth / 2, cy + separation / 2, plateWidth, plateHeight);

    // Labels
    ctx.font = '12px system-ui';
    ctx.fillStyle = COLORS.text;
    ctx.textAlign = 'center';
    ctx.fillText('+', cx - plateWidth / 2 - 15, cy - separation / 2 - plateHeight / 2 + 4);
    ctx.fillText('−', cx - plateWidth / 2 - 15, cy + separation / 2 + plateHeight / 2 + 4);

    // Charge indicators on plates
    const numCharges = Math.floor(mapRange(Math.abs(chargeDensity), 0, 3, 2, 12));
    const spacing = plateWidth / (numCharges + 1);

    ctx.font = 'bold 14px system-ui';
    for (let i = 1; i <= numCharges; i++) {
        const x = cx - plateWidth / 2 + spacing * i;
        ctx.fillStyle = chargeDensity > 0 ? COLORS.red : COLORS.primary;
        ctx.fillText(chargeDensity > 0 ? '+' : '−', x, cy - separation / 2 - plateHeight - 8);
        ctx.fillStyle = chargeDensity > 0 ? COLORS.primary : COLORS.red;
        ctx.fillText(chargeDensity > 0 ? '−' : '+', x, cy + separation / 2 + plateHeight + 16);
    }

    // Electric field lines
    const numLines = Math.floor(mapRange(Math.abs(chargeDensity), 0, 3, 3, 10));
    const lineSpacing = plateWidth / (numLines + 1);
    const fieldStrength = Math.abs(chargeDensity) / 3;

    for (let i = 1; i <= numLines; i++) {
        const x = cx - plateWidth / 2 + lineSpacing * i;
        const wobble = Math.sin(time * 0.02 + i * 0.5) * 2 * fieldStrength;
        const startY = cy - separation / 2 + 4;
        const endY = cy + separation / 2 - 4;

        const alpha = mapRange(fieldStrength, 0, 1, 0.2, 0.9);
        const color = `rgba(255, 213, 79, ${alpha})`;

        if (chargeDensity > 0) {
            drawArrow(ctx, x + wobble, startY, x + wobble, endY, color, 1.5);
        } else if (chargeDensity < 0) {
            drawArrow(ctx, x + wobble, endY, x + wobble, startY, color, 1.5);
        }
    }

    // Equipotential lines (dashed, horizontal)
    if (Math.abs(chargeDensity) > 0.1) {
        const numEqui = 4;
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = `rgba(79, 195, 247, ${fieldStrength * 0.4})`;
        ctx.lineWidth = 1;
        for (let i = 1; i <= numEqui; i++) {
            const y = cy - separation / 2 + (separation / (numEqui + 1)) * i;
            ctx.beginPath();
            ctx.moveTo(cx - plateWidth / 2, y);
            ctx.lineTo(cx + plateWidth / 2, y);
            ctx.stroke();
        }
        ctx.setLineDash([]);
    }

    // Poisson equation display
    ctx.font = '11px monospace';
    ctx.fillStyle = COLORS.textDim;
    ctx.textAlign = 'left';
    ctx.fillText(`ρ/ε = ${chargeDensity.toFixed(1)}`, 12, height - 12);
    ctx.fillText(`E ∝ ${(chargeDensity * 1e5).toFixed(0)} V/m`, 12, height - 28);
}

function animate() {
    time++;
    if (chargeSlider) {
        draw(parseFloat(chargeSlider.value));
    }
    animId = requestAnimationFrame(animate);
}

export function destroy() {
    cancelAnimationFrame(animId);
    if (observer) observer.disconnect();
}
