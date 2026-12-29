import type { AgentProfile, AnimalAvatarId, FurnitureItem } from "@/types/house";

export const LOGICAL_W = 960;
export const LOGICAL_H = 600;

export interface AgentVisualPos {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  stepPhase: number;
}

export interface PixelSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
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
      x: cab.x + cab.w / 2 + ((index % 3) - 1) * 24,
      y: cab.y + cab.h + 28,
    };
  }
  if (agent.status === "working" && desks.length > 0) {
    const desk =
      desks.find((d) => d.id === agent.preferredDeskId) ??
      desks[index % desks.length];
    return { x: desk.x + desk.w / 2, y: desk.y + 14 };
  }
  if (agent.status === "needs_input" && sofas.length > 0) {
    const sofa = sofas[0];
    return { x: sofa.x + 40 + (index % 4) * 34, y: sofa.y + sofa.h + 26 };
  }
  if (beds.length > 0) {
    const bed =
      beds.find((b) => b.id === agent.preferredBedId) ??
      beds[index % beds.length];
    return {
      x: bed.x + bed.w / 2,
      y: bed.y + bed.h / 2 + 2,
    };
  }
  return { x: 160 + index * 70, y: 240 };
}

function pxRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  stroke?: string,
  lineWidth = 2
) {
  ctx.fillStyle = fill;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.strokeRect(
      Math.round(x) + 0.5,
      Math.round(y) + 0.5,
      Math.round(w) - 1,
      Math.round(h) - 1
    );
  }
}

