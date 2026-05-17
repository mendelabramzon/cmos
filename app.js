import * as fieldViz from './modules/field-viz.js';
import * as bandDiagram from './modules/band-diagram.js';
import * as mosfetViz from './modules/mosfet-viz.js';
import * as carrierFlow from './modules/carrier-flow.js';
import * as hierarchyViz from './modules/hierarchy-viz.js';
import * as logicGate from './modules/logic-gate.js';

const state = {
    vgs: 0,
    vds: 0,
    activeSection: 0,
};

const listeners = new Set();

function setState(updates) {
    Object.assign(state, updates);
    listeners.forEach(fn => fn(state));
}

function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
}

const modules = new Map();
const visibilityMap = new Map();

function initModules() {
    const fieldCanvas = document.getElementById('field-canvas');
    if (fieldCanvas) {
        fieldViz.init(fieldCanvas, state, subscribe);
        modules.set('field', fieldViz);
    }

    const bandCanvas = document.getElementById('band-canvas');
    if (bandCanvas) {
        bandDiagram.init(bandCanvas, state, subscribe);
        modules.set('band', bandDiagram);
    }

    const mosfetCanvas = document.getElementById('mosfet-canvas');
    if (mosfetCanvas) {
        mosfetViz.init(mosfetCanvas, state, subscribe, setState);
        modules.set('mosfet', mosfetViz);
    }

    const carrierCanvas = document.getElementById('carrier-canvas');
    if (carrierCanvas) {
        carrierFlow.init(carrierCanvas, state, subscribe);
        modules.set('carrier', carrierFlow);
    }

    const hierarchyContainer = document.getElementById('hierarchy-container');
    if (hierarchyContainer) {
        hierarchyViz.init(hierarchyContainer);
        modules.set('hierarchy', hierarchyViz);
    }

    const logicCanvas = document.getElementById('logic-canvas');
    if (logicCanvas) {
        logicGate.init(logicCanvas, state, subscribe);
        modules.set('logic', logicGate);
    }
}

function initScrollObserver() {
    const sections = document.querySelectorAll('section[data-section]');
    const tocLinks = document.querySelectorAll('.toc-list a');
    const progressFill = document.querySelector('.progress-bar-fill');

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, { threshold: 0.1, rootMargin: '0px 0px -10% 0px' });

    sections.forEach(section => observer.observe(section));

    const tocObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const id = entry.target.dataset.section;
                tocLinks.forEach(link => {
                    link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
                });

                const idx = Array.from(sections).indexOf(entry.target);
                const progress = ((idx + 1) / sections.length) * 100;
                if (progressFill) progressFill.style.width = `${progress}%`;
            }
        });
    }, { threshold: 0.3 });

    sections.forEach(section => tocObserver.observe(section));
}

function initMobileMenu() {
    const toggle = document.querySelector('.mobile-toggle');
    const sidebar = document.querySelector('.sidebar');

    if (toggle && sidebar) {
        toggle.addEventListener('click', () => {
            sidebar.classList.toggle('open');
        });

        document.querySelectorAll('.toc-list a').forEach(link => {
            link.addEventListener('click', () => {
                sidebar.classList.remove('open');
            });
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    initModules();
    initScrollObserver();
    initMobileMenu();
});
