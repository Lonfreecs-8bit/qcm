// Modèles de couleurs pré-enregistrés : de simples graines (fond ou accent + harmonie) ; les jetons sont calculés par colorlab.js, donc toujours conformes (tests).
// Module PUR. Chaque modèle fixe aussi le mode (sombre ou clair) auquel il s'applique.
import { generatePalette } from './colorlab.js';
const P = (id, name, mode, seed, o = {}) => ({ id, name, mode, seed, opts: { mode, role: 'bg', ...o } });
export const PRESET_DEFS = [
  P('classique-sombre', 'Classique sombre', 'dark', '#0D0F12', { acc: '#6FD3FF', harmony: 'complementaire' }),
  P('classique-clair', 'Classique clair', 'light', '#F6F7F9', { acc: '#08678C', harmony: 'complementaire' }),
  P('pastel-rose', 'Pastel rose', 'light', '#FFF1F5', { acc: '#C2185B', harmony: 'analogue', vivid: 0.8 }),
  P('pastel-menthe', 'Pastel menthe', 'light', '#EEF8F3', { acc: '#1E7F5C', harmony: 'analogue', vivid: 0.8 }),
  P('pastel-lavande', 'Pastel lavande', 'light', '#F3F0FF', { acc: '#6246D1', harmony: 'split', vivid: 0.8 }),
  P('neon-nuit', 'Néon nuit', 'dark', '#0A0612', { acc: '#FF4FD8', harmony: 'tetrade', vivid: 1.5 }),
  P('neon-cyber', 'Néon cyber', 'dark', '#050A14', { acc: '#19F0FF', harmony: 'triade', vivid: 1.5 }),
  P('sakura-jour', 'Sakura (jour)', 'light', '#FFF5F7', { acc: '#D6537E', harmony: 'analogue' }),
  P('sakura-nuit', 'Sakura (nuit)', 'dark', '#1A1016', { acc: '#FFB7C9', harmony: 'analogue' }),
  P('sumi-nuit', 'Encre sumi (nuit)', 'dark', '#14120F', { acc: '#C9C2B2', harmony: 'monochrome', vivid: 0.3 }),
  P('sumi-washi', 'Papier washi et encre', 'light', '#F4F1EA', { acc: '#4A4540', harmony: 'monochrome', vivid: 0.3 }),
  P('foret-nuit', 'Forêt (nuit)', 'dark', '#0E1511', { acc: '#7BCB8E', harmony: 'analogue' }),
  P('foret-jour', 'Forêt (jour)', 'light', '#EEF4EC', { acc: '#2F6B3F', harmony: 'analogue' }),
  P('ocean-nuit', 'Océan (nuit)', 'dark', '#08121C', { acc: '#4FB3D9', harmony: 'complementaire' }),
  P('ocean-jour', 'Océan (jour)', 'light', '#EAF4FA', { acc: '#0B6E99', harmony: 'analogue' }),
  P('desert-jour', 'Désert (jour)', 'light', '#F7EEDD', { acc: '#B5651D', harmony: 'split' }),
  P('desert-nuit', 'Désert (nuit)', 'dark', '#1C140D', { acc: '#E0A458', harmony: 'split' }),
  P('oled-bleu', 'Nuit OLED bleue', 'dark', '#000000', { acc: '#8AB4FF', oled: true, harmony: 'complementaire' }),
  P('oled-ambre', 'Nuit OLED ambre', 'dark', '#000000', { acc: '#FFB454', oled: true, harmony: 'analogue' }),
  P('dalto-nuit', 'Daltonien (nuit)', 'dark', '#0F1218', { acc: '#56B4E9', harmony: 'complementaire' }),
  P('dalto-jour', 'Daltonien (jour)', 'light', '#F7F8FA', { acc: '#0072B2', harmony: 'complementaire' }),
  P('contraste-nuit', 'Contraste élevé (nuit)', 'dark', '#000000', { acc: '#FFD400', level: 'aaa', oled: true, harmony: 'complementaire' }),
  P('contraste-jour', 'Contraste élevé (jour)', 'light', '#FFFFFF', { acc: '#0033CC', level: 'aaa', harmony: 'complementaire' }),
  P('sepia', 'Sépia', 'light', '#F1E7D0', { acc: '#8B5A2B', harmony: 'analogue' }),
  P('minimal-jour', 'Minimaliste clair', 'light', '#FAFAFA', { acc: '#444444', harmony: 'monochrome', vivid: 0.2 }),
  P('minimal-nuit', 'Minimaliste sombre', 'dark', '#111111', { acc: '#DDDDDD', harmony: 'monochrome', vivid: 0.2 }),
  P('lavande-nuit', 'Lavande (nuit)', 'dark', '#14111F', { acc: '#B9A4FF', harmony: 'split' }),
  P('rubis', 'Rubis', 'dark', '#1A0D10', { acc: '#FF6B7F', harmony: 'triade' }),
];
const cache = new Map();
export function presetTokens(id) {
  if (cache.has(id)) return cache.get(id);
  const d = PRESET_DEFS.find(p => p.id === id); if (!d) return null;
  const out = generatePalette(d.seed, d.opts);
  const res = { id: d.id, name: d.name, mode: d.mode, level: d.opts.level || 'aa', tokens: out.tokens, cvd: out.cvd, checks: out.checks };
  cache.set(id, res); return res;
}
export const allPresets = () => PRESET_DEFS.map(d => presetTokens(d.id));