export function drawHouseBackdrop(
  ctx: CanvasRenderingContext2D,
  houseName: string,
  tick: number,
  motionPaused: boolean
) {
  // Outer architectural charcoal matte frame (reminiscent of agent-office studio frame)
  pxRect(ctx, 0, 0, LOGICAL_W, LOGICAL_H, "#1f1b1b");

  // Red shingled architectural roof header bar across the top of the house
  pxRect(ctx, 20, 12, LOGICAL_W - 40, 32, "#c4252d", "#181414", 2);
  ctx.fillStyle = "#991a21";
  for (let rx = 24; rx < LOGICAL_W - 28; rx += 28) {
    ctx.fillRect(rx, 14, 14, 12);
    ctx.fillRect(rx + 14, 28, 14, 12);
  }
  // Brick Chimney cap on upper right
  pxRect(ctx, 816, 4, 58, 36, "#423737", "#181414", 2);
  pxRect(ctx, 810, 4, 70, 10, "#c4252d", "#181414", 2);

  // Interior Back Plaster Wall (y: 44..122)
  pxRect(ctx, 28, 44, LOGICAL_W - 56, 78, "#efeae4", "#241f1f", 2);
  // Subtle plaster masonry speckles
  ctx.fillStyle = "#e3dcd4";
  for (let wx = 44; wx < LOGICAL_W - 44; wx += 48) {
    ctx.fillRect(wx, 54, 10, 3);
    ctx.fillRect(wx + 22, 82, 8, 3);
  }
  // Dark wall baseboard
  pxRect(ctx, 28, 114, LOGICAL_W - 56, 8, "#5c4d49");

  // Entrance Door (left wall, inspired by agent-office studio-office.png)
  pxRect(ctx, 52, 54, 42, 68, "#5c3f2e", "#1c1818", 2);
  pxRect(ctx, 58, 60, 30, 24, "#8a6246", "#2a1e17", 1.5);
  pxRect(ctx, 58, 90, 30, 24, "#755139", "#2a1e17", 1.5);
  pxRect(ctx, 82, 87, 5, 5, "#e6c678");

  // Pixel Wall Clock
  pxRect(ctx, 118, 62, 24, 24, "#ffffff", "#1c1818", 2);
  ctx.fillStyle = "#1c1818";
  ctx.fillRect(129, 67, 2, 8);
  ctx.fillStyle = "#c4252d";
  const handX = motionPaused ? 6 : Math.round(Math.cos(tick * 0.02) * 5);
  ctx.fillRect(130, 73, Math.max(2, Math.abs(handX)), 2);

  // Two Framed Daylight Windows
  for (const wx of [224, 624]) {
    pxRect(ctx, wx, 56, 112, 46, "#b8d4e0", "#241f1f", 2);
    pxRect(ctx, wx + 4, 60, 48, 38, "#d4e8f0");
    pxRect(ctx, wx + 58, 60, 50, 38, "#cce2ec");
    // Crisp window sill & mullions
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(wx + 12, 66, 8, 22);
    ctx.fillRect(wx + 66, 66, 8, 22);
    pxRect(ctx, wx - 4, 100, 120, 6, "#d9d0c7", "#241f1f", 1.5);
  }

  // Central Architectural Wall Plaque ("AGENTS HOUSE")
  pxRect(ctx, 354, 56, 252, 46, "#1f1b1b", "#c4252d", 2);
  pxRect(ctx, 360, 62, 240, 34, "#292323");
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 13px monospace";
  const rawName = (houseName || "AGENTS HOUSE").toUpperCase(); const plaque = rawName.length <= 24 ? rawName : "AGENTS HOUSE";
  const pw = ctx.measureText(plaque).width;
  ctx.fillText(plaque, 480 - pw / 2, 83);

  // Light switch plate on right wall
  pxRect(ctx, 886, 74, 14, 20, "#f7f4f2", "#595050", 1.5);
  pxRect(ctx, 891, 80, 4, 8, "#c4252d");

  // Rich Textured Horizontal Wood Plank Floor (y: 122..576) — signature pixel-art warmth
  const floorX = 28;
  const floorY = 122;
  const floorW = LOGICAL_W - 56;
  const floorH = LOGICAL_H - 146;
  const plankH = 18;
  const plankTones = ["#9e764f", "#926c47", "#a57d55", "#8c6744"];

  for (let row = 0; row * plankH < floorH; row++) {
    const py = floorY + row * plankH;
    const h = Math.min(plankH, floorY + floorH - py);
    ctx.fillStyle = plankTones[row % plankTones.length];
    ctx.fillRect(floorX, py, floorW, h);

    // Subtle horizontal plank seam
    ctx.fillStyle = "#694c31";
    ctx.fillRect(floorX, py + h - 2, floorW, 2);

    // Vertical staggered plank joints
    const offset = (row * 67) % 120;
    for (let jx = floorX + offset; jx < floorX + floorW; jx += 120) {
      ctx.fillStyle = "#694c31";
      ctx.fillRect(jx, py, 2, h);
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fillRect(jx + 2, py + 2, 18, 2);
    }
  }

  // Crisp interior floor border
  ctx.strokeStyle = "#181414";
  ctx.lineWidth = 3;
  ctx.strokeRect(floorX, floorY, floorW, floorH);

  // Four Harmonious Area Rugs (defining house rooms without harsh boxes)
  // 1. Work Studio Rug (charcoal-slate with crimson pinstripe)
  pxRect(ctx, 64, 142, 514, 200, "#464d54", "#23262a", 2);
  ctx.strokeStyle = "rgba(196, 37, 45, 0.55)";
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 150, 498, 184);

  // 2. Bedroom Rug (warm linen with red woven border)
  pxRect(ctx, 616, 142, 296, 200, "#dfd7cf", "#695d56", 2);
  ctx.strokeStyle = "#c4252d";
  ctx.lineWidth = 2;
  ctx.strokeRect(624, 150, 280, 184);

  // 3. Living Room Rug (deep slate with warm border)
  pxRect(ctx, 64, 384, 340, 158, "#3c434a", "#1e2124", 2);
  ctx.strokeStyle = "#d9cfc7";
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 392, 324, 142);

  // 4. Wardrobe & Drive Archive Runner (crimson-accented hall rug)
  pxRect(ctx, 550, 382, 364, 160, "#852228", "#2b1214", 2);
  ctx.strokeStyle = "#f2e6e6";
  ctx.lineWidth = 2;
  ctx.strokeRect(558, 390, 348, 144);

  // Subtle architectural zone captions
  const labels = [
    { text: "ESTÚDIO DE TRABALHO", x: 76, y: 137 },
    { text: "DORMITÓRIO", x: 626, y: 137 },
    { text: "SALA DE ESTAR", x: 76, y: 378 },
    { text: "GUARDA-ROUPA E ARMÁRIO DRIVE", x: 560, y: 376 },
  ];
  ctx.font = "700 10px monospace";
  for (const lb of labels) {
    const tw = ctx.measureText(lb.text).width + 12;
    pxRect(ctx, lb.x, lb.y - 12, tw, 15, "#1f1b1b");
    ctx.fillStyle = "#ffffff";
    ctx.fillText(lb.text, lb.x + 6, lb.y - 1);
  }
}

