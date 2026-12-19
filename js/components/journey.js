// Learning journey path (desktop): a smooth curve measured through the foot of each stage
// photograph, so it threads behind the stage cards at any width or zoom level.
// The static path in the HTML remains as the no-JS fallback.

const DESKTOP = window.matchMedia('(min-width: 1024px)');
const SVG_NS = 'http://www.w3.org/2000/svg';

// Catmull-Rom through the points, expressed as cubic Bezier segments.
export function smoothPath(points) {
  let d = `M${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1.map((n) => n.toFixed(1)).join(' ')}, ${c2.map((n) => n.toFixed(1)).join(' ')}, ${p2.map((n) => n.toFixed(1)).join(' ')}`;
  }
  return d;
}

export function initJourneyPath() {
  const journey = document.querySelector('[data-journey]');
  const svg = journey?.querySelector('.journey__path');
  if (!svg) return;
  const paths = svg.querySelectorAll('path');
  const stages = [...journey.querySelectorAll('.stage')];

  const draw = () => {
    if (!DESKTOP.matches) return;
    // Layout offsets, not bounding boxes, so running entrance transforms do not skew the path.
    const offsetIn = (el) => {
      let x = 0;
      let y = 0;
      for (let n = el; n && n !== journey; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
      return [x, y];
    };
    const w = journey.offsetWidth;
    const h = journey.offsetHeight;
    const stops = stages.map((stage) => {
      const photo = stage.querySelector('.stage__photo');
      const [x, y] = offsetIn(photo);
      return [x + photo.offsetWidth * 0.5, y + photo.offsetHeight - 40];
    });
    const points = [[-20, stops[0][1] + 70], ...stops, [w + 20, Math.max(10, stops[stops.length - 1][1] - 120)]];
    svg.setAttribute('viewBox', `0 0 ${w.toFixed(0)} ${h.toFixed(0)}`);
    svg.setAttribute('preserveAspectRatio', 'none');
    const d = smoothPath(points);
    paths.forEach((p) => p.setAttribute('d', d));

    svg.querySelectorAll('.journey__dot').forEach((c) => c.remove());
    stops.forEach(([x, y], i) => {
      const dot = document.createElementNS(SVG_NS, 'circle');
      dot.setAttribute('class', 'journey__dot');
      dot.setAttribute('cx', x.toFixed(1));
      dot.setAttribute('cy', y.toFixed(1));
      dot.setAttribute('r', '10');
      dot.setAttribute('fill', getComputedStyle(stages[i]).getPropertyValue('--stage').trim());
      svg.append(dot);
    });
  };

  draw();
  let frame;
  new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  }).observe(journey);
  DESKTOP.addEventListener('change', draw);
}
