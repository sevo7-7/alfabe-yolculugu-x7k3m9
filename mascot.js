(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  function node(tag, attrs = {}) {
    const el = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, value));
    return el;
  }
  window.createMascot = function createMascot(size = 'medium') {
    const svg = node('svg', { viewBox: '0 0 160 170', role: 'img', 'aria-label': 'Harfi, alfabe yolculuğu maskotu', class: `mascot mascot-${size}` });
    const defs = node('defs');
    const grad = node('linearGradient', { id: `fur-${Math.random().toString(36).slice(2)}`, x1: '0', y1: '0', x2: '0', y2: '1' });
    grad.append(node('stop', { offset: '0', 'stop-color': '#ffd866' }), node('stop', { offset: '1', 'stop-color': '#ff8a3d' }));
    defs.append(grad); svg.append(defs);
    const gradientId = grad.getAttribute('id');
    svg.append(node('ellipse', { cx: '80', cy: '151', rx: '48', ry: '10', fill: '#09072d', opacity: '.25' }));
    svg.append(node('path', { d: 'M35 61 Q31 19 58 43 Q80 20 102 43 Q130 20 125 65 L132 120 Q127 147 80 148 Q33 147 28 120Z', fill: `url(#${gradientId})`, stroke: '#fff0b5', 'stroke-width': '5' }));
    svg.append(node('path', { d: 'M34 104 Q13 91 20 73 Q39 78 45 94 M126 103 Q146 88 141 70 Q123 77 116 94', fill: '#ffb84d', stroke: '#fff0b5', 'stroke-width': '5', 'stroke-linecap': 'round' }));
    svg.append(node('ellipse', { cx: '61', cy: '78', rx: '25', ry: '28', fill: '#fffaf1', stroke: '#8b5cf6', 'stroke-width': '4' }), node('ellipse', { cx: '99', cy: '78', rx: '25', ry: '28', fill: '#fffaf1', stroke: '#8b5cf6', 'stroke-width': '4' }));
    svg.append(node('circle', { class: 'mascot-eye', cx: '67', cy: '80', r: '8', fill: '#20184f' }), node('circle', { class: 'mascot-eye', cx: '93', cy: '80', r: '8', fill: '#20184f' }));
    svg.append(node('circle', { cx: '69', cy: '77', r: '2.5', fill: '#fff' }), node('circle', { cx: '95', cy: '77', r: '2.5', fill: '#fff' }));
    svg.append(node('path', { d: 'M73 95 Q80 102 87 95 L80 108Z', fill: '#ff4f9a', stroke: '#bd3975', 'stroke-width': '2' }));
    svg.append(node('path', { class: 'mascot-mouth', d: 'M70 116 Q80 124 90 116', fill: 'none', stroke: '#743a35', 'stroke-width': '4', 'stroke-linecap': 'round' }));
    svg.append(node('path', { d: 'M53 127 Q80 115 107 127 L104 145 Q80 154 56 145Z', fill: '#19d3c5', stroke: '#d4fffb', 'stroke-width': '4' }));
    const letter = node('text', { x: '80', y: '144', 'text-anchor': 'middle', fill: '#fff', 'font-size': '20', 'font-weight': '900', 'font-family': 'system-ui,sans-serif' }); letter.textContent = 'H'; svg.append(letter);
    return svg;
  };
})();
