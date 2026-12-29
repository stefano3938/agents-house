import type { AgentProfile, AnimalAvatarId, FurnitureItem } from "@/types/house";
import { drawPixelAnimalCharacter, type PixelAnimalPose } from "./pixel-animals";

export const LOGICAL_W = 960;
export const LOGICAL_H = 600;

export interface AgentVisualPos {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  stepPhase: number;
  facingLeft?: boolean;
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
      x: cab.x + cab.w / 2 + ((index % 3) - 1) * 26,
      y: cab.y + cab.h + 26,
    };
  }
  if (agent.status === "working" && desks.length > 0) {
    const desk =
      desks.find((d) => d.id === agent.preferredDeskId) ??
      desks[index % desks.length];
    // Seated right in the swivel chair at the front-center of the desk so paws reach keyboard!
    return { x: desk.x + desk.w / 2, y: desk.y + desk.h + 17 };
  }
  if (agent.status === "needs_input" && sofas.length > 0) {
    const sofa = sofas[0];
    return { x: sofa.x + 42 + (index % 3) * 40, y: sofa.y + sofa.h - 10 };
  }
  if (beds.length > 0) {
    const bed =
      beds.find((b) => b.id === agent.preferredBedId) ??
      beds[index % beds.length];
    // Tucked cozily on the white pillow inside the bed!
    return {
      x: bed.x + bed.w / 2,
      y: bed.y + 24,
    };
  }
  return { x: 180 + index * 70, y: 240 };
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

/** Draw a cozy Overworld-style pixel-art potted plant */
function drawPixelBush(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, flowerColor?: string) {
  const r = Math.round(radius);
  pxRect(ctx, cx - r, cy - r * 0.65, r * 2, r * 1.3, "#1f3d23", "#121f14", 2);
  pxRect(ctx, cx - r + 4, cy - r * 0.55, r * 2 - 8, r * 0.95, "#2f6335");
  pxRect(ctx, cx - r + 8, cy - r * 0.5, r * 1.1, r * 0.5, "#4b8c47");
  if (flowerColor) {
    ctx.fillStyle = flowerColor;
    ctx.fillRect(cx - r + 8, cy - 4, 4, 4);
    ctx.fillRect(cx + 4, cy - 6, 4, 4);
    ctx.fillRect(cx - 2, cy + 2, 4, 4);
    ctx.fillStyle = "#f2c64d";
    ctx.fillRect(cx - r + 9, cy - 3, 2, 2);
    ctx.fillRect(cx + 5, cy - 5, 2, 2);
  }
}

/** Draw an RPG pixel speech tooltip pill (inspired directly by Overworld's [Work] bubble!) */
function drawRpgTooltip(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  label: string,
  accentBg = "#c4252d"
) {
  ctx.save();
  ctx.font = "700 10.5px monospace";
  const tw = ctx.measureText(label).width;
  const bw = Math.round(tw + 18);
  const bh = 22;
  const bx = Math.round(cx - bw / 2);
  const by = Math.round(topY);

  // Drop shadow
  ctx.fillStyle = "rgba(18, 12, 10, 0.45)";
  ctx.fillRect(bx + 2, by + 2, bw, bh);

  // Crisp pixel bubble
  pxRect(ctx, bx, by, bw, bh, accentBg, "#1a1210", 2);
  // Subtle top highlight stripe
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.fillRect(bx + 2, by + 2, bw - 4, 2);
  // Little bottom pointer notch
  ctx.fillStyle = "#1a1210";
  ctx.fillRect(cx - 4, by + bh, 8, 3);
  ctx.fillStyle = accentBg;
  ctx.fillRect(cx - 3, by + bh - 1, 6, 3);

  ctx.fillStyle = "#ffffff";
  ctx.fillText(label, bx + 9, by + 14);
  ctx.restore();
}

