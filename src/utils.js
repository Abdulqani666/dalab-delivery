import { CURRENCY, DELIVERY } from './config';

export function haversineKm(a, b) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export function deliveryFee(shopLoc, dropLoc) {
  if (!shopLoc || !dropLoc) return DELIVERY.minFee;
  const km = haversineKm(shopLoc, dropLoc);
  const fee = DELIVERY.baseFee + DELIVERY.perKm * km;
  // round to nearest 0.25
  return Math.max(DELIVERY.minFee, Math.round(fee * 4) / 4);
}

// Database row -> object the screens use
export function toShop(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    logoUrl: row.logo_url,
    isOpen: row.is_open,
    location: { latitude: row.latitude, longitude: row.longitude },
  };
}

export const money = (n) => `${CURRENCY}${Number(n || 0).toFixed(2)}`;

const STATUS_DEF = {
  new: { key: 'new', step: 0, icon: 'time', color: 'orange', bg: 'orangeSoft' },
  accepted: { key: 'accepted', step: 1, icon: 'bicycle', color: 'info', bg: 'infoSoft' },
  ontrip: { key: 'ontrip', step: 2, icon: 'navigate', color: 'teal', bg: 'tealSoft' },
  completed: { key: 'completed', step: 3, icon: 'checkmark-circle', color: 'ok', bg: 'okSoft' },
  cancelled: { key: 'cancelled', step: -1, icon: 'close-circle', color: 'danger', bg: 'dangerSoft' },
};

// Label, icon and colours for a ride status, in the current language and theme.
export function statusInfo(status, colors, t) {
  const d = STATUS_DEF[status] || STATUS_DEF.new;
  return { step: d.step, icon: d.icon, color: colors[d.color], bg: colors[d.bg], label: t('st_' + d.key), short: t('sh_' + d.key) };
}

export function formatDate(value, t) {
  if (!value) return '';
  const d = new Date(value);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (sameDay) return `${t ? t('today') : 'Today'}, ${time}`;
  return `${d.toLocaleDateString('en', { day: 'numeric', month: 'short' })}, ${time}`;
}

export function firstName(name) {
  return String(name || '').trim().split(/\s+/)[0] || '';
}
