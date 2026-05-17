import { setupCanvas, COLORS, createResizeObserver } from './utils.js';

let ctx, width, height, observer;
let inputA = false, inputB = false;
let time = 0, animId;

export function init(canvas, state, subscribe) {
    ({ ctx, width, height } = setupCanvas(canvas));

    const btnA = document.getElementById('logic-input-a');
    const btnB = document.getElementById('logic-input-b');

    if (btnA) {
        btnA.addEventListener('click', () => {
            inputA = !inputA;
            btnA.textContent = `A = ${inputA ? '1' : '0'}`;
            btnA.style.borderColor = inputA ? COLORS.tertiary : COLORS.red;
            draw();
        });
    }

    if (btnB) {
        btnB.addEventListener('click', () => {
            inputB = !inputB;
            btnB.textContent = `B = ${inputB ? '1' : '0'}`;
            btnB.style.borderColor = inputB ? COLORS.tertiary : COLORS.red;
            draw();
        });
    }

    observer = createResizeObserver(canvas, (dims) => {
        ({ ctx, width, height } = dims);
        draw();
    });

    animate();
}

function draw() {
    ctx.fillStyle = COLORS.canvasBg;
    ctx.fillRect(0, 0, width, height);

    const output = inputA && inputB;
    const cx = width / 2;
    const padding = 30;

    // Title
    ctx.font = '12px monospace';
    ctx.fillStyle = COLORS.textDim;
    ctx.textAlign = 'center';
    ctx.fillText('CMOS NAND → AND (with inverter)', cx, 20);

    // VDD rail
    const vddY = 45;
    ctx.strokeStyle = COLORS.red;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padding + 60, vddY);
    ctx.lineTo(width - padding - 60, vddY);
    ctx.stroke();
    ctx.font = '10px monospace';
    ctx.fillStyle = COLORS.red;
    ctx.textAlign = 'left';
    ctx.fillText('VDD', padding + 60, vddY - 5);

    // GND rail
    const gndY = height - 40;
    ctx.strokeStyle = COLORS.primary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padding + 60, gndY);
    ctx.lineTo(width - padding - 60, gndY);
    ctx.stroke();
    ctx.font = '10px monospace';
    ctx.fillStyle = COLORS.primary;
    ctx.textAlign = 'left';
    ctx.fillText('GND', padding + 60, gndY + 14);

    // PMOS transistors (parallel) for NAND
    const pmosY = vddY + 50;
    const pmosH = 40;
    drawPMOS(cx - 60, pmosY, pmosH, inputA, 'A');
    drawPMOS(cx + 20, pmosY, pmosH, inputB, 'B');

    // NMOS transistors (series) for NAND
    const nmosY1 = height / 2 + 20;
    const nmosY2 = nmosY1 + 55;
    const nmosH = 40;
    drawNMOS(cx - 20, nmosY1, nmosH, inputA, 'A');
    drawNMOS(cx - 20, nmosY2, nmosH, inputB, 'B');

    // Connections - PMOS to output node
    const outNodeX = cx + 80;
    const outNodeY = pmosY + pmosH + 20;

    ctx.strokeStyle = COLORS.textDim;
    ctx.lineWidth = 1.5;

    // VDD to PMOS
    ctx.beginPath();
    ctx.moveTo(cx - 60, vddY);
    ctx.lineTo(cx - 60, pmosY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 20, vddY);
    ctx.lineTo(cx + 20, pmosY);
    ctx.stroke();

    // PMOS drains to output
    ctx.beginPath();
    ctx.moveTo(cx - 60, pmosY + pmosH);
    ctx.lineTo(cx - 60, outNodeY);
    ctx.lineTo(outNodeX - 30, outNodeY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 20, pmosY + pmosH);
    ctx.lineTo(cx + 20, outNodeY);
    ctx.lineTo(outNodeX - 30, outNodeY);
    ctx.stroke();

    // NMOS top to output
    ctx.beginPath();
    ctx.moveTo(cx - 20, nmosY1);
    ctx.lineTo(cx - 20, outNodeY);
    ctx.lineTo(outNodeX - 30, outNodeY);
    ctx.stroke();

    // NMOS series connection
    ctx.beginPath();
    ctx.moveTo(cx - 20, nmosY1 + nmosH);
    ctx.lineTo(cx - 20, nmosY2);
    ctx.stroke();

    // NMOS bottom to GND
    ctx.beginPath();
    ctx.moveTo(cx - 20, nmosY2 + nmosH);
    ctx.lineTo(cx - 20, gndY);
    ctx.stroke();

    // NAND output node
    const nandOut = !(inputA && inputB);
    ctx.beginPath();
    ctx.arc(outNodeX - 30, outNodeY, 4, 0, Math.PI * 2);
    ctx.fillStyle = nandOut ? COLORS.tertiary : COLORS.red;
    ctx.fill();

    // Inverter
    const invX = outNodeX;
    const invY = outNodeY;
    ctx.strokeStyle = COLORS.textDim;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(invX, invY - 15);
    ctx.lineTo(invX + 25, invY);
    ctx.lineTo(invX, invY + 15);
    ctx.closePath();
    ctx.stroke();
    // Bubble
    ctx.beginPath();
    ctx.arc(invX + 28, invY, 3, 0, Math.PI * 2);
    ctx.stroke();

    // Connection to inverter
    ctx.beginPath();
    ctx.moveTo(outNodeX - 26, outNodeY);
    ctx.lineTo(invX, outNodeY);
    ctx.stroke();

    // Final AND output
    const andOutX = invX + 45;
    ctx.beginPath();
    ctx.moveTo(invX + 31, outNodeY);
    ctx.lineTo(andOutX, outNodeY);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(andOutX + 5, outNodeY, 5, 0, Math.PI * 2);
    ctx.fillStyle = output ? COLORS.tertiary : COLORS.red;
    ctx.fill();

    // Output label
    ctx.font = '11px monospace';
    ctx.fillStyle = output ? COLORS.tertiary : COLORS.red;
    ctx.textAlign = 'left';
    ctx.fillText(`Y = ${output ? '1' : '0'}`, andOutX + 15, outNodeY + 4);

    // Verilog code
    ctx.font = '11px monospace';
    ctx.fillStyle = COLORS.purple;
    ctx.textAlign = 'center';
    ctx.fillText('assign y = a & b;', cx, height - 12);

    // Physical chain
    drawPhysicalChain(output);
}