export function drawHouseBackdrop(
  ctx: CanvasRenderingContext2D,
  houseName: string,
  tick: number,
  motionPaused: boolean
) {
  // 1. Deep espresso-obsidian exterior matte (Overworld framing)
  pxRect(ctx, 0, 0, LOGICAL_W, LOGICAL_H, "#151110");

  // 2. Thick warm mahogany outer architectural wall shell with crimson cornice roof accent
  pxRect(ctx, 18, 10, LOGICAL_W - 36, 554, "#7a4a2b", "#140f0c", 2);
  pxRect(ctx, 22, 14, LOGICAL_W - 44, 14, "#c4252d", "#18110f", 2);
  // Crisp roof tile accents along top cornice
  ctx.fillStyle = "#96181f";
  for (let rx = 28; rx < LOGICAL_W - 36; rx += 26) {
    ctx.fillRect(rx, 16, 12, 10);
  }
  // Inner wood wall bevel
  pxRect(ctx, 26, 28, LOGICAL_W - 52, 8, "#a66c41");

  // 3. Cozy Back Interior Plaster Wall (y: 36..120)
  pxRect(ctx, 30, 36, LOGICAL_W - 60, 84, "#f0e5d5", "#241914", 2);
  // Subtle warm plaster texture ticks
  ctx.fillStyle = "#e4d6c1";
  for (let wx = 48; wx < LOGICAL_W - 48; wx += 54) {
    ctx.fillRect(wx, 48, 14, 3);
    ctx.fillRect(wx + 24, 78, 10, 3);
  }
  // Wooden wall wainscoting & dark baseboard
  pxRect(ctx, 30, 106, LOGICAL_W - 60, 14, "#855433", "#241914", 2);
  pxRect(ctx, 30, 106, LOGICAL_W - 60, 3, "#a86e45");

  // --- Back Wall Details (Overworld Studio Charm!) ---
  // Wall Corkboard with pinned notes (left)
  pxRect(ctx, 56, 46, 58, 48, "#b87f4b", "#2a1b12", 2);
  pxRect(ctx, 60, 50, 50, 40, "#cf9863");
  pxRect(ctx, 64, 54, 16, 18, "#ffffff", "#4a3b32", 1);
  pxRect(ctx, 70, 53, 4, 3, "#c4252d");
  pxRect(ctx, 84, 56, 18, 14, "#fce6e6", "#4a3b32", 1);
  pxRect(ctx, 91, 55, 4, 3, "#c4252d");
  pxRect(ctx, 68, 74, 24, 12, "#fff5db", "#4a3b32", 1);

  // Panoramic Overworld Window with venetian blinds + sky, drifting pixel clouds & trees!
  const drawPanoramicWindow = (wx: number, wy: number, ww: number, wh: number) => {
    pxRect(ctx, wx, wy, ww, wh, "#75482a", "#1c130e", 2);
    // Bright outdoor sky
    pxRect(ctx, wx + 6, wy + 6, ww - 12, wh - 12, "#8cd2f2");
    // Drifting pixel clouds
    const drift = motionPaused ? 0 : Math.floor((tick * 0.14) % (ww - 24));
    const cx1 = wx + 10 + ((drift) % (ww - 36));
    pxRect(ctx, cx1, wy + 12, 22, 6, "#ffffff");
    pxRect(ctx, cx1 + 4, wy + 9, 12, 4, "#ffffff");
    // Lush green treetops outside the window
    pxRect(ctx, wx + 6, wy + wh - 24, ww - 12, 18, "#5aa653");
    pxRect(ctx, wx + 14, wy + wh - 30, 26, 14, "#74bf63");
    pxRect(ctx, wx + ww - 44, wy + wh - 28, 28, 12, "#448543");
    // Tiny distant red roof cottage silhouette in the valley (easter egg!)
    pxRect(ctx, wx + Math.floor(ww / 2) - 8, wy + wh - 22, 12, 8, "#f7f1e8");
    pxRect(ctx, wx + Math.floor(ww / 2) - 10, wy + wh - 26, 16, 4, "#c4252d");
    // Vertical mullions + horizontal wooden blinds near top
    const cols = ww > 140 ? 3 : 2;
    for (let c = 1; c < cols; c++) {
      pxRect(ctx, wx + Math.round((ww / cols) * c) - 2, wy + 4, 4, wh - 8, "#75482a");
    }
    pxRect(ctx, wx + 4, wy + 6, ww - 8, 4, "#965e38");
    pxRect(ctx, wx + 4, wy + 13, ww - 8, 3, "#965e38");
    pxRect(ctx, wx + 4, wy + 19, ww - 8, 2, "#875331");
    // Sill
    pxRect(ctx, wx - 4, wy + wh - 2, ww + 8, 6, "#8c5734", "#1c130e", 2);
  };

  drawPanoramicWindow(142, 42, 196, 62);
  drawPanoramicWindow(666, 44, 142, 58);

  // Framed Dark Walnut House Plaque (center)
  pxRect(ctx, 372, 48, 256, 44, "#241917", "#140e0d", 2);
  pxRect(ctx, 375, 51, 250, 38, "#1c1514", "#c4252d", 1.5);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 13px monospace";
  const cleanName = (houseName || "AGENTS HOUSE").toUpperCase().slice(0, 26);
  const nw = ctx.measureText(cleanName).width;
  ctx.fillText(cleanName, 500 - nw / 2, 74);

  // Framed pixel landscape painting + working wall clock (right)
  pxRect(ctx, 834, 48, 38, 34, "#75482a", "#1c130e", 2);
  pxRect(ctx, 838, 52, 30, 14, "#8fd1f0");
  pxRect(ctx, 838, 66, 30, 12, "#51994e");
  pxRect(ctx, 850, 62, 8, 8, "#c4252d");
  // Clock
  pxRect(ctx, 886, 52, 24, 24, "#ffffff", "#241914", 2);
  ctx.fillStyle = "#c4252d";
  ctx.fillRect(897, 57, 2, 7);
  ctx.fillStyle = "#181210";
  ctx.fillRect(897, 63, 6, 2);

  // 4. Warm Honey-Oak Plank Floorboards (Overworld signature!)
  const floorX = 30;
  const floorY = 120;
  const floorW = LOGICAL_W - 60;
  const floorH = 436;
  pxRect(ctx, floorX, floorY, floorW, floorH, "#a87449");

  const plankH = 18;
  const shades = ["#a87449", "#9e6b41", "#b07c50", "#a16e44"];
  for (let row = 0; row < Math.ceil(floorH / plankH); row++) {
    const py = floorY + row * plankH;
    const h = Math.min(plankH, floorY + floorH - py);
    ctx.fillStyle = shades[row % shades.length];
    ctx.fillRect(floorX, py, floorW, h);
    // Horizontal dark plank seam
    ctx.fillStyle = "#7a4e2c";
    ctx.fillRect(floorX, py + h - 2, floorW, 2);
    // Subtle lighter grain highlight
    ctx.fillStyle = "rgba(255,235,205,0.12)";
    ctx.fillRect(floorX, py + 1, floorW, 2);
    // Staggered vertical plank joints
    const offset = (row % 3) * 44;
    ctx.fillStyle = "#7a4e2c";
    for (let jx = floorX + 46 + offset; jx < floorX + floorW - 12; jx += 126) {
      ctx.fillRect(jx, py, 2, h);
    }
  }

  // Soft cast shadow from back wall onto floor
  ctx.fillStyle = "rgba(26, 16, 10, 0.22)";
  ctx.fillRect(floorX, floorY, floorW, 8);

  // Soft warm diagonal golden sunbeams from the panoramic study window!
  ctx.save();
  ctx.fillStyle = "rgba(255, 232, 170, 0.14)";
  ctx.beginPath();
  ctx.moveTo(150, 120);
  ctx.lineTo(332, 120);
  ctx.lineTo(290, 260);
  ctx.lineTo(106, 260);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 5. Layered Cozy Rug Zones (replacing harsh dark boxes!)
  // ZONE A: Estúdio de Trabalho — Cream/Ivory Ornate Persian Rug with Crimson Border
  pxRect(ctx, 56, 136, 536, 212, "#e8d6bd", "#5c3b24", 2);
  pxRect(ctx, 64, 144, 520, 196, "#efe1cb", "#c4252d", 2);
  pxRect(ctx, 70, 150, 508, 184, "#f3e7d5", "#c9aa85", 1);
  // Woven rug tassels on left & right edges
  ctx.fillStyle = "#e8d6bd";
  for (let ty = 142; ty < 344; ty += 8) {
    ctx.fillRect(51, ty, 5, 4);
    ctx.fillRect(592, ty, 5, 4);
  }

  // ZONE B: Dormitório — Crisp Cream-and-Crimson Linen Rug
  pxRect(ctx, 616, 136, 294, 212, "#f2ebe2", "#5c3b24", 2);
  pxRect(ctx, 622, 142, 282, 200, "#faf6f0", "#c4252d", 2);

  // ZONE C: Sala de Estar — Signature Overworld Warm Circular Crimson-Terracotta Rug!
  ctx.save();
  const drawPixelOval = (cx: number, cy: number, rx: number, ry: number, col: string) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  drawPixelOval(266, 456, 188, 76, "#5c201b");
  drawPixelOval(266, 456, 184, 72, "#b83b32");
  drawPixelOval(266, 456, 170, 62, "#c94c40");
  drawPixelOval(266, 456, 154, 52, "#b83b32");
  ctx.restore();

  // ZONE D: Guarda-Roupa & Armário Drive — Crimson-Trimmed Study Runner
  pxRect(ctx, 548, 366, 362, 172, "#731b1f", "#241412", 2);
  pxRect(ctx, 554, 372, 350, 160, "#8f2228", "#e8c4b8", 1.5);

  // Crisp Compact Room Badges (top-left of each rug, clean architectural style)
  const drawRoomBadge = (x: number, y: number, label: string) => {
    ctx.font = "700 9.5px monospace";
    const w = ctx.measureText(label).width + 14;
    pxRect(ctx, x, y, w, 16, "#1f1816", "#c4252d", 1.5);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(label, x + 7, y + 11);
  };
  drawRoomBadge(64, 126, "ESTÚDIO DE TRABALHO");
  drawRoomBadge(624, 126, "DORMITÓRIO");
  drawRoomBadge(64, 358, "SALA DE ESTAR");
  drawRoomBadge(556, 354, "GUARDA-ROUPA E ARMÁRIO DRIVE");

  // 6. Exterior Front Stone Facade, Welcome Porch, Front Door & Flowering Bushes (Overworld!)
  // Exterior stone base wall under floor
  pxRect(ctx, 20, 556, LOGICAL_W - 40, 18, "#7d756f", "#181310", 2);
  ctx.fillStyle = "#615a55";
  for (let bx = 34; bx < LOGICAL_W - 40; bx += 28) {
    ctx.fillRect(bx, 558, 2, 14);
    ctx.fillRect(bx + 12, 565, 14, 2);
  }
  // Cobblestone entrance pathway + crimson welcome mat
  pxRect(ctx, 434, 560, 92, 36, "#8c847d", "#181310", 2);
  pxRect(ctx, 454, 572, 52, 20, "#c4252d", "#241312", 2);
  pxRect(ctx, 458, 576, 44, 12, "#a31c23", "#f7ece6", 1);

  // Cozy Wooden Front Door with glass pane & brass handle
  pxRect(ctx, 452, 528, 56, 44, "#4d2f1c", "#18110e", 2);
  pxRect(ctx, 458, 534, 44, 36, "#855231", "#24150d", 2);
  pxRect(ctx, 466, 540, 28, 14, "#8fd1f0", "#24150d", 1.5);
  ctx.fillStyle = "#cceeff";
  ctx.fillRect(470, 543, 8, 4);
  pxRect(ctx, 492, 556, 4, 5, "#f2c64d"); // brass doorknob

  // Lush Overworld front garden bushes with white & amber flowers!
  drawPixelBush(ctx, 384, 578, 22, "#ffffff");
  drawPixelBush(ctx, 418, 582, 16, "#f7e0a3");
  drawPixelBush(ctx, 542, 582, 16, "#ffffff");
  drawPixelBush(ctx, 576, 578, 22, "#f7c2b0");
  drawPixelBush(ctx, 96, 578, 20, "#ffffff");
  drawPixelBush(ctx, 864, 578, 20, "#f7e0a3");

  // Warm flickering cozy corner candle on left wooden console (homage to Overworld's left candle!)
  pxRect(ctx, 36, 206, 16, 48, "#6e4326", "#1a110d", 2);
  pxRect(ctx, 40, 222, 8, 12, "#faf4eb", "#241914", 1.5);
  const flameH = motionPaused ? 6 : 5 + (Math.floor(tick / 8) % 3);
  ctx.fillStyle = "#ff8c2b";
  ctx.fillRect(42, 222 - flameH, 4, flameH);
  ctx.fillStyle = "#fff099";
  ctx.fillRect(43, 224 - flameH, 2, Math.max(2, flameH - 2));
  // Soft warm amber light pool
  ctx.save();
  ctx.fillStyle = "rgba(255, 190, 80, 0.14)";
  ctx.beginPath();
  ctx.arc(44, 222, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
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
  // Soft cozy 3/4 RPG cast shadow beneath every piece of furniture
  ctx.fillStyle = "rgba(22, 14, 10, 0.28)";
  ctx.fillRect(item.x + 4, item.y + item.h - 2, item.w, 8);

  switch (item.kind) {
    case "desk": {
      const desks = furniture.filter((f) => f.kind === "desk");
      const deskIndex = desks.findIndex((d) => d.id === item.id);
      const activeAtDesk = agents.some(
        (a, idx) =>
          a.status === "working" &&
          (a.preferredDeskId === item.id ||
            (!a.preferredDeskId && idx % Math.max(desks.length, 1) === deskIndex))
      );

      // Rich Overworld Warm Oak Desk (top surface + shaded front apron + side drawers)
      pxRect(ctx, item.x, item.y, item.w, item.h - 14, "#965e36", "#1c120d", 2);
      pxRect(ctx, item.x + 3, item.y + 3, item.w - 6, item.h - 20, "#ad6f42");
      // Front desk face + drawer handles
      pxRect(ctx, item.x + 2, item.y + item.h - 14, item.w - 4, 14, "#6e4223", "#1c120d", 2);
      pxRect(ctx, item.x + item.w - 30, item.y + item.h - 11, 22, 8, "#824f2b", "#26160c", 1);
      pxRect(ctx, item.x + item.w - 22, item.y + item.h - 8, 6, 2, "#e8c468");

      // Articulated Desk Lamp (left corner — casts soft golden glow when working!)
      pxRect(ctx, item.x + 10, item.y + 8, 10, 8, "#2b5c3b", "#141c16", 1.5);
      pxRect(ctx, item.x + 12, item.y + 16, 4, 8, "#1f2b22");
      if (activeAtDesk) {
        ctx.save();
        ctx.fillStyle = "rgba(255, 220, 115, 0.24)";
        ctx.beginPath();
        ctx.arc(item.x + 22, item.y + 20, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Sleek Pixel Laptop / Monitor centered on desk
      const monX = item.x + 36;
      const monY = item.y + 4;
      pxRect(ctx, monX, monY, 38, 24, "#24262b", "#121215", 2);
      pxRect(
        ctx,
        monX + 4,
        monY + 4,
        30,
        16,
        activeAtDesk ? "#1b4363" : "#343942"
      );
      if (activeAtDesk) {
        // Animated scrolling pixel code lines!
        const pulse = motionPaused ? 0 : Math.floor(tick / 10) % 3;
        ctx.fillStyle = "#8ce0ff";
        ctx.fillRect(monX + 7, monY + 7, 14 + pulse * 3, 2);
        ctx.fillStyle = "#f5d76e";
        ctx.fillRect(monX + 7, monY + 11, 18 - pulse * 2, 2);
        ctx.fillStyle = "#ff858c";
        ctx.fillRect(monX + 7, monY + 15, 11 + pulse * 2, 2);
      }
      // Laptop keyboard base right in front of screen
      pxRect(ctx, monX + 2, monY + 26, 34, 10, "#434752", "#141518", 1.5);
      ctx.fillStyle = "#22242a";
      ctx.fillRect(monX + 5, monY + 28, 28, 6);

      // Tiny coffee mug + open pixel notebook on right of desk
      pxRect(ctx, item.x + 82, item.y + 18, 10, 10, "#ffffff", "#241914", 1.5);
      pxRect(ctx, item.x + 84, item.y + 20, 6, 4, "#5e361c");
      pxRect(ctx, item.x + 84, item.y + 32, 16, 12, "#faf3e3", "#423326", 1);
      ctx.fillStyle = "#c4252d";
      ctx.fillRect(item.x + 86, item.y + 35, 10, 2);

      // Empty swivel chair when nobody is working here (when working, animal sits right on it!)
      if (!activeAtDesk) {
        const chX = item.x + item.w / 2;
        const chY = item.y + item.h + 8;
        pxRect(ctx, chX - 11, chY - 6, 22, 14, "#2d3038", "#141518", 2);
        pxRect(ctx, chX - 9, chY - 4, 18, 6, "#3f444f");
        pxRect(ctx, chX - 8, chY + 8, 16, 3, "#1a1b20");
      }
      break;
    }

    case "bed": {
      // Cozy Wooden Headboard + Soft White Pillows + Crimson/White Quilt
      pxRect(ctx, item.x, item.y, item.w, item.h, "#6e4223", "#1a110c", 2);
      pxRect(ctx, item.x + 4, item.y + 4, item.w - 8, 8, "#8c5733");
      // Fluffy shaded white pillow
      pxRect(ctx, item.x + 10, item.y + 12, item.w - 20, 18, "#faf7f2", "#8c7f77", 1.5);
      pxRect(ctx, item.x + 14, item.y + 15, item.w - 28, 5, "#ffffff");
      // Signature Crimson-and-White folded quilt
      pxRect(ctx, item.x + 6, item.y + 30, item.w - 12, item.h - 35, "#c4252d", "#6e1116", 1.5);
      pxRect(ctx, item.x + 6, item.y + 30, item.w - 12, 8, "#ffffff", "#bfb4ae", 1);
      ctx.fillStyle = "#9e1920";
      ctx.fillRect(item.x + 12, item.y + 45, item.w - 24, 4);
      ctx.fillRect(item.x + 12, item.y + 54, item.w - 24, 4);
      break;
    }

    case "wardrobe": {
      // Carved Mahogany Wardrobe (Guarda-Roupa)
      pxRect(ctx, item.x, item.y, item.w, item.h, "#5e3820", "#18100c", 2);
      pxRect(ctx, item.x + 4, item.y + 4, item.w - 8, 8, "#855231");
      pxRect(ctx, item.x + 8, item.y + 16, item.w / 2 - 11, item.h - 26, "#78492b", "#24150d", 2);
      pxRect(ctx, item.x + item.w / 2 + 3, item.y + 16, item.w / 2 - 11, item.h - 26, "#78492b", "#24150d", 2);
      pxRect(ctx, item.x + 14, item.y + 22, item.w / 2 - 23, item.h - 38, "#8f5936");
      pxRect(ctx, item.x + item.w / 2 + 9, item.y + 22, item.w / 2 - 23, item.h - 38, "#8f5936");
      // Brass handles
      pxRect(ctx, item.x + item.w / 2 - 8, item.y + 46, 4, 10, "#f2c64d");
      pxRect(ctx, item.x + item.w / 2 + 4, item.y + 46, 4, 10, "#f2c64d");
      // Tiny books stacked on top of wardrobe
      pxRect(ctx, item.x + 14, item.y - 6, 22, 6, "#c4252d", "#1a110d", 1.5);
      pxRect(ctx, item.x + 18, item.y - 11, 16, 5, "#f5eee6", "#1a110d", 1.5);

      pxRect(ctx, item.x, item.y - 24, item.w, 17, "#1c1514", "#5c3b24", 1.5);
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 9.5px monospace";
      ctx.fillText(`GUARDA-ROUPA (${wardrobeCount})`, item.x + 8, item.y - 12);
      break;
    }

    case "cabinet": {
      const beingRead = agents.some((a) => a.status === "reading_cabinet");
      // Detailed Overworld Metallic Filing Cabinet (Armário Drive) with crimson cap
      pxRect(ctx, item.x, item.y, item.w, item.h, "#596069", "#18191c", 2);
      pxRect(ctx, item.x, item.y, item.w, 12, "#c4252d", "#181110", 2);
      for (let i = 0; i < 3; i++) {
        const dy = item.y + 16 + i * 24;
        const pulledOut = beingRead && i === 2 ? 6 : 0;
        if (pulledOut > 0) {
          // Visible file folder tabs inside the open drawer!
          pxRect(ctx, item.x + 10, dy, item.w - 20, 12, "#292c30");
          pxRect(ctx, item.x + 14, dy + 2, 24, 8, "#ffffff");
          pxRect(ctx, item.x + 42, dy + 2, 24, 8, "#fce0e0");
          pxRect(ctx, item.x + 70, dy + 2, 20, 8, "#f2c64d");
        }
        pxRect(ctx, item.x + 8, dy + pulledOut, item.w - 16, 20, "#e8e3de", "#2b2e33", 1.5);
        pxRect(ctx, item.x + 14, dy + 5 + pulledOut, 20, 8, i === 0 ? "#c4252d" : "#2e3238");
        pxRect(ctx, item.x + item.w - 32, dy + 7 + pulledOut, 16, 5, "#1a1c20");
      }
      // Cozy tiny potted plant on top-right of cabinet (Overworld touch!)
      pxRect(ctx, item.x + item.w - 24, item.y - 10, 14, 10, "#b86238", "#1a110d", 1.5);
      pxRect(ctx, item.x + item.w - 26, item.y - 18, 18, 9, "#3d8546", "#142616", 1.5);

      pxRect(ctx, item.x, item.y - 24, item.w - 28, 17, "#c4252d", "#1a110d", 1.5);
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 9.5px monospace";
      ctx.fillText(`DRIVE (${cabinetCount})`, item.x + 7, item.y - 12);
      break;
    }

    case "sofa": {
      // Cozy Cream Linen Living-Room Sofa with Crimson Cushions (Overworld lounge aesthetic!)
      pxRect(ctx, item.x, item.y, item.w, item.h, "#d4c3ab", "#241914", 2);
      pxRect(ctx, item.x + 8, item.y + 6, item.w - 16, 20, "#e6d8c3", "#4a392c", 1.5);
      const cw = (item.w - 28) / 3;
      for (let i = 0; i < 3; i++) {
        pxRect(ctx, item.x + 10 + i * (cw + 4), item.y + 28, cw, item.h - 36, "#f0e5d5", "#6e5846", 1.5);
      }
      // Signature Crimson Throw Pillow & Dark Charcoal Pillow
      pxRect(ctx, item.x + 18, item.y + 22, 24, 18, "#c4252d", "#241212", 1.5);
      pxRect(ctx, item.x + 22, item.y + 26, 16, 10, "#d93b43");
      pxRect(ctx, item.x + item.w - 42, item.y + 24, 20, 16, "#2b2626", "#141111", 1.5);
      break;
    }

    case "coffee": {
      // Round Warm Wood Coffee Table with steaming porcelain mugs & succulent!
      const cx = item.x + item.w / 2;
      const cy = item.y + item.h / 2;
      ctx.fillStyle = "#24150c";
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, 38, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#87522e";
      ctx.beginPath();
      ctx.ellipse(cx, cy, 36, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#a3673c";
      ctx.beginPath();
      ctx.ellipse(cx, cy - 2, 30, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      // Two porcelain mugs + gentle steam
      pxRect(ctx, cx - 18, cy - 10, 12, 11, "#ffffff", "#241914", 1.5);
      pxRect(ctx, cx - 16, cy - 8, 8, 5, "#5c361a");
      pxRect(ctx, cx + 4, cy - 4, 12, 11, "#ffffff", "#241914", 1.5);
      pxRect(ctx, cx + 6, cy - 2, 8, 5, "#5c361a");
      if (!motionPaused) {
        const sOff = Math.floor(tick / 12) % 3;
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.fillRect(cx - 13, cy - 14 - sOff, 2, 3);
        ctx.fillRect(cx + 9, cy - 9 - ((sOff + 1) % 3), 2, 3);
      }
      break;
    }

    case "plant": {
      // Lush Overworld Terracotta Potted Monstera
      pxRect(ctx, item.x + 10, item.y + 30, 28, 24, "#b85c35", "#1c120d", 2);
      pxRect(ctx, item.x + 8, item.y + 28, 32, 7, "#cc6c43", "#1c120d", 2);
      const clusters = [
        [8, 10, 18, 14],
        [22, 6, 18, 14],
        [14, 18, 20, 14],
        [4, 20, 14, 12],
        [28, 18, 14, 12],
      ];
      for (const [lx, ly, lw, lh] of clusters) {
        pxRect(ctx, item.x + lx, item.y + ly, lw, lh, "#2d753d", "#132917", 1.5);
      }
      ctx.fillStyle = "#5cb568";
      ctx.fillRect(item.x + 14, item.y + 12, 8, 4);
      ctx.fillRect(item.x + 26, item.y + 10, 8, 4);
      break;
    }

    case "bookshelf": {
      // Overworld Tall Wood Bookshelf + Warm Amber Orb Lamp + Trailing Vine!
      pxRect(ctx, item.x, item.y, item.w, item.h, "#633c22", "#18100c", 2);
      const spines = ["#c4252d", "#faf4eb", "#346985", "#e0a538", "#3d7a4b"];
      for (let row = 0; row < 3; row++) {
        const ry = item.y + 10 + row * 26;
        pxRect(ctx, item.x + 6, ry + 18, item.w - 12, 4, "#3d2313");
        for (let b = 0; b < 5; b++) {
          pxRect(ctx, item.x + 8 + b * 10, ry, 8, 18, spines[(row + b) % spines.length], "#181210", 1);
        }
      }
      // Warm glowing amber orb lamp on top of bookshelf (direct Overworld detail!)
      pxRect(ctx, item.x + 16, item.y - 12, 14, 12, "#ffca59", "#38240c", 1.5);
      pxRect(ctx, item.x + 19, item.y - 9, 6, 6, "#fff5c2");
      ctx.save();
      ctx.fillStyle = "rgba(255, 210, 105, 0.22)";
      ctx.beginPath();
      ctx.arc(item.x + 23, item.y - 6, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // Trailing pixel ivy on right edge of bookshelf
      pxRect(ctx, item.x + item.w - 18, item.y - 10, 16, 12, "#398243", "#142917", 1.5);
      pxRect(ctx, item.x + item.w - 8, item.y + 2, 8, 18, "#2e6b36", "#142917", 1);
      break;
    }

    case "cat_bed": {
      // Cozy Sleeping Pet (Pipoca the Ginger Cat on round blue-slate cushion, echoing Overworld's sleeping pet!)
      const cx = item.x + item.w / 2;
      const cy = item.y + item.h / 2 + 4;
      ctx.fillStyle = "#1c2026";
      ctx.beginPath();
      ctx.ellipse(cx, cy, 26, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#4d5969";
      ctx.beginPath();
      ctx.ellipse(cx, cy - 1, 23, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      // Curled ginger cat body + striped tail + tiny ears
      pxRect(ctx, cx - 14, cy - 8, 26, 14, "#d97a32", "#1a110c", 1.5);
      pxRect(ctx, cx - 10, cy - 12, 6, 6, "#d97a32", "#1a110c", 1.5);
      pxRect(ctx, cx + 4, cy - 12, 6, 6, "#d97a32", "#1a110c", 1.5);
      pxRect(ctx, cx - 4, cy - 4, 8, 4, "#f0a259");
      const blink = !motionPaused && tick % 180 > 170;
      ctx.fillStyle = "#181210";
      ctx.fillRect(cx - 7, cy - 2, 3, blink ? 1 : 2);
      ctx.fillRect(cx + 3, cy - 2, 3, blink ? 1 : 2);
      break;
    }
  }

  // Hover highlight + Overworld-style RPG floating tooltip!
  if (isHovered) {
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.strokeRect(item.x - 3, item.y - 3, item.w + 6, item.h + 6);
    drawRpgTooltip(ctx, item.x + item.w / 2, item.y - 30, item.label, "#1f1816");
  }
  ctx.restore();
}

export function drawIllustratedAgentOnFloor(
  ctx: CanvasRenderingContext2D,
  agent: AgentProfile,
  pos: AgentVisualPos,
  _imageCache: Map<AnimalAvatarId, HTMLImageElement>,
  opts: { motionPaused: boolean; tick: number; isSelected: boolean; isHovered: boolean }
) {
  const { motionPaused, tick, isSelected, isHovered } = opts;
  const dx = pos.targetX - pos.x;
  const dy = pos.targetY - pos.y;
  const dist = Math.hypot(dx, dy);

  let walking = false;
  if (!motionPaused && dist > 1.8) {
    const speed = 2.6;
    pos.x += (dx / dist) * Math.min(speed, dist);
    pos.y += (dy / dist) * Math.min(speed, dist);
    pos.stepPhase += 0.28;
    if (Math.abs(dx) > 0.4) pos.facingLeft = dx < 0;
    walking = true;
  } else if (motionPaused) {
    pos.x = pos.targetX;
    pos.y = pos.targetY;
  }

  const pose: PixelAnimalPose = walking
    ? "walking"
    : agent.status === "working"
      ? "working"
      : agent.status === "reading_cabinet"
        ? "reading_cabinet"
        : agent.status === "needs_input"
          ? "waiting"
          : "sleeping";

  // Draw the handcrafted animated 16-bit Pixel-Art Animal ACTUALLY performing the task!
  drawPixelAnimalCharacter(ctx, {
    x: pos.x,
    y: pos.y,
    animalId: agent.animalId,
    pose,
    tick,
    stepPhase: pos.stepPhase,
    facingLeft: pos.facingLeft,
    motionPaused,
    isSelected,
    isHovered,
  });

  // Floating retro RPG speech tooltip when awaiting input or hovered!
  if (agent.status === "needs_input" && !walking) {
    const bounce = motionPaused ? 0 : Math.round(Math.sin(tick * 0.14) * 3);
    drawRpgTooltip(ctx, pos.x, pos.y - 54 + bounce, "!", "#c4252d");
  } else if (isHovered) {
    drawRpgTooltip(ctx, pos.x, pos.y - 54, `${agent.name} · ${agent.roleLabel}`, "#1c1514");
  }

  // Crisp Compact Dark Studio Nameplate beneath the animal
  const statusLabel =
    walking
      ? "Caminhando"
      : agent.status === "reading_cabinet"
        ? "Lendo Drive"
        : agent.status === "working"
          ? "Trabalhando"
          : agent.status === "needs_input"
            ? "Aguardando"
            : agent.status === "error"
              ? "Erro"
              : "Dormindo";

  const statusColor =
    agent.status === "working" || agent.status === "reading_cabinet"
      ? "#76e8a6"
      : agent.status === "needs_input"
        ? "#f7c06a"
        : agent.status === "error"
          ? "#ff8087"
          : "#d1c7c2";

  ctx.save();
  ctx.translate(Math.round(pos.x), Math.round(pos.y));
  const plateY = pose === "sleeping" ? 20 : 12;

  ctx.font = "700 10px system-ui, sans-serif";
  const nameW = ctx.measureText(agent.name).width;
  ctx.font = "600 9px monospace";
  const stW = ctx.measureText(statusLabel).width;
  const cardW = Math.max(70, Math.max(nameW, stW) + 14);

  pxRect(
    ctx,
    -cardW / 2,
    plateY,
    cardW,
    24,
    "rgba(24, 18, 16, 0.9)",
    isSelected ? "#c4252d" : "#4a3c36",
    isSelected ? 2 : 1.5
  );
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 10px system-ui, sans-serif";
  ctx.fillText(agent.name, -nameW / 2, plateY + 10);

  ctx.fillStyle = statusColor;
  ctx.font = "600 9px monospace";
  ctx.fillText(statusLabel, -stW / 2, plateY + 20);
  ctx.restore();
}