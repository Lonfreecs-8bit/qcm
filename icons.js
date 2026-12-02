// Icônes SVG en trait (aucun fichier à charger). ic('home') → chaîne SVG ; ic('check', { draw: true }) → coche dessinable.
const P = {
  home: '<path d="M3.5 11 12 4l8.5 7v8.5H15v-5.5H9v5.5H3.5z"/>',
  train: '<path d="M4 20l4-1L19 8l-3-3L5 16z"/>',
  exam: '<circle cx="12" cy="13" r="7.5"/><path d="M12 13V9M9.5 2.5h5"/>',
  errors: '<path d="M6 21V3.5M6 4.5h11l-2.5 4 2.5 4H6"/>',
  settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  back: '<path d="M15 6l-6 6 6 6"/>',
  keyboard: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M7 10h.01M11 10h.01M15 10h.01M7 14h10"/>',
  download: '<path d="M12 4v11M7.5 11 12 15.5 16.5 11M5 20h14"/>',
  upload: '<path d="M12 16V5M7.5 9 12 4.5 16.5 9M5 20h14"/>',
  stats: '<path d="M5 20V11M12 20V5M19 20v-6"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
  eraser: '<path d="M8.5 19.5h11M4.7 14.3l8.6-8.6a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8l-7.4 7.4a3 3 0 0 1-2.1.9H7.6L4.7 16a1.2 1.2 0 0 1 0-1.7zM9.5 9.5l5 5"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5M10 11v5M14 11v5"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="14" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  print: '<path d="M7 9V4h10v5M7 17H5a1.5 1.5 0 0 1-1.5-1.5v-5A1.5 1.5 0 0 1 5 9h14a1.5 1.5 0 0 1 1.5 1.5v5A1.5 1.5 0 0 1 19 17h-2M7 14h10v6H7z"/>',
  tag: '<path d="M3.5 12.5V4h8.5l8.5 8.5-8.5 8.5zM8 8h.01"/>',
  sync: '<path d="M19.5 9A8 8 0 0 0 5.2 7.5M4.5 4v4h4M4.5 15a8 8 0 0 0 14.3 1.5M19.5 20v-4h-4"/>',
  duel: '<path d="M4 4l9 9M4 4h4M4 4v4M20 4l-9 9M20 4h-4M20 4v4M7 15l-3 3 2 2 3-3M17 15l3 3-2 2-3-3"/>',
  shield: '<path d="M12 3.5l7 2.5v5.5c0 4.3-3 7.5-7 9-4-1.5-7-4.7-7-9V6z"/>',
  cards: '<rect x="3.5" y="6" width="11" height="14" rx="2"/><path d="M8 3.5h10.5a2 2 0 0 1 2 2V17"/>',
  brain: '<path d="M9 4.5a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 3 2V4.5zM15 4.5a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-3 2V4.5z"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>',
  note: '<path d="M5 3.5h10l4 4v13H5zM15 3.5v4h4M8.5 12h7M8.5 16h5"/>',
  map: '<path d="M3.5 6.5l5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2zM9 4.5v13M15 6.5v13"/>',
  pin: '<path d="M12 21s-6.5-5.7-6.5-11a6.5 6.5 0 0 1 13 0c0 5.3-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  capsule: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17"/><path d="M8 7.5c1-1.2 2.4-1.8 4-1.8"/><circle cx="12" cy="12" r="1.6"/>',
  help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.6c.2-1.4 1.3-2.3 2.6-2.3 1.5 0 2.5 1 2.5 2.2 0 1.8-2.6 2-2.6 3.9M12.1 16.6v.2"/>',
  book: '<path d="M5 4.5h10.5a2 2 0 0 1 2 2V19H7a2 2 0 0 1-2-2z"/><path d="M5 17a2 2 0 0 1 2-2h10.5M9 8.5h5"/>',
  sparkle: '<path d="M12 3.5l1.8 5.2 5.2 1.8-5.2 1.8L12 17.5l-1.8-5.2L5 10.5l5.2-1.8zM18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  gift: '<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3 9h18M12 9v11M12 9c-1.5-3.5-5.5-4-5.5-1.5S12 9 12 9zm0 0c1.5-3.5 5.5-4 5.5-1.5S12 9 12 9z"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5v9M9.5 9.5c0-1.1 1.1-2 2.5-2s2.5.9 2.5 2-1.1 1.7-2.5 2-2.5 1-2.5 2.2 1.1 2 2.5 2 2.5-.9 2.5-2"/>',
  palette: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.3 0 1.8-.9 1.4-1.9-.5-1.2.2-2.4 1.5-2.4H17a3.5 3.5 0 0 0 3.5-3.5c0-5.1-3.8-9.2-8.5-9.2z"/><circle cx="7.8" cy="11" r="1"/><circle cx="10.5" cy="7.4" r="1"/><circle cx="15" cy="7.8" r="1"/>',
  eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  bolt: '<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>',
  lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  user: '<circle cx="12" cy="8.5" r="3.6"/><path d="M4.5 20c.8-4 3.7-6 7.5-6s6.7 2 7.5 6"/>',
  more: '<circle cx="6" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18" cy="12" r="1.6"/>',
  flag: '<path d="M6 21V4M6 5h11.5l-2.2 3.8 2.2 3.7H6"/>',
  bug: '<rect x="8" y="8" width="8" height="11" rx="4"/><path d="M12 8V5M9 5.5l1.5 2M15 5.5l-1.5 2M4.5 12H8M16 12h3.5M5.5 18l3-1.5M18.5 18l-3-1.5M5.5 7.5l3 2M18.5 7.5l-3 2"/>',
  move: '<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>',
  snow: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5"/>',
  boss: '<path d="M5 20v-8a7 7 0 0 1 14 0v8l-3-2-2 2-2-2-2 2-2-2z"/><circle cx="9.5" cy="11.5" r="1.2"/><circle cx="14.5" cy="11.5" r="1.2"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5c0 3 1.5 4.5 3.7 4.6M16 6h3.5c0 3-1.5 4.5-3.7 4.6M12 13v4M8.5 20h7"/>',
  group: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19c.5-3.4 3-5.2 6-5.2s5.5 1.8 6 5.2"/><circle cx="17.2" cy="9.5" r="2.4"/><path d="M17.5 14.2c2.2.2 3.8 1.8 4.2 4.3"/>',
};
export function ic(name, o = {}) {
  const size = o.size || 22;
  const body = o.draw ? (P[name] || '').replace('<path ', '<path pathLength="1" ') : (P[name] || '');
  return `<svg class="ic ic-${name}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${o.w || 1.9}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}
export const flame = (size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2c.8 3.6 5.5 5.6 5.5 10.8a5.5 5.5 0 0 1-11 0c0-2.2 1-3.6 2.3-4.8.2 2 1 3 2.2 3.2-.6-4 .4-6.4 1-9.2z" fill="#FF8A1F"/><path d="M12 11.5c.4 1.6 2.3 2.4 2.3 4.4a2.3 2.3 0 0 1-4.6 0c0-1 .5-1.7 1.1-2.3.3.8.7 1.2 1.2 1.3-.2-1.6 0-2.4 0-3.4z" fill="#FFD23F"/></svg>`;
// Médaille de maîtrise (Bronze, Argent, Or)
const TIER_LABEL = { bronze: 'Bronze', argent: 'Argent', or: 'Or' };
export const medal = (tier, size = 20) => (tier ? `<span class="medal ${tier}" title="Maîtrise : ${TIER_LABEL[tier]}" role="img" aria-label="Maîtrise ${TIER_LABEL[tier]}"><svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 2.5h3l1 5-3 .5zM16 2.5h-3l-1 5 3 .5z" fill="currentColor" opacity=".55"/><circle cx="12" cy="14.5" r="6.5" fill="currentColor"/><path d="M12 10.8l1.1 2.3 2.5.3-1.8 1.7.5 2.5-2.3-1.2-2.3 1.2.5-2.5-1.8-1.7 2.5-.3z" fill="rgba(0,0,0,.28)"/></svg></span>` : '');
