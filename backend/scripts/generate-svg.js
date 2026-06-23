const fs = require('fs');
let svg = '<svg viewBox="0 0 1000 1000" xmlns="http://www.w3.org/2000/svg">\n';
svg += '  <defs>\n';
svg += '    <style>\n';
svg += '      .seat { cursor: pointer; transition: opacity 0.2s; }\n';
svg += '      .seat:hover { opacity: 0.8; }\n';
svg += '      .text { font-family: sans-serif; font-size: 10px; fill: #fff; pointer-events: none; text-anchor: middle; }\n';
svg += '    </style>\n';
svg += '  </defs>\n';
svg += '  <path d="M 300 50 Q 500 10 700 50 L 700 90 L 300 90 Z" fill="#4b5563" />\n';
svg += '  <text x="500" y="80" fill="#fff" text-anchor="middle" font-weight="bold">STAGE</text>\n';
for (let r = 1; r <= 10; r++) {
  for (let c = 1; c <= 10; c++) {
    const id = `R${r}-${c}`;
    const x = 100 + c * 70;
    const y = 150 + r * 70;
    svg += `  <g data-seat-ref="${id}" class="seat">\n`;
    svg += `    <rect x="${x}" y="${y}" width="50" height="50" rx="8" fill="#3b82f6" />\n`;
    svg += `    <text x="${x + 25}" y="${y + 30}" class="text">${id}</text>\n`;
    svg += `  </g>\n`;
  }
}
svg += '</svg>';
fs.writeFileSync('scripts/sample-svgs/detailed-map.svg', svg);
console.log('Created detailed-map.svg');
