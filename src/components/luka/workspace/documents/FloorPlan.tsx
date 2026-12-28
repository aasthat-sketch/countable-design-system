/** Demo picture: "Office Floor Plan.jpeg", drawn here so nothing is loaded from outside. */
const ROOMS: [string, number, number, number, number][] = [
  ["Reception", 40, 40, 200, 150], ["Meeting room", 240, 40, 220, 150], ["Controller", 460, 40, 150, 150], ["Owner's office", 610, 40, 150, 150],
  ["Open office", 40, 250, 420, 190], ["Kitchen", 460, 250, 150, 190], ["Records", 610, 250, 150, 190],
];
const DESKS = [80, 180, 280, 380].flatMap((x) => [290, 370].map((y) => [x, y]));

export const FLOOR_PLAN_RATIO = 800 / 520;
export const FloorPlan = () => (
  <svg viewBox="0 0 800 520" width="100%" height="100%" role="img" aria-label="Office floor plan: reception, meeting room, two offices, open office, kitchen and records room">
    <rect width="800" height="520" fill="var(--la-white)" />
    <g fill="none" stroke="var(--la-text)" strokeWidth="5">
      <rect x="40" y="40" width="720" height="400" />
      {ROOMS.map(([name, x, y, w, h]) => <rect key={name} x={x} y={y} width={w} height={h} strokeWidth="3" />)}
    </g>
    {/* Doors, onto the corridor */}
    <g stroke="var(--la-white)" strokeWidth="7">{[[110, 190], [320, 190], [510, 190], [660, 190], [220, 250], [510, 250], [660, 250]].map(([x, y]) => <line key={`${x}-${y}`} x1={x} y1={y} x2={x + 44} y2={y} />)}<line x1="40" y1="203" x2="40" y2="237" /></g>
    <g fill="var(--la-pill)" stroke="var(--la-text-2)" strokeWidth="1.5">
      {DESKS.map(([x, y]) => <rect key={`${x}-${y}`} x={x - 28} y={y + 26} width="56" height="24" rx="3" />)}
      <rect x="295" y="95" width="110" height="44" rx="22" /><rect x="90" y="112" width="100" height="26" rx="4" /><rect x="500" y="112" width="70" height="26" rx="3" /><rect x="650" y="112" width="70" height="26" rx="3" /><rect x="480" y="390" width="110" height="28" rx="3" />
      {[630, 670, 710].map((x) => <rect key={x} x={x} y="330" width="26" height="80" rx="2" />)}
    </g>
    <g fontSize="15" fontWeight="500" fill="var(--la-text)" textAnchor="middle">{ROOMS.map(([name, x, y, w]) => <text key={name} x={x + w / 2} y={y + 28}>{name}</text>)}</g>
    <text x="400" y="225" fontSize="13" fill="var(--la-text-2)" textAnchor="middle">Corridor</text>
    <text x="40" y="482" fontSize="14" fill="var(--la-text-2)">Office floor plan · Level 2 · Not to scale</text>
  </svg>
);