export function drawStudioFurniture(
  ctx: CanvasRenderingContext2D,
  item: FurnitureItem,
  opts: {
    motionPaused: boolean;
    tick: number;
    agents: AgentProfile[];
    furniture: FurnitureItem[];
    cabinetCount: number;
    wardrobeCount: number;
    isHovered: boolean;
  }
) {
  const { motionPaused, tick, agents, furniture, cabinetCount, wardrobeCount, isHovered } = opts;

  ctx.save();
  // Crisp pixel ground shadow
  ctx.fillStyle = "rgba(18, 14, 14, 0.34)";
  ctx.fillRect(item.x + 4, item.y + 6, item.w, item.h);

  switch (item.kind) {
    case "desk": {
      const workingHere = agents.some(
        (a) =>
          a.status === "working" &&
          (a.preferredDeskId === item.id ||
            furniture.filter((f) => f.kind === "desk")[0]?.id === item.id)
      );
      // Wooden pixel desk body
      pxRect(ctx, item.x, item.y + 18, item.w, item.h - 18, "#754c2c", "#1a1412", 2);
      pxRect(ctx, item.x + 2, item.y + 20, item.w - 4, 8, "#96643c");
      // Desk legs/front panel
      pxRect(ctx, item.x + 6, item.y + 44, item.w - 12, 14, "#54351e");
      // Monitor on right side (just like agent-office desks!)
      pxRect(ctx, item.x + 64, item.y + 2, 34, 26, "#262323", "#121010", 2);
      pxRect(
        ctx,
        item.x + 68,
        item.y + 6,
        26,
        18,
        workingHere ? "#2b4d3e" : "#3a3f42"
      );
      // Monitor code lines
      if (workingHere) {
        const shift = motionPaused ? 0 : Math.floor(tick / 14) % 3;
        ctx.fillStyle = "#76e8a6";
        ctx.fillRect(item.x + 71, item.y + 9 + shift * 2, 16, 2);
        ctx.fillStyle = "#f2797f";
        ctx.fillRect(item.x + 71, item.y + 15, 19, 2);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(item.x + 71, item.y + 20, 12, 2);
      } else {
        ctx.fillStyle = "#5b6369";
        ctx.fillRect(item.x + 71, item.y + 11, 14, 2);
        ctx.fillRect(item.x + 71, item.y + 16, 10, 2);
      }
      // Small desk succulent on left corner
      pxRect(ctx, item.x + 8, item.y + 12, 12, 10, "#b85537", "#1a1412", 1.5);
      pxRect(ctx, item.x + 6, item.y + 5, 16, 8, "#478a52", "#1a1412", 1.5);
      // Keyboard
      pxRect(ctx, item.x + 28, item.y + 28, 30, 8, "#dad4ce", "#1a1412", 1.5);
      break;
    }

    case "bed": {
      // Dark wood frame
      pxRect(ctx, item.x, item.y, item.w, item.h, "#593822", "#1a1412", 2);
      // Crisp white mattress
      pxRect(ctx, item.x + 5, item.y + 6, item.w - 10, item.h - 12, "#ffffff", "#262020", 1.5);
      // Pillows
      pxRect(ctx, item.x + 10, item.y + 10, 38, 16, "#f7f4f2", "#877c7c", 1.5);
      pxRect(ctx, item.x + item.w - 48, item.y + 10, 38, 16, "#f7f4f2", "#877c7c", 1.5);
      // Signature Crimson-and-White Quilt
      pxRect(ctx, item.x + 6, item.y + 30, item.w - 12, item.h - 36, "#c4252d", "#751117", 1.5);
      // Crisp white quilt fold stripe
      pxRect(ctx, item.x + 6, item.y + 30, item.w - 12, 7, "#ffffff");
      ctx.fillStyle = "#991a21";
      ctx.fillRect(item.x + 12, item.y + 44, item.w - 24, 4);
      ctx.fillRect(item.x + 12, item.y + 54, item.w - 24, 4);
      break;
    }

    case "wardrobe": {
      // Carved Mahogany Wardrobe
      pxRect(ctx, item.x, item.y, item.w, item.h, "#5c3923", "#181414", 2);
      pxRect(ctx, item.x + 4, item.y + 4, item.w - 8, 8, "#7d5034");
      // Double doors
      pxRect(ctx, item.x + 8, item.y + 16, item.w / 2 - 11, item.h - 28, "#75492d", "#24170f", 2);
      pxRect(ctx, item.x + item.w / 2 + 3, item.y + 16, item.w / 2 - 11, item.h - 28, "#75492d", "#24170f", 2);
      // Door moldings & crimson/brass handles
      pxRect(ctx, item.x + 14, item.y + 22, item.w / 2 - 23, item.h - 40, "#875738");
      pxRect(ctx, item.x + item.w / 2 + 9, item.y + 22, item.w / 2 - 23, item.h - 40, "#875738");
      pxRect(ctx, item.x + item.w / 2 - 8, item.y + 46, 4, 10, "#e8c468");
      pxRect(ctx, item.x + item.w / 2 + 4, item.y + 46, 4, 10, "#e8c468");
      // Crisp dark nameplate
      pxRect(ctx, item.x, item.y + item.h + 4, item.w, 18, "#1a1616");
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 10px monospace";
      ctx.fillText(`GUARDA-ROUPA (${wardrobeCount})`, item.x + 8, item.y + item.h + 16);
      break;
    }

    case "cabinet": {
      // Signature Red & White Drive Cabinet
      pxRect(ctx, item.x, item.y, item.w, item.h, "#ffffff", "#181414", 2);
      pxRect(ctx, item.x, item.y, item.w, 12, "#c4252d", "#181414", 2);
      for (let i = 0; i < 3; i++) {
        const dy = item.y + 16 + i * 24;
        pxRect(ctx, item.x + 8, dy, item.w - 16, 20, "#f5f1ee", "#423a3a", 1.5);
        // Red index tag + dark handle
        pxRect(ctx, item.x + 14, dy + 5, 22, 8, i === 0 ? "#c4252d" : "#262121");
        pxRect(ctx, item.x + item.w - 34, dy + 7, 16, 5, "#1a1616");
      }
      pxRect(ctx, item.x, item.y + item.h + 4, item.w, 18, "#c4252d");
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 10px monospace";
      ctx.fillText(`ARMÁRIO DRIVE (${cabinetCount})`, item.x + 6, item.y + item.h + 16);
      break;
    }

    case "sofa": {
      // Plush Charcoal Pixel Sofa with Red Cushion
      pxRect(ctx, item.x, item.y, item.w, item.h, "#2b3036", "#141618", 2);
      pxRect(ctx, item.x + 8, item.y + 6, item.w - 16, 20, "#3b424a", "#141618", 1.5);
      const cw = (item.w - 28) / 3;
      for (let i = 0; i < 3; i++) {
        pxRect(ctx, item.x + 10 + i * (cw + 4), item.y + 28, cw, item.h - 36, "#49525c", "#1c2024", 1.5);
      }
      // Red Accent Pillow & White Cushion
      pxRect(ctx, item.x + 16, item.y + 22, 22, 18, "#c4252d", "#181414", 1.5);
      pxRect(ctx, item.x + item.w - 38, item.y + 24, 18, 16, "#f7f4f2", "#181414", 1.5);
      break;
    }

    case "coffee": {
      // Pixel Espresso Cart
      pxRect(ctx, item.x, item.y, item.w, item.h, "#69452a", "#1a1412", 2);
      pxRect(ctx, item.x + 10, item.y + 8, 28, 32, "#242020", "#121010", 2);
      pxRect(ctx, item.x + 14, item.y + 12, 20, 10, "#c4252d");
      // Porcelain Mugs
      pxRect(ctx, item.x + 52, item.y + 14, 14, 12, "#ffffff", "#1a1412", 1.5);
      pxRect(ctx, item.x + 55, item.y + 17, 8, 6, "#54341c");
      pxRect(ctx, item.x + 52, item.y + 34, 14, 12, "#ffffff", "#1a1412", 1.5);
      pxRect(ctx, item.x + 55, item.y + 37, 8, 6, "#54341c");
      break;
    }

    case "plant": {
      // Crisp Pixel Potted Monstera (echoing agent-office corner plant)
      pxRect(ctx, item.x + 10, item.y + 30, 28, 24, "#ffffff", "#181414", 2);
      pxRect(ctx, item.x + 10, item.y + 30, 28, 6, "#c4252d");
      const clusters = [
        [8, 10, 18, 14],
        [22, 6, 18, 14],
        [14, 18, 20, 14],
        [4, 20, 14, 12],
        [28, 18, 14, 12],
      ];
      for (const [lx, ly, lw, lh] of clusters) {
        pxRect(ctx, item.x + lx, item.y + ly, lw, lh, "#2f7545", "#14261a", 1.5);
      }
      ctx.fillStyle = "#54a86c";
      ctx.fillRect(item.x + 14, item.y + 12, 8, 4);
      ctx.fillRect(item.x + 26, item.y + 10, 8, 4);
      break;
    }

    case "bookshelf": {
      pxRect(ctx, item.x, item.y, item.w, item.h, "#634027", "#181414", 2);
      const spines = ["#c4252d", "#ffffff", "#2f5f78", "#d99f38", "#3a6e4c"];
      for (let row = 0; row < 3; row++) {
        const ry = item.y + 10 + row * 26;
        pxRect(ctx, item.x + 6, ry + 18, item.w - 12, 4, "#3d2515");
        for (let b = 0; b < 5; b++) {
          pxRect(ctx, item.x + 8 + b * 10, ry, 8, 18, spines[(row + b) % spines.length], "#181414", 1);
        }
      }
      break;
    }

    case "cat_bed": {
      // Pixel Ginger Cat (Pipoca) on white-red cushion
      pxRect(ctx, item.x + 2, item.y + 10, 50, 32, "#f7f4f2", "#181414", 2);
      pxRect(ctx, item.x + 6, item.y + 14, 42, 24, "#f5dedf");
      // Cat body & ears
      pxRect(ctx, item.x + 14, item.y + 16, 26, 18, "#d97a32", "#181414", 2);
      pxRect(ctx, item.x + 14, item.y + 10, 7, 7, "#d97a32", "#181414", 1.5);
      pxRect(ctx, item.x + 33, item.y + 10, 7, 7, "#d97a32", "#181414", 1.5);
      const blink = !motionPaused && tick % 180 > 170;
      ctx.fillStyle = "#181414";
      ctx.fillRect(item.x + 20, item.y + 22, 3, blink ? 1 : 3);
      ctx.fillRect(item.x + 31, item.y + 22, 3, blink ? 1 : 3);
      break;
    }
  }

  if (isHovered) {
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.strokeRect(item.x - 3, item.y - 3, item.w + 6, item.h + 6);
  }
  ctx.restore();
}

