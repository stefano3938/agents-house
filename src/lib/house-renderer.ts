import type {
  AgentProfile,
  FurnitureItem,
  HouseTheme,
  RoomZone,
} from "@/types/house";

export const LOGICAL_W = 960;
export const LOGICAL_H = 600;

export interface AgentVisualPos {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  stepPhase: number;
  facing: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
}

export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function getAgentTargetPosition(
  agent: AgentProfile,
  index: number,
  furniture: FurnitureItem[]
): { x: number; y: number } {
  const desks = furniture.filter((f) => f.kind === "desk");
  const beds = furniture.filter((f) => f.kind === "bed");
  const cabinets = furniture.filter((f) => f.kind === "cabinet");
  const sofas = furniture.filter((f) => f.kind === "sofa");

  if (agent.status === "reading_cabinet" && cabinets.length > 0) {
    const cab = cabinets[0];
    return {
      x: cab.x + cab.w / 2 + ((index % 3) - 1) * 26,
      y: cab.y + cab.h + 24,
    };
  }
  if (agent.status === "working" && desks.length > 0) {
    const desk =
      desks.find((d) => d.id === agent.preferredDeskId) ??
      desks[index % desks.length];
    return { x: desk.x + desk.w / 2, y: desk.y + desk.h + 16 };
  }
  if (agent.status === "needs_input" && sofas.length > 0) {
    const sofa = sofas[0];
    return { x: sofa.x + 36 + (index % 4) * 34, y: sofa.y + sofa.h + 20 };
  }
  if (beds.length > 0) {
    const bed =
      beds.find((b) => b.id === agent.preferredBedId) ??
      beds[index % beds.length];
    return {
      x: bed.x + bed.w / 2 + ((index % 2) * 14 - 7),
      y: bed.y + bed.h + 16,
    };
  }
  return { x: 140 + index * 70, y: 200 };
}

