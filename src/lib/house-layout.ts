import type { AgentProfile, FurnitureItem } from "@/types/house";

export type Point = { x: number; y: number };
export type Destination = Point & { seat?: string; manual?: boolean };

export function arrangeFurniture(items: FurnitureItem[], count: number): FurnitureItem[] {
  const full = count > 4;
  const fixed = items.filter((item) => item.kind !== "bed" && item.kind !== "desk");
  const desks = items.filter((item) => item.kind === "desk");
  const bed = items.find((item) => item.kind === "bed");
  if (!bed || !desks.length) return items;
  const beds = Array.from({ length: full ? 8 : 4 }, (_, i) => ({
    ...bed, id: `furn-bed-${i + 1}`, label: `Cama ${i + 1}`,
    x: full ? 630 + (i % 4) * 70 : 660 + (i % 2) * 136,
    y: 156 + Math.floor(i / (full ? 4 : 2)) * 98,
    w: full ? 56 : 70, h: 62,
  }));
  const stations = full ? Array.from({ length: 8 }, (_, i) => ({
    ...desks[0], id: `furn-desk-${i + 1}`, label: `Mesa ${i + 1}`,
    x: 71 + (i % 4) * 132, y: 150 + Math.floor(i / 4) * 104,
  })) : desks.map((desk) => ({ ...desk, y: desk.y - 6 }));
  return [...stations, ...beds, ...fixed];
}

export function assignPlaces(agents: AgentProfile[], items: FurnitureItem[]) {
  const places = new Map<string, Destination>();
  const taken = new Set<string>();
  let readers = 0;
  let waiting = 0;
  const crowded = agents.filter((a) => a.status === "needs_input").length > 6;
  const lounge = [
    { x: 124, y: crowded ? 510 : 464 }, { x: 208, y: crowded ? 510 : 464 },
    { x: 305, y: 515 }, { x: 502, y: 507 },
    { x: 311, y: 408 }, { x: 498, y: 405 },
    { x: 121, y: 423 }, { x: 208, y: 423 },
  ];
  for (const agent of agents) {
    if (agent.status === "reading_cabinet") {
      const index = readers++;
      places.set(agent.id, index < 4
        ? { x: [766, 678, 854, 590][index], y: 516 }
        : lounge[waiting++]);
    } else if (agent.status === "needs_input") {
      places.set(agent.id, lounge[waiting++]);
    } else {
      const work = agent.status === "working";
      const preferred = work ? agent.preferredDeskId : agent.preferredBedId;
      const available = items.filter((item) => item.kind === (work ? "desk" : "bed") && !taken.has(item.id));
      const seat = available.find((item) => item.id === preferred) ?? available[0];
      if (!seat) continue;
      taken.add(seat.id);
      places.set(agent.id, {
        x: seat.x + seat.w / 2, y: seat.y + (work ? seat.h + 2 : 28), seat: seat.id,
      });
    }
  }
  return places;
}

export function freeFloor(p: Point, items: FurnitureItem[], occupied: Point[]) {
  if (p.x < 68 || p.x > 890 || p.y < 160 || p.y > 514) return false;
  return !items.some((f) => p.x > f.x - 17 && p.x < f.x + f.w + 17 &&
    p.y > f.y - 8 && p.y < f.y + f.h + 14) &&
    !occupied.some((other) => Math.abs(other.x - p.x) < 78 && Math.abs(other.y - p.y) < 76);
}

// Route through the walkable grid, allowing entry and exit at a seat.
export function walkingRoute(from: Point, to: Point, items: FurnitureItem[]): Point[] {
  const nodes = new Map<number, Point>();
  const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  let start = -1;
  let goal = -1;
  for (let y = 150; y <= 522; y += 12) {
    for (let x = 60; x <= 900; x += 12) {
      if (items.some((f) => x > f.x - 8 && x < f.x + f.w + 8 &&
        y > f.y - 3 && y < f.y + f.h + 6)) continue;
      const p = { x, y };
      const id = y * 1000 + x;
      nodes.set(id, p);
      if (start < 0 || distance(p, from) < distance(nodes.get(start)!, from)) start = id;
      if (goal < 0 || distance(p, to) < distance(nodes.get(goal)!, to)) goal = id;
    }
  }
  const queue = [start];
  const previous = new Map([[start, -1]]);
  for (let i = 0; i < queue.length && !previous.has(goal); i++) {
    const id = queue[i];
    for (const offset of [12, -12, 12000, -12000]) {
      const next = id + offset;
      if (!nodes.has(next) || previous.has(next)) continue;
      previous.set(next, id);
      queue.push(next);
    }
  }
  if (start < 0 || !previous.has(goal)) return [to];
  const path = [to];
  let direction = 0;
  for (let id = goal; id !== -1; id = previous.get(id)!) {
    const delta = id - previous.get(id)!;
    if (delta !== direction || id === start) path.push(nodes.get(id)!);
    direction = delta;
  }
  return path.reverse();
}
