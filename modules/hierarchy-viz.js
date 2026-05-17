const LAYERS = [
    { id: 'maxwell', label: 'Maxwell Equations', color: '#ffd54f', detail: 'Electric fields, Gauss\'s law, Poisson equation' },
    { id: 'field', label: 'Electric Field in Device', color: '#ffb74d', detail: 'Gate voltage creates field through oxide into silicon' },
    { id: 'carrier', label: 'Semiconductor Carrier Equations', color: '#4fc3f7', detail: 'Drift-diffusion, continuity equations, mobility' },
    { id: 'mos', label: 'MOS Capacitor / PN Junction', color: '#69f0ae', detail: 'Oxide capacitance, depletion, inversion, band bending' },
    { id: 'transistor', label: 'Transistor Behavior', color: '#b39ddb', detail: 'MOSFET I-V characteristics, threshold voltage' },
    { id: 'gates', label: 'Logic Gates', color: '#ef5350', detail: 'NAND, NOR, INV — CMOS complementary pairs' },
    { id: 'verilog', label: 'Verilog Abstraction', color: '#e0e0e0', detail: 'assign y = a & b; — behavioral description' },
];

let activeLayer = null;

export function init(container) {
    render(container);
}

function render(container) {
    container.innerHTML = '';
    const stack = document.createElement('div');
    stack.className = 'hierarchy-stack';

    LAYERS.forEach((layer, i) => {
        const el = document.createElement('div');
        el.className = 'hierarchy-layer';
        el.dataset.id = layer.id;

        el.innerHTML = `
            <span style="color: ${layer.color}">${layer.label}</span>
            ${i < LAYERS.length - 1 ? '<span class="arrow">↓</span>' : ''}
        `;

        el.addEventListener('click', () => {
            if (activeLayer === layer.id) {
                activeLayer = null;
                el.classList.remove('active');
                hideDetail(container);
            } else {
                container.querySelectorAll('.hierarchy-layer').forEach(e => e.classList.remove('active'));
                activeLayer = layer.id;
                el.classList.add('active');
                showDetail(container, layer);
            }
        });

        el.addEventListener('mouseenter', () => {
            el.style.borderColor = layer.color;
        });

        el.addEventListener('mouseleave', () => {
            if (activeLayer !== layer.id) {
                el.style.borderColor = '';
            }
        });

        stack.appendChild(el);
    });

    container.appendChild(stack);

    const detailBox = document.createElement('div');
    detailBox.className = 'concept-box';
    detailBox.id = 'hierarchy-detail';
    detailBox.style.display = 'none';
    detailBox.style.marginTop = '1rem';
    container.appendChild(detailBox);
}

function showDetail(container, layer) {
    const box = container.querySelector('#hierarchy-detail');
    if (box) {
        box.style.display = 'block';
        box.style.borderLeftColor = layer.color;
        box.innerHTML = `<strong style="color: ${layer.color}">${layer.label}</strong><br><span style="color: var(--text-dim)">${layer.detail}</span>`;
    }
}

function hideDetail(container) {
    const box = container.querySelector('#hierarchy-detail');
    if (box) box.style.display = 'none';
}

export function destroy() {
    activeLayer = null;
}