function drawPMOS(x, y, h, gateOn, label) {
    const conducting = !gateOn;
    ctx.strokeStyle = conducting ? COLORS.tertiary : COLORS.textDim;
    ctx.lineWidth = conducting ? 2 : 1;
    ctx.strokeRect(x - 12, y, 24, h);

    // Gate line
    ctx.strokeStyle = COLORS.secondary;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 20, y + h / 2);
    ctx.lineTo(x - 12, y + h / 2);
    ctx.stroke();

    // Circle (PMOS indicator)
    ctx.beginPath();
    ctx.arc(x - 14, y + h / 2, 2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = '9px monospace';
    ctx.fillStyle = COLORS.textDim;
    ctx.textAlign = 'center';
    ctx.fillText(`P(${label})`, x, y + h + 12);
}

function drawNMOS(x, y, h, gateOn, label) {
    const conducting = gateOn;
    ctx.strokeStyle = conducting ? COLORS.tertiary : COLORS.textDim;
    ctx.lineWidth = conducting ? 2 : 1;
    ctx.strokeRect(x - 12, y, 24, h);

    // Gate line
    ctx.strokeStyle = COLORS.secondary;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 20, y + h / 2);
    ctx.lineTo(x - 12, y + h / 2);
    ctx.stroke();

    ctx.font = '9px monospace';
    ctx.fillStyle = COLORS.textDim;
    ctx.textAlign = 'right';
    ctx.fillText(`N(${label})`, x - 25, y + h / 2 + 3);
}

function drawPhysicalChain(output) {
    const steps = [
        'V_in changes',
        'E-field changes',
        'charge redistribution',
        'channel forms/breaks',
        output ? 'current flows' : 'no current',
        output ? 'output → 1' : 'output → 0',
    ];

    const startX = 20;
    const y = height - 55;
    ctx.font = '9px monospace';
    ctx.textAlign = 'left';

    let x = startX;
    steps.forEach((step, i) => {
        ctx.fillStyle = i === steps.length - 1
            ? (output ? COLORS.tertiary : COLORS.red)
            : COLORS.textDim;
        ctx.fillText(step, x, y);
        x += ctx.measureText(step).width;
        if (i < steps.length - 1) {
            ctx.fillStyle = COLORS.textMuted;
            ctx.fillText(' → ', x, y);
            x += ctx.measureText(' → ').width;
        }
    });
}

function animate() {
    time++;
    draw();
    animId = requestAnimationFrame(animate);
}

export function destroy() {
    cancelAnimationFrame(animId);
    if (observer) observer.disconnect();
}