export function drawRoomFloor(
  ctx: CanvasRenderingContext2D,
  r: RoomZone,
  theme: HouseTheme
) {
  const isOak = theme === "oak";
  const floorColors: Record<RoomZone["kind"], string> = isOak
    ? { office: "#ede3cc", bedroom: "#efe7d6", living: "#e8dec6", hallway: "#e5e3d6" }
    : { office: "#e3e7e6", bedroom: "#e7eaec", living: "#dfe4e2", hallway: "#dadfdd" };

  ctx.fillStyle = floorColors[r.kind];
  roundRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();

  ctx.save();
  ctx.strokeStyle = isOak ? "rgba(130, 102, 62, 0.13)" : "rgba(62, 82, 84, 0.12)";
  ctx.lineWidth = 1;
  for (let py = r.y + 22; py < r.y + r.h; py += 22) {
    ctx.beginPath();
    ctx.moveTo(r.x + 2, py);
    ctx.lineTo(r.x + r.w - 2, py);
    ctx.stroke();
  }
  ctx.restore();

  if (r.kind === "living") {
    ctx.fillStyle = isOak ? "#d7c9ae" : "#cfd9d4";
    roundRect(ctx, r.x + 28, r.y + 42, Math.min(260, r.w - 60), Math.min(130, r.h - 65), 10);
    ctx.fill();
    ctx.strokeStyle = "rgba(36, 84, 66, 0.25)";
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (r.kind === "bedroom") {
    ctx.fillStyle = isOak ? "#e1d7c5" : "#d5dce0";
    roundRect(ctx, r.x + 22, r.y + 38, r.w - 44, r.h - 62, 10);
    ctx.fill();
  }

  ctx.strokeStyle = "#2b4b3d";
  ctx.lineWidth = 3;
  roundRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.stroke();

  ctx.fillStyle = "rgba(24, 55, 45, 0.86)";
  const labelW = Math.min(r.w - 16, r.name.length * 7.2 + 20);
  roundRect(ctx, r.x + 12, r.y + 10, labelW, 22, 6);
  ctx.fill();
  ctx.fillStyle = "#fffef9";
  ctx.font = "600 11px system-ui, sans-serif";
  ctx.fillText(r.name, r.x + 21, r.y + 25);
}

export function drawFurnitureItem(
  ctx: CanvasRenderingContext2D,
  item: FurnitureItem,
  opts: {
    theme: HouseTheme;
    lightsOn: boolean;
    motionPaused: boolean;
    tick: number;
    agents: AgentProfile[];
    furniture: FurnitureItem[];
    cabinetCount: number;
    wardrobeCount: number;
    isHovered: boolean;
    isSelectedEdit: boolean;
  }
) {
  const { theme, lightsOn, motionPaused, tick, agents, furniture, cabinetCount, wardrobeCount, isHovered, isSelectedEdit } = opts;
  ctx.save();
  ctx.fillStyle = "rgba(24, 55, 45, 0.14)";
  roundRect(ctx, item.x + 3, item.y + 5, item.w, item.h, 6);
  ctx.fill();

  switch (item.kind) {
    case "desk": {
      const workingHere = agents.some(
        (a) =>
          a.status === "working" &&
          (a.preferredDeskId === item.id ||
            furniture.filter((f) => f.kind === "desk")[0]?.id === item.id)
      );
      ctx.fillStyle = theme === "oak" ? "#b98952" : "#7c8d94";
      roundRect(ctx, item.x, item.y, item.w, item.h - 14, 6);
      ctx.fill();
      ctx.strokeStyle = "#4b3621";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "#22342e";
      roundRect(ctx, item.x + 28, item.y + 7, 54, 24, 3);
      ctx.fill();
      ctx.fillStyle = workingHere ? "#45d191" : "#6c857b";
      roundRect(ctx, item.x + 31, item.y + 10, 48, 17, 2);
      ctx.fill();
      if (workingHere) {
        ctx.fillStyle = "#0e3b28";
        const offset = motionPaused ? 0 : Math.floor(tick / 12) % 3;
        ctx.fillRect(item.x + 35, item.y + 13 + offset * 2, 24, 2);
        ctx.fillRect(item.x + 35, item.y + 18, 34, 2);
        ctx.fillRect(item.x + 35, item.y + 22, 18, 2);
      }
      ctx.fillStyle = "#ecefdf";
      ctx.fillRect(item.x + 38, item.y + 35, 34, 8);
      ctx.fillStyle = "#fffef9";
      ctx.beginPath();
      ctx.arc(item.x + 93, item.y + 24, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#5c3b21";
      ctx.beginPath();
      ctx.arc(item.x + 93, item.y + 24, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#245442";
      roundRect(ctx, item.x + 40, item.y + item.h - 15, 32, 14, 5);
      ctx.fill();
      break;
    }
    case "bed": {
      ctx.fillStyle = "#8a623c";
      roundRect(ctx, item.x, item.y, item.w, item.h, 7);
      ctx.fill();
      ctx.fillStyle = "#fffef9";
      roundRect(ctx, item.x + 5, item.y + 6, item.w - 10, item.h - 12, 4);
      ctx.fill();
      ctx.fillStyle = "#f1eada";
      roundRect(ctx, item.x + 10, item.y + 10, 42, 18, 5);
      ctx.fill();
      roundRect(ctx, item.x + item.w - 52, item.y + 10, 42, 18, 5);
      ctx.fill();
      ctx.fillStyle = "#3f705c";
      roundRect(ctx, item.x + 6, item.y + 32, item.w - 12, item.h - 38, 4);
      ctx.fill();
      ctx.fillStyle = "#edcb83";
      ctx.fillRect(item.x + 6, item.y + 32, item.w - 12, 6);
      break;
    }
    case "wardrobe": {
      ctx.fillStyle = "#6e4b2c";
      roundRect(ctx, item.x, item.y, item.w, item.h, 7);
      ctx.fill();
      ctx.strokeStyle = "#3d2714";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#8c6139";
      roundRect(ctx, item.x + 8, item.y + 8, item.w / 2 - 11, item.h - 16, 4);
      ctx.fill();
      roundRect(ctx, item.x + item.w / 2 + 3, item.y + 8, item.w / 2 - 11, item.h - 16, 4);
      ctx.fill();
      ctx.fillStyle = "#edcb83";
      ctx.beginPath();
      ctx.arc(item.x + item.w / 2 - 7, item.y + item.h / 2, 3.5, 0, Math.PI * 2);
      ctx.arc(item.x + item.w / 2 + 7, item.y + item.h / 2, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#18372d";
      ctx.font = "700 10px system-ui, sans-serif";
      ctx.fillText(`GUARDA-ROUPA (${wardrobeCount})`, item.x + 4, item.y - 6);
      break;
    }
    case "cabinet": {
      ctx.fillStyle = "#245442";
      roundRect(ctx, item.x, item.y, item.w, item.h, 7);
      ctx.fill();
      ctx.strokeStyle = "#163b30";
      ctx.lineWidth = 2;
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const dy = item.y + 8 + i * 24;
        ctx.fillStyle = "#346e58";
        roundRect(ctx, item.x + 9, dy, item.w - 18, 20, 3);
        ctx.fill();
        ctx.fillStyle = "#fffef9";
        ctx.fillRect(item.x + 18, dy + 4, 32, 10);
        ctx.fillStyle = "#edcb83";
        ctx.fillRect(item.x + item.w - 38, dy + 8, 18, 4);
      }
      ctx.fillStyle = "#18372d";
      ctx.font = "700 10px system-ui, sans-serif";
      ctx.fillText(`ARMÁRIO DRIVE (${cabinetCount})`, item.x + 4, item.y - 6);
      break;
    }
    case "sofa": {
      ctx.fillStyle = "#486b5c";
      roundRect(ctx, item.x, item.y, item.w, item.h, 12);
      ctx.fill();
      ctx.fillStyle = "#2d4f40";
      roundRect(ctx, item.x + 6, item.y + 4, item.w - 12, 20, 7);
      ctx.fill();
      ctx.fillStyle = "#628c79";
      const cw = (item.w - 28) / 3;
      for (let i = 0; i < 3; i++) {
        roundRect(ctx, item.x + 10 + i * (cw + 4), item.y + 27, cw, item.h - 36, 6);
        ctx.fill();
      }
      ctx.fillStyle = "#edcb83";
      roundRect(ctx, item.x + 16, item.y + 22, 22, 18, 5);
      ctx.fill();
      break;
    }
    case "coffee": {
      ctx.fillStyle = "#8a623c";
      roundRect(ctx, item.x, item.y, item.w, item.h, 6);
      ctx.fill();
      ctx.fillStyle = "#303b37";
      roundRect(ctx, item.x + 10, item.y + 8, 30, 34, 4);
      ctx.fill();
      ctx.fillStyle = "#edcb83";
      ctx.fillRect(item.x + 16, item.y + 14, 18, 6);
      ctx.fillStyle = "#fffef9";
      ctx.beginPath();
      ctx.arc(item.x + 60, item.y + 20, 7, 0, Math.PI * 2);
      ctx.arc(item.x + 60, item.y + 40, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#5c3b21";
      ctx.beginPath();
      ctx.arc(item.x + 60, item.y + 20, 4.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "plant": {
      ctx.fillStyle = "#a35b3a";
      ctx.beginPath();
      ctx.arc(item.x + item.w / 2, item.y + item.h / 2 + 6, 16, 0, Math.PI * 2);
      ctx.fill();
      const leaves = [[-11, -7], [11, -7], [0, -14], [-12, 7], [12, 7], [0, 3]];
      ctx.fillStyle = "#3b7a57";
      for (const [lx, ly] of leaves) {
        ctx.beginPath();
        ctx.ellipse(item.x + item.w / 2 + lx, item.y + item.h / 2 + ly, 10, 6, lx * 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case "whiteboard": {
      ctx.fillStyle = "#fffef9";
      roundRect(ctx, item.x, item.y, item.w, item.h, 5);
      ctx.fill();
      ctx.strokeStyle = "#245442";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = "#edcb83";
      ctx.fillRect(item.x + 10, item.y + 10, 22, 16);
      ctx.fillStyle = "#a8d0ef";
      ctx.fillRect(item.x + 38, item.y + 10, 22, 16);
      ctx.fillStyle = "#c9e2d2";
      ctx.fillRect(item.x + 66, item.y + 10, 22, 16);
      break;
    }
    case "bookshelf": {
      ctx.fillStyle = "#7a5330";
      roundRect(ctx, item.x, item.y, item.w, item.h, 5);
      ctx.fill();
      const bookColors = ["#245442", "#edcb83", "#8d4336", "#2e5f8a", "#6b4c8c"];
      for (let row = 0; row < 3; row++) {
        const ry = item.y + 10 + row * 24;
        for (let b = 0; b < 5; b++) {
          ctx.fillStyle = bookColors[(row + b) % bookColors.length];
          ctx.fillRect(item.x + 8 + b * 12, ry, 9, 18);
        }
      }
      break;
    }
    case "lamp": {
      ctx.fillStyle = lightsOn ? "#f7de94" : "#8b8e85";
      ctx.beginPath();
      ctx.arc(item.x + item.w / 2, item.y + item.h / 2, item.w / 2 - 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#a16c24";
      ctx.lineWidth = 2;
      ctx.stroke();
      if (lightsOn) {
        ctx.fillStyle = "rgba(237, 203, 131, 0.28)";
        ctx.beginPath();
        ctx.arc(item.x + item.w / 2, item.y + item.h / 2, item.w * 0.95, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case "cat_bed": {
      ctx.fillStyle = "#d9c4a3";
      ctx.beginPath();
      ctx.ellipse(item.x + 26, item.y + 24, 24, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#d97a38";
      ctx.beginPath();
      ctx.ellipse(item.x + 26, item.y + 24, 14, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(item.x + 15, item.y + 18);
      ctx.lineTo(item.x + 13, item.y + 9);
      ctx.lineTo(item.x + 22, item.y + 14);
      ctx.moveTo(item.x + 30, item.y + 14);
      ctx.lineTo(item.x + 37, item.y + 9);
      ctx.lineTo(item.x + 36, item.y + 18);
      ctx.fill();
      ctx.fillStyle = "#18372d";
      ctx.fillRect(item.x + 20, item.y + 21, 2.5, 2.5);
      ctx.fillRect(item.x + 28, item.y + 21, 2.5, 2.5);
      break;
    }
  }

  if (isHovered || isSelectedEdit) {
    ctx.strokeStyle = isSelectedEdit ? "#a63228" : "#a16c24";
    ctx.lineWidth = 2.5;
    roundRect(ctx, item.x - 3, item.y - 3, item.w + 6, item.h + 6, 8);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawAgentSprite(
  ctx: CanvasRenderingContext2D,
  agent: AgentProfile,
  pos: AgentVisualPos,
  opts: { motionPaused: boolean; tick: number; isSelected: boolean; isHovered: boolean }
) {
  const { motionPaused, tick, isSelected, isHovered } = opts;
  const dx = pos.targetX - pos.x;
  const dy = pos.targetY - pos.y;
  const dist = Math.hypot(dx, dy);

  let walking = false;
  if (!motionPaused && dist > 1.8) {
    const speed = 2.4;
    pos.x += (dx / dist) * Math.min(speed, dist);
    pos.y += (dy / dist) * Math.min(speed, dist);
    pos.stepPhase += 0.22;
    pos.facing = dx >= 0 ? 1 : -1;
    walking = true;
  } else if (motionPaused) {
    pos.x = pos.targetX;
    pos.y = pos.targetY;
  }

  const bob = motionPaused
    ? 0
    : walking
      ? Math.abs(Math.sin(pos.stepPhase)) * -4
      : Math.sin(tick * 0.06 + pos.stepPhase) * 1.4;

  ctx.save();
  ctx.translate(pos.x, pos.y);

  if (agent.status === "needs_input") {
    const pulse = motionPaused ? 26 : 24 + Math.sin(tick * 0.12) * 4;
    ctx.fillStyle = "rgba(237, 203, 131, 0.45)";
    ctx.beginPath();
    ctx.arc(0, 0, pulse, 0, Math.PI * 2);
    ctx.fill();
  }

  if (isSelected || isHovered) {
    ctx.strokeStyle = isSelected ? "#a16c24" : "#245442";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 12, 18, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(24, 55, 45, 0.2)";
  ctx.beginPath();
  ctx.ellipse(0, 12, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  const footOffset = walking ? Math.sin(pos.stepPhase) * 3 : 0;
  ctx.fillStyle = "#1d2c26";
  ctx.fillRect(-7, 7 + footOffset, 5, 5);
  ctx.fillRect(2, 7 - footOffset, 5, 5);

  ctx.fillStyle = agent.avatar.shirt;
  roundRect(ctx, -11, -8 + bob, 22, 18, 6);
  ctx.fill();
  ctx.fillStyle = agent.avatar.accent;
  ctx.fillRect(-4, -8 + bob, 8, 5);

  ctx.fillStyle = agent.avatar.skin;
  ctx.beginPath();
  ctx.arc(0, -16 + bob, 10, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = agent.avatar.hair;
  ctx.beginPath();
  ctx.arc(0, -18 + bob, 10.2, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-10, -20 + bob, 20, 4);

  ctx.fillStyle = "#18372d";
  ctx.fillRect(-4, -16 + bob, 2.3, 2.5);
  ctx.fillRect(2, -16 + bob, 2.3, 2.5);

  const statusColor =
    agent.status === "working" || agent.status === "reading_cabinet"
      ? "#245442"
      : agent.status === "needs_input"
        ? "#b07419"
        : agent.status === "error"
          ? "#a63228"
          : "#6b7d70";

  ctx.font = "700 11px system-ui, sans-serif";
  const textW = ctx.measureText(agent.name).width;
  const pillW = textW + 22;
  ctx.fillStyle = "rgba(255, 254, 249, 0.94)";
  roundRect(ctx, -pillW / 2, 17, pillW, 19, 9);
  ctx.fill();
  ctx.strokeStyle = isSelected ? "#a16c24" : "#cfd6c7";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = statusColor;
  ctx.beginPath();
  ctx.arc(-pillW / 2 + 9, 26.5, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#18372d";
  ctx.fillText(agent.name, -pillW / 2 + 16, 30);

  if (agent.status === "working" || agent.status === "reading_cabinet") {
    const bubble =
      agent.status === "reading_cabinet"
        ? "Lendo Armário..."
        : motionPaused
          ? "Trabalhando"
          : `Trabalhando${".".repeat((Math.floor(tick / 18) % 3) + 1)}`;
    ctx.font = "600 10px system-ui, sans-serif";
    const bw = ctx.measureText(bubble).width + 14;
    ctx.fillStyle = "#245442";
    roundRect(ctx, -bw / 2, -46 + bob, bw, 18, 6);
    ctx.fill();
    ctx.fillStyle = "#fffef9";
    ctx.fillText(bubble, -bw / 2 + 7, -34 + bob);
  } else if (agent.status === "needs_input") {
    ctx.fillStyle = "#b07419";
    roundRect(ctx, -44, -46 + bob, 88, 18, 6);
    ctx.fill();
    ctx.fillStyle = "#fffef9";
    ctx.font = "700 10px system-ui, sans-serif";
    ctx.fillText("Precisa de você!", -37, -34 + bob);
  } else if (agent.status === "idle" && !walking) {
    const zOff = motionPaused ? 0 : Math.sin(tick * 0.05) * 3;
    ctx.fillStyle = "rgba(82, 99, 87, 0.85)";
    ctx.font = "700 10px system-ui, sans-serif";
    ctx.fillText("z z", 12, -26 + zOff);
  }

  ctx.restore();
}
