type Point = { x: number; y: number };
type Rect = Point & { width: number; height: number };
const clamp = (value: number, max: number) => Math.min(Math.max(0, value), Math.max(0, max));
const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

export function placeSudari(view: { width: number; height: number }, size: { width: number; height: number },
  anchor: Point, occupied: readonly Rect[], margin = 10): Point | null {
  const width = view.width - size.width;
  const height = view.height - size.height;
  if (width < 0 || height < 0) return null;
  const safe = { x: clamp(anchor.x, width), y: clamp(anchor.y, height) };
  const xs = new Set([safe.x, 0, width]);
  const ys = new Set([safe.y, 0, height]);
  for (const rect of occupied) {
    xs.add(clamp(rect.x - size.width - margin, width));
    xs.add(clamp(rect.x + rect.width + margin, width));
    ys.add(clamp(rect.y - size.height - margin, height));
    ys.add(clamp(rect.y + rect.height + margin, height));
  }
  let best: Point | null = null;
  let distance = Infinity;
  for (const x of xs) for (const y of ys) {
    const delta = (x - safe.x) ** 2 + (y - safe.y) ** 2;
    if (delta < distance && !occupied.some(rect => overlaps({ ...size, x, y }, rect))) {
      distance = delta;
      best = { x, y };
    }
  }
  return best;
}
