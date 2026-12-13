import { useEffect, useRef } from 'react';

const EYES = [[22, 17, 10, 4.5], [43, 25, 9, 4]]; // x, y, bán kính tròng trắng, con ngươi

// mascot Ngó: mắt nhìn theo chuột, rê vào thì lè lưỡi (CSS .mascot)
export default function Mascot({ size }) {
  const svg = useRef(null);

  useEffect(() => {
    function look(e) {
      const box = svg.current.getBoundingClientRect();
      const scale = box.width / 64;
      svg.current.querySelectorAll('.pupil').forEach((pupil, i) => {
        const [x, y, white, r] = EYES[i];
        const dx = e.clientX - (box.left + x * scale);
        const dy = e.clientY - (box.top + y * scale);
        const distance = Math.hypot(dx, dy);
        const reach = Math.min(white - r - 0.5, distance / scale);
        if (distance) pupil.setAttribute('transform', `translate(${(dx / distance) * reach} ${(dy / distance) * reach})`);
      });
    }
    window.addEventListener('pointermove', look);
    window.addEventListener('pointerdown', look);
    return () => {
      window.removeEventListener('pointermove', look);
      window.removeEventListener('pointerdown', look);
    };
  }, []);

  return (
    <svg ref={svg} className="mascot" viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="#14213d" />
      <path d="M22 40V18M43 40V26" stroke="#ffb000" strokeWidth="7" />
      <path d="M8 57V50C8 40 18 35 32 35S56 40 56 50V57Z" fill="#ffb000" />
      {EYES.map(([x, y, white, r]) => (
        <g key={x} className="eye">
          <circle cx={x} cy={y} r={white} fill="#fff" />
          <circle className="pupil" cx={x} cy={y} r={r} fill="#14213d" />
        </g>
      ))}
      <g className="tongue">
        <path d="M27 48h11v8a5.5 5.5 0 0 1-11 0z" fill="#ff5c7a" stroke="#14213d" strokeWidth="1.5" />
        <path d="M32.5 50v7" stroke="#c9304f" strokeWidth="1.5" strokeLinecap="round" />
      </g>
      <path d="M26 47Q32 52 39 46" fill="none" stroke="#14213d" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
