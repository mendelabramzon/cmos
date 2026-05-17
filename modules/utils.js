export function lerp(a, b, t) {
    return a + (b - a) * t;
}

export function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
}

export function mapRange(value, inMin, inMax, outMin, outMax) {
    return outMin + (value - inMin) / (inMax - inMin) * (outMax - outMin);
}

export function hexToRgba(hex, alpha = 1) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${alpha})`;
}

export const COLORS = {
    bg: '#0a0a0f',
    canvasBg: '#12121a',
    text: '#e8e8f0',
    textDim: '#8888a0',
    primary: '#4fc3f7',
    secondary: '#ffd54f',
    tertiary: '#69f0ae',
    purple: '#b39ddb',
    red: '#ef5350',
    gate: '#78909c',
    oxide: '#42a5f5',
    nType: '#69f0ae',
    pType: '#ce93d8',
    channel: '#4fc3f7',
    fieldLine: '#ffd54f',
    electron: '#4fc3f7',
    hole: '#ef5350',
};

export function setupCanvas(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    return { ctx, width: rect.width, height: rect.height, dpr };
}

export class ParticlePool {
    constructor(maxSize = 200) {
        this.pool = [];
        this.active = [];
        this.maxSize = maxSize;
        for (let i = 0; i < maxSize; i++) {
            this.pool.push({ x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, active: false });
        }
    }

    spawn(x, y, vx, vy, life = 60) {
        const p = this.pool.find(p => !p.active);
        if (!p) return null;
        p.x = x;
        p.y = y;
        p.vx = vx;
        p.vy = vy;
        p.life = life;
        p.maxLife = life;
        p.active = true;
        this.active.push(p);
        return p;
    }

    update() {
        for (let i = this.active.length - 1; i >= 0; i--) {
            const p = this.active[i];
            p.x += p.vx;
            p.y += p.vy;
            p.life--;
            if (p.life <= 0) {
                p.active = false;
                this.active.splice(i, 1);
            }
        }
    }

    clear() {
        for (const p of this.active) p.active = false;
        this.active.length = 0;
    }

    forEach(fn) {
        for (const p of this.active) fn(p);
    }
}

export function drawArrow(ctx, x1, y1, x2, y2, color = COLORS.primary, lineWidth = 1.5) {
    const headLen = 8;
    const angle = Math.atan2(y2 - y1, x2 - x1);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
}

export function createResizeObserver(canvas, callback) {
    const observer = new ResizeObserver(() => {
        callback(setupCanvas(canvas));
    });
    observer.observe(canvas);
    return observer;
}
