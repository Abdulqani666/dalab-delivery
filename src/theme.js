// Dalab Delivery design tokens. Dark teal base, orange for actions.
const dark = {
  mode: 'dark',
  bg: '#0b1830',
  surface: '#13254a',
  surface2: '#1b3160',
  card: '#13254a',
  border: '#243e70',
  text: '#f2f6fc',
  muted: '#8fa3c4',
  header: '#071225',
  headerText: '#ffffff',
  headerMuted: 'rgba(255,255,255,0.68)',
  headerChip: 'rgba(255,255,255,0.12)',
  orange: '#f7941d',
  orangeText: '#f7941d',
  orangeSoft: 'rgba(247,148,29,0.16)',
  teal: '#2bb5a0',
  tealSoft: 'rgba(43,181,160,0.18)',
  info: '#4aa3ff',
  infoSoft: 'rgba(74,163,255,0.18)',
  ok: '#34c38f',
  okSoft: 'rgba(52,195,143,0.18)',
  danger: '#ff6b5e',
  dangerSoft: 'rgba(255,107,94,0.18)',
  onAccent: '#1b1204',
};

const light = {
  mode: 'light',
  bg: '#f3f6fb',
  surface: '#ffffff',
  surface2: '#edf1f8',
  card: '#ffffff',
  border: '#e0e7f2',
  text: '#10223f',
  muted: '#66758f',
  header: '#14284b',
  headerText: '#ffffff',
  headerMuted: 'rgba(255,255,255,0.72)',
  headerChip: 'rgba(255,255,255,0.14)',
  orange: '#f7941d',
  orangeText: '#d97200',
  orangeSoft: 'rgba(247,148,29,0.16)',
  teal: '#17806f',
  tealSoft: 'rgba(23,128,111,0.14)',
  info: '#2b7fc4',
  infoSoft: 'rgba(43,127,196,0.14)',
  ok: '#1f9a62',
  okSoft: 'rgba(31,154,98,0.14)',
  danger: '#d03e36',
  dangerSoft: 'rgba(208,62,54,0.12)',
  onAccent: '#1b1204',
};

export const palettes = { dark, light };

export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 };

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const type = {
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.3 },
  h1: { fontSize: 22, fontWeight: '800', letterSpacing: -0.2 },
  h2: { fontSize: 17, fontWeight: '700' },
  body: { fontSize: 15, fontWeight: '400' },
  bodyBold: { fontSize: 15, fontWeight: '700' },
  small: { fontSize: 13, fontWeight: '400' },
  label: { fontSize: 12, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' },
};

// Icon and tint for each shop category.
export const categoryStyle = {
  All: { icon: 'apps', color: '#5b7f86' },
  Food: { icon: 'restaurant', color: '#1f9e8b' },
  Supermarket: { icon: 'cart', color: '#2a8f9e' },
  Electronics: { icon: 'phone-portrait', color: '#3f6fb5' },
  Clothes: { icon: 'shirt', color: '#9b4a8f' },
  Stationery: { icon: 'pencil', color: '#2f8f83' },
  'Gas & Fuel': { icon: 'flame', color: '#d6562b' },
  Other: { icon: 'cube', color: '#5a6b7b' },
};