export function drawIllustratedAgentOnFloor(
  ctx: CanvasRenderingContext2D,
  agent: AgentProfile,
  pos: AgentVisualPos,
  imageCache: Map<AnimalAvatarId, HTMLImageElement>,
  opts: { motionPaused: boolean; tick: number; isSelected: boolean; isHovered: boolean }
) {
  const { motionPaused, tick, isSelected, isHovered } = opts;
  const dx = pos.targetX - pos.x;
  const dy = pos.targetY - pos.y;
  const dist = Math.hypot(dx, dy);

  let walking = false;
  if (!motionPaused && dist > 1.6) {
    const speed = 2.6;
    pos.x += (dx / dist) * Math.min(speed, dist);
    pos.y += (dy / dist) * Math.min(speed, dist);
    pos.stepPhase += 0.24;
    walking = true;
  } else if (motionPaused) {
    pos.x = pos.targetX;
    pos.y = pos.targetY;
  }

  const bob = motionPaused
    ? 0
    : walking
      ? Math.abs(Math.sin(pos.stepPhase)) * -5
      : Math.sin(tick * 0.06 + pos.stepPhase) * 1.5;

  ctx.save();
  ctx.translate(Math.round(pos.x), Math.round(pos.y));

  // Ground shadow
  ctx.fillStyle = "rgba(18, 14, 14, 0.35)";
  ctx.fillRect(-19, 10, 38, 8);

  // Crisp square architectural frame holding the Illustrated Animal Avatar!
  const size = 44;
  const topY = -30 + Math.round(bob);
  const borderCol =
    isSelected || isHovered
      ? "#c4252d"
      : agent.status === "working"
        ? "#c4252d"
        : "#1a1616";

  pxRect(ctx, -size / 2 - 2, topY - 2, size + 4, size + 4, "#ffffff", borderCol, 2.5);

  const img = imageCache.get(agent.animalId);
  if (img && img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, -size / 2, topY, size, size);
  } else {
    pxRect(ctx, -size / 2, topY, size, size, "#faf1f1");
  }

  // Pixel Alert "!" Bubble when awaiting human input (direct homage to agent-office!)
  if (agent.status === "needs_input") {
    const bounce = motionPaused ? 0 : Math.round(Math.sin(tick * 0.14) * 3);
    pxRect(ctx, 14, topY - 22 + bounce, 18, 18, "#f5dedf", "#c4252d", 2);
    ctx.fillStyle = "#c4252d";
    ctx.fillRect(22, topY - 18 + bounce, 2, 7);
    ctx.fillRect(22, topY - 9 + bounce, 2, 2);
  } else if (agent.status === "working" || agent.status === "reading_cabinet") {
    const dots = motionPaused ? "..." : ".".repeat((Math.floor(tick / 16) % 3) + 1);
    pxRect(ctx, 12, topY - 18, 24, 15, "#c4252d", "#181414", 1.5);
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 10px monospace";
    ctx.fillText(dots, 16, topY - 7);
  }

  // Crisp Dark Studio Nameplate beneath agent (exact visual rhythm of agent-office!)
  const statusLabel =
    agent.status === "reading_cabinet"
      ? "Lendo Armário"
      : agent.status === "working"
        ? "Trabalhando"
        : agent.status === "needs_input"
          ? "Aguardando"
          : agent.status === "error"
            ? "Erro"
            : "Descansando";

  const statusColor =
    agent.status === "working" || agent.status === "reading_cabinet"
      ? "#76e8a6"
      : agent.status === "needs_input"
        ? "#f5b064"
        : agent.status === "error"
          ? "#f2797f"
          : "#bfb6b4";

  ctx.font = "700 10.5px system-ui, sans-serif";
  const nameW = ctx.measureText(agent.name).width;
  ctx.font = "600 9.5px monospace";
  const stW = ctx.measureText(statusLabel).width;
  const cardW = Math.max(76, Math.max(nameW, stW) + 18);

  pxRect(
    ctx,
    -cardW / 2,
    18,
    cardW,
    28,
    "#1d1919",
    isSelected ? "#c4252d" : "#423a3a",
    isSelected ? 2 : 1.5
  );
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 10.5px system-ui, sans-serif";
  ctx.fillText(agent.name, -nameW / 2, 30);

  ctx.fillStyle = statusColor;
  ctx.font = "600 9.5px monospace";
  ctx.fillText(statusLabel, -stW / 2, 42);

  ctx.restore();
}