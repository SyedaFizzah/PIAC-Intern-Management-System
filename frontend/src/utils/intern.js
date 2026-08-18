// Small presentation helpers shared across the dashboard UI.

export function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// Deterministic-ish color pick for the avatar fallback ring, based on name.
const RING_COLORS = [
  "bg-pia-green/10 text-pia-green",
  "bg-pia-gold/15 text-pia-goldLight",
  "bg-pia-greenLight/10 text-pia-greenLight",
  "bg-amber-100 text-amber-700",
  "bg-emerald-100 text-emerald-700",
];

export function getAvatarColor(name = "") {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return RING_COLORS[hash % RING_COLORS.length];
}

// Status derived from valid_until vs today: expired / expiring soon / active.
export function getInternStatus(validUntil) {
  if (!validUntil) return { label: "Unknown", tone: "neutral" };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = new Date(validUntil);
  const diffDays = Math.ceil((end - today) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return { label: "Expired", tone: "expired" };
  if (diffDays <= 14) return { label: "Expiring soon", tone: "warning" };
  return { label: "Active", tone: "active" };
}
