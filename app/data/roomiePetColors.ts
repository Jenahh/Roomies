export const ROOMIE_COLORS = {
  blue: '#6A83E6',
  purple: '#AF98EB',
  pink: '#EF9DB9',
  green: '#79C9A0',
  yellow: '#F5CA75',
};

export type RoomieRole = 'assistant' | 'property-manager';

// Pick distinct colors once so each role looks the same across screens.
const palette = Object.values(ROOMIE_COLORS);
const [assistantColor] = palette.splice(Math.floor(Math.random() * palette.length), 1);
const roleColors: Record<RoomieRole, string> = {
  assistant: assistantColor,
  'property-manager': palette[Math.floor(Math.random() * palette.length)],
};

export function getRoomieColor(color?: string, role?: RoomieRole): string {
  if (role) return roleColors[role];
  const normalized = color?.toLowerCase();
  return Object.entries(ROOMIE_COLORS).find(([key]) => key === normalized)?.[1] ?? ROOMIE_COLORS.blue;
}
