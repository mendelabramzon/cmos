import { setupCanvas, COLORS, lerp, mapRange, createResizeObserver } from './utils.js';

let ctx, width, height, animId, observer;
let currentVgs = 0;

export function init(canvas, state, subscribe) {
    ({ ctx, width, height } = setupCanvas(canvas));

    observer = createResizeObserver(canvas, (dims) => {
        ({ ctx, width, height } = dims);
        draw(currentVgs);
    });

    subscribe((s) => {
        currentVgs = s.vgs;
        draw(currentVgs);
    });

    draw(0);
}

function draw(vgs) {
    ctx.fillStyle = COLORS.canvasBg;
    ctx.fillRect(0, 0, width, height);

    const padding = 40;
    const drawWidth = width - padding * 2;
    const drawHeight = height - padding * 2;

    const metalEnd = padding + drawWidth * 0.2;
    const oxideStart = metalEnd;
    const oxideEnd = metalEnd + drawWidth * 0.15;
    const semiStart = oxideEnd;
    const semiEnd = padding + drawWidth;

    const midY = padding + drawHeight / 2;
    const bandOffset = drawHeight * 0.15;

    // Voltage-dependent band bending
    const bendAmount = mapRange(vgs, 0, 2, 0, bandOffset * 1.8);
    const inversionReached = vgs > 0.7;

    // Region labels
    ctx.font = '11px system-ui';
    ctx.fillStyle = COLORS.textDim;
    ctx.textAlign = 'center';
    ctx.fillText('Metal', (padding + metalEnd) / 2, padding - 10);
    ctx.fillText('Oxide', (oxideStart + oxideEnd) / 2, padding - 10);
    ctx.fillText('Semiconductor', (semiStart + semiEnd) / 2, padding - 10);

    // Metal region - Fermi level
    ctx.strokeStyle = COLORS.primary;
    ctx.lineWidth = 2;
    ctx.setLineDash([]);
    ctx.beginPath();
    const metalFermi = midY - bendAmount * 0.3;
    ctx.moveTo(padding, metalFermi);
    ctx.lineTo(metalEnd, metalFermi);
    ctx.stroke();

    ctx.font = '10px monospace';
    ctx.fillStyle = COLORS.primary;
    ctx.textAlign = 'right';
    ctx.fillText('E_F(metal)', metalEnd - 5, metalFermi - 8);

    // Oxide barrier
    ctx.fillStyle = `rgba(66, 165, 245, 0.1)`;
    ctx.fillRect(oxideStart, padding, oxideEnd - oxideStart, drawHeight);
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(oxideStart, padding);
    ctx.lineTo(oxideStart, padding + drawHeight);
    ctx.moveTo(oxideEnd, padding);
    ctx.lineTo(oxideEnd, padding + drawHeight);
    ctx.stroke();
    ctx.setLineDash([]);

    // Semiconductor bands
    const numPoints = 40;
    const semiWidth = semiEnd - semiStart;

    // Conduction band
    ctx.strokeStyle = COLORS.primary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= numPoints; i++) {
        const t = i / numPoints;
        const x = semiStart + t * semiWidth;
        const bend = bendAmount * Math.exp(-t * 3);
        const y = midY - bandOffset - bend;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Valence band
    ctx.strokeStyle = COLORS.red;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= numPoints; i++) {
        const t = i / numPoints;
        const x = semiStart + t * semiWidth;
        const bend = bendAmount * Math.exp(-t * 3);
        const y = midY + bandOffset - bend;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Intrinsic Fermi level (dashed)
    ctx.strokeStyle = COLORS.textDim;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    for (let i = 0; i <= numPoints; i++) {
        const t = i / numPoints;
        const x = semiStart + t * semiWidth;
        const bend = bendAmount * Math.exp(-t * 3);
        const y = midY - bend;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Band labels on right side
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.primary;
    ctx.fillText('E_c', semiEnd + 5, midY - bandOffset + 4);
    ctx.fillStyle = COLORS.red;
    ctx.fillText('E_v', semiEnd + 5, midY + bandOffset + 4);
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText('E_i', semiEnd + 5, midY + 4);

    // Band gap shading
    ctx.fillStyle = 'rgba(255, 213, 79, 0.03)';
    ctx.beginPath();
    ctx.moveTo(semiEnd, midY - bandOffset);
    ctx.lineTo(semiEnd, midY + bandOffset);
    ctx.lineTo(semiStart, midY + bandOffset - bendAmount);
    ctx.lineTo(semiStart, midY - bandOffset - bendAmount);
    ctx.closePath();
    ctx.fill();

    // Inversion layer indicator
    if (inversionReached) {
        const alpha = mapRange(vgs, 0.7, 2, 0, 0.6);
        ctx.fillStyle = `rgba(105, 240, 174, ${alpha})`;
        const invWidth = mapRange(vgs, 0.7, 2, 2, 15);
        ctx.fillRect(semiStart, midY - bandOffset - bendAmount - 5, invWidth, bandOffset * 2 + 10);

        ctx.font = '10px system-ui';
        ctx.fillStyle = COLORS.tertiary;
        ctx.textAlign = 'left';
        ctx.fillText('inversion', semiStart + 2, padding + drawHeight + 15);
    }

    // Oxide band edges (connecting lines)
    ctx.strokeStyle = COLORS.textDim;
    ctx.lineWidth = 1;
    ctx.beginPath();
    // Top oxide barrier
    ctx.moveTo(oxideStart, metalFermi - 20);
    ctx.lineTo(oxideStart, midY - bandOffset * 2);
    ctx.lineTo(oxideEnd, midY - bandOffset - bendAmount);
    ctx.stroke();

    // Vgs indicator
    ctx.font = '12px monospace';
    ctx.fillStyle = COLORS.secondary;
    ctx.textAlign = 'left';
    ctx.fillText(`V_gs = ${vgs.toFixed(2)} V`, padding, padding + drawHeight + 20);

    if (vgs > 0.7) {
        ctx.fillStyle = COLORS.tertiary;
        ctx.fillText('(above V_th)', padding + 130, padding + drawHeight + 20);
    }
}

function animate() {
    animId = requestAnimationFrame(animate);
}

export function destroy() {
    cancelAnimationFrame(animId);
    if (observer) observer.disconnect();
}
