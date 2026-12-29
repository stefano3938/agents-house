import type { AnimalAvatarId } from "@/types/house";

export type PixelAnimalPose = "walking" | "working" | "reading_cabinet" | "sleeping" | "waiting";

interface SpeciesPalette {
  body: string;
  bodyShade: string;
  belly: string;
  accent: string;
  earInner: string;
  eye: string;
  snout: string;
}

const SPECIES_PALETTES: Record<AnimalAvatarId, SpeciesPalette> = {
  orca: {
    body: "#1b1c22",
    bodyShade: "#101116",
    belly: "#f7f5f2",
    accent: "#c4252d",
    earInner: "#f7f5f2",
    eye: "#141212",
    snout: "#f7f5f2",
  },
  raposa: {
    body: "#d95626",
    bodyShade: "#a83814",
    belly: "#fbf6f0",
    accent: "#c4252d",
    earInner: "#241918",
    eye: "#161212",
    snout: "#fbf6f0",
  },
  coruja: {
    body: "#785844",
    bodyShade: "#523a2c",
    belly: "#e8dac8",
    accent: "#c4252d",
    earInner: "#3b281e",
    eye: "#f0b43c",
    snout: "#e69c2c",
  },
  lobo: {
    body: "#565e6b",
    bodyShade: "#373d47",
    belly: "#e8ecef",
    accent: "#c4252d",
    earInner: "#282c34",
    eye: "#e6a832",
    snout: "#e8ecef",
  },
  gato: {
    body: "#222026",
    bodyShade: "#141217",
    belly: "#f5f2ee",
    accent: "#c4252d",
    earInner: "#d46a6e",
    eye: "#66d18a",
    snout: "#f5f2ee",
  },
  corvo: {
    body: "#242433",
    bodyShade: "#14141f",
    belly: "#38384d",
    accent: "#c4252d",
    earInner: "#14141f",
    eye: "#ffffff",
    snout: "#e09c2b",
  },
  urso: {
    body: "#6e472d",
    bodyShade: "#4d2f1c",
    belly: "#d9bda5",
    accent: "#c4252d",
    earInner: "#9e6b4a",
    eye: "#14100e",
    snout: "#e5cbb5",
  },
  polvo: {
    body: "#c4252d",
    bodyShade: "#8f181f",
    belly: "#f28d92",
    accent: "#241c1c",
    earInner: "#e34f56",
    eye: "#161212",
    snout: "#f5c2c4",
  },
};

const OUTLINE = "#181210";

/** Draws a single crisp 2x2 pixel block on the sprite grid centered at (cx, cy). */
function px(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  gx: number,
  gy: number,
  gw: number,
  gh: number,
  color: string,
  s = 2
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(ox + gx * s), Math.round(oy + gy * s), Math.round((gx + gw) * s) - Math.round(gx * s), Math.round((gy + gh) * s) - Math.round(gy * s));
}

/** Draws crisp species-specific head (8x7 grid around x: -4..+4, y: -12..-5) */
function drawSpeciesHead(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  animalId: AnimalAvatarId,
  sleeping: boolean,
  blink: boolean,
  s: number
) {
  const pal = SPECIES_PALETTES[animalId];

  // Ears / Fins / Mantle Silhouette Top
  switch (animalId) {
    case "orca":
      // Iconic tall swept Orca dorsal fin
      px(ctx, ox, oy, -2, -16, 4, 4, OUTLINE, s);
      px(ctx, ox, oy, -1, -15, 3, 3, pal.body, s);
      px(ctx, ox, oy, 0, -16, 2, 1, OUTLINE, s);
      break;
    case "raposa":
    case "lobo":
    case "gato":
      // Pointed upright ears
      px(ctx, ox, oy, -5, -14, 3, 3, OUTLINE, s);
      px(ctx, ox, oy, 2, -14, 3, 3, OUTLINE, s);
      px(ctx, ox, oy, -4, -13, 2, 2, pal.body, s);
      px(ctx, ox, oy, 2, -13, 2, 2, pal.body, s);
      px(ctx, ox, oy, -4, -12, 1, 1, pal.earInner, s);
      px(ctx, ox, oy, 3, -12, 1, 1, pal.earInner, s);
      break;
    case "coruja":
      // Tufted owl ear horns
      px(ctx, ox, oy, -5, -13, 2, 2, OUTLINE, s);
      px(ctx, ox, oy, 3, -13, 2, 2, OUTLINE, s);
      px(ctx, ox, oy, -4, -12, 1, 1, pal.bodyShade, s);
      px(ctx, ox, oy, 3, -12, 1, 1, pal.bodyShade, s);
      break;
    case "corvo":
      // Sleek feather crest
      px(ctx, ox, oy, -3, -14, 5, 2, OUTLINE, s);
      px(ctx, ox, oy, -2, -13, 4, 1, pal.body, s);
      break;
    case "urso":
      // Round bear ears
      px(ctx, ox, oy, -6, -13, 3, 3, OUTLINE, s);
      px(ctx, ox, oy, 3, -13, 3, 3, OUTLINE, s);
      px(ctx, ox, oy, -5, -12, 2, 2, pal.body, s);
      px(ctx, ox, oy, 3, -12, 2, 2, pal.body, s);
      px(ctx, ox, oy, -4, -11, 1, 1, pal.earInner, s);
      px(ctx, ox, oy, 3, -11, 1, 1, pal.earInner, s);
      break;
    case "polvo":
      // Bulbous rounded octopus dome
      px(ctx, ox, oy, -4, -14, 8, 3, OUTLINE, s);
      px(ctx, ox, oy, -3, -13, 6, 2, pal.body, s);
      px(ctx, ox, oy, -2, -12, 2, 1, pal.belly, s);
      break;
  }

  // Main Head Outline + Fill
  px(ctx, ox, oy, -5, -12, 10, 7, OUTLINE, s);
  px(ctx, ox, oy, -4, -11, 8, 5, pal.body, s);
  // Subtle top highlight
  px(ctx, ox, oy, -3, -11, 6, 1, animalId === "polvo" ? pal.earInner : pal.body, s);

  // Species Face Markings
  if (animalId === "orca") {
    // Iconic crisp white Orca eye patches & chin
    px(ctx, ox, oy, -4, -10, 3, 2, pal.belly, s);
    px(ctx, ox, oy, 1, -10, 3, 2, pal.belly, s);
    px(ctx, ox, oy, -3, -7, 6, 1, pal.belly, s);
  } else if (animalId === "raposa" || animalId === "lobo") {
    // White cheek fluff + muzzle
    px(ctx, ox, oy, -4, -8, 2, 2, pal.snout, s);
    px(ctx, ox, oy, 2, -8, 2, 2, pal.snout, s);
    px(ctx, ox, oy, -2, -8, 4, 2, pal.snout, s);
    px(ctx, ox, oy, -1, -7, 2, 1, OUTLINE, s);
  } else if (animalId === "coruja") {
    // Twin circular white owl eye discs + golden beak
    px(ctx, ox, oy, -4, -10, 3, 3, "#faf4eb", s);
    px(ctx, ox, oy, 1, -10, 3, 3, "#faf4eb", s);
    px(ctx, ox, oy, -1, -8, 2, 2, pal.snout, s);
  } else if (animalId === "gato") {
    // Tuxedo muzzle + pink nose
    px(ctx, ox, oy, -2, -8, 4, 2, pal.snout, s);
    px(ctx, ox, oy, -1, -8, 2, 1, "#d95b66", s);
  } else if (animalId === "corvo") {
    // Sharp golden-amber beak
    px(ctx, ox, oy, -1, -8, 3, 2, pal.snout, s);
    px(ctx, ox, oy, 2, -8, 1, 1, "#c4781d", s);
  } else if (animalId === "urso") {
    // Cream bear snout + dark nose
    px(ctx, ox, oy, -2, -8, 4, 2, pal.snout, s);
    px(ctx, ox, oy, -1, -8, 2, 1, OUTLINE, s);
  } else if (animalId === "polvo") {
    // Glossy eyes base
    px(ctx, ox, oy, -3, -9, 2, 2, "#ffffff", s);
    px(ctx, ox, oy, 1, -9, 2, 2, "#ffffff", s);
  }

  // Eyes (Sleeping `- -`, Blinking, or Alert RPG Eyes)
  if (sleeping || blink) {
    px(ctx, ox, oy, -3, -9, 2, 1, OUTLINE, s);
    px(ctx, ox, oy, 1, -9, 2, 1, OUTLINE, s);
  } else {
    if (animalId === "orca") {
      px(ctx, ox, oy, -3, -9, 1, 1, OUTLINE, s);
      px(ctx, ox, oy, 2, -9, 1, 1, OUTLINE, s);
    } else if (animalId === "coruja") {
      px(ctx, ox, oy, -3, -9, 1, 1, OUTLINE, s);
      px(ctx, ox, oy, 2, -9, 1, 1, OUTLINE, s);
    } else if (animalId === "polvo") {
      px(ctx, ox, oy, -2, -9, 1, 2, OUTLINE, s);
      px(ctx, ox, oy, 2, -9, 1, 2, OUTLINE, s);
    } else if (animalId === "corvo") {
      px(ctx, ox, oy, -3, -10, 2, 2, "#ffffff", s);
      px(ctx, ox, oy, 1, -10, 2, 2, "#ffffff", s);
      px(ctx, ox, oy, -2, -10, 1, 1, OUTLINE, s);
      px(ctx, ox, oy, 2, -10, 1, 1, OUTLINE, s);
    } else {
      px(ctx, ox, oy, -3, -10, 1, 2, OUTLINE, s);
      px(ctx, ox, oy, 2, -10, 1, 2, OUTLINE, s);
      // Tiny white eye glint
      px(ctx, ox, oy, -3, -10, 1, 1, "#ffffff", s);
      px(ctx, ox, oy, 2, -10, 1, 1, "#ffffff", s);
    }
  }
}

/** Draws animated species-specific tail / wings behind body */
function drawSpeciesTail(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  animalId: AnimalAvatarId,
  wag: number,
  s: number
) {
  const pal = SPECIES_PALETTES[animalId];
  if (animalId === "raposa") {
    // Lush bushy white-tipped fox tail wagging
    px(ctx, ox, oy, 4, -5 + wag, 5, 4, OUTLINE, s);
    px(ctx, ox, oy, 4, -4 + wag, 4, 2, pal.body, s);
    px(ctx, ox, oy, 6, -4 + wag, 2, 2, pal.belly, s);
  } else if (animalId === "gato") {
    // Curling tuxedo cat tail
    px(ctx, ox, oy, 4, -4, 2, 1, OUTLINE, s);
    px(ctx, ox, oy, 5, -6 + wag, 2, 3, OUTLINE, s);
    px(ctx, ox, oy, 5, -5 + wag, 1, 2, pal.body, s);
  } else if (animalId === "lobo") {
    px(ctx, ox, oy, 4, -4 + wag, 3, 3, OUTLINE, s);
    px(ctx, ox, oy, 4, -3 + wag, 2, 2, pal.bodyShade, s);
  } else if (animalId === "orca") {
    // Tail fluke
    px(ctx, ox, oy, 4, -3 + wag, 4, 2, OUTLINE, s);
    px(ctx, ox, oy, 5, -3 + wag, 2, 1, pal.body, s);
    px(ctx, ox, oy, 7, -5 + wag, 2, 5, OUTLINE, s);
  } else if (animalId === "coruja" || animalId === "corvo") {
    for (const side of [-1, 1]) {
      const x = side === -1 ? -6 : 3;
      px(ctx, ox, oy, x, -6 + wag, 3, 6, OUTLINE, s);
      px(ctx, ox, oy, x + 1, -5 + wag, 1, 4, pal.bodyShade, s);
    }
  } else if (animalId === "polvo") {
    for (const x of [-7, 4]) {
      px(ctx, ox, oy, x, -2 + wag, 3, 3, OUTLINE, s);
      px(ctx, ox, oy, x + 1, -2 + wag, 1, 2, pal.body, s);
    }
  } else if (animalId === "urso") {
    px(ctx, ox, oy, 3, -3 + wag, 3, 3, OUTLINE, s);
    px(ctx, ox, oy, 4, -2 + wag, 1, 1, pal.body, s);
  }
}

/**
 * Renders a complete animated 16-bit pixel-art animal character performing its active task!
 * Zero pasted square images — genuine pixel RPG sprite work!
 */
export function drawPixelAnimalCharacter(
  ctx: CanvasRenderingContext2D,
  params: {
    x: number;
    y: number;
    animalId: AnimalAvatarId;
    pose: PixelAnimalPose;
    tick: number;
    stepPhase: number;
    facingLeft?: boolean;
    motionPaused: boolean;
    isSelected?: boolean;
    isHovered?: boolean;
  }
) {
  const {
    x,
    y,
    animalId,
    pose,
    tick,
    stepPhase,
    facingLeft = false,
    motionPaused,
    isSelected = false,
    isHovered = false,
  } = params;

  const pal = SPECIES_PALETTES[animalId];
  const s = pose === "sleeping" ? 2.5 : 2.75;
  const ox = Math.round(x);
  const oy = Math.round(y);
  const blink = !motionPaused && (tick + animalId.length * 29) % 190 > 182;
  const wag = motionPaused ? 0 : Math.sin(tick * 0.12 + stepPhase) > 0 ? 0 : -1;
  const typeFrame = motionPaused ? 0 : Math.floor(tick / 7) % 2;

  ctx.save();

  // Selection / Hover crisp RPG underfoot cursor ring
  if (isSelected || isHovered) {
    ctx.strokeStyle = isSelected ? "#c4252d" : "#ffffff";
    ctx.lineWidth = 2;
    ctx.strokeRect(ox - 16, oy - 2, 32, 10);
  }

  // ==================== POSE 1: SLEEPING IN BED ====================
  if (pose === "sleeping") {
    const breathY = motionPaused ? 0 : Math.sin(tick * 0.06 + stepPhase) > 0.3 ? 1 : 0;
    // Animal's head resting cozily on the pillow, tucked under the quilt!
    drawSpeciesHead(ctx, ox, oy + 6 + breathY, animalId, true, false, s);
    // Tiny cute paws peeking over the edge of the white quilt fold
    px(ctx, ox, oy + 6 + breathY, -4, -5, 2, 2, OUTLINE, s);
    px(ctx, ox, oy + 6 + breathY, 2, -5, 2, 2, OUTLINE, s);
    px(ctx, ox, oy + 6 + breathY, -3, -4, 1, 1, pal.belly, s);
    px(ctx, ox, oy + 6 + breathY, 2, -4, 1, 1, pal.belly, s);

    px(ctx, ox, oy, -7, -1, 14, 2, "#fffaf1", s);
    px(ctx, ox, oy, -7, 1, 14, 3, "#c4252d", s);
    px(ctx, ox, oy, -6, 2, 12, 1, "#9e1920", s);
    // Rising crisp pixel "Z z" sleep particles
    if (!motionPaused) {
      const zPhase = (tick + animalId.length * 17) % 90;
      const zAlpha = Math.max(0, 1 - zPhase / 90);
      ctx.save();
      ctx.globalAlpha = zAlpha;
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 9px monospace";
      ctx.fillText("z", ox + 10 + Math.sin(zPhase * 0.1) * 3, oy - 12 - zPhase * 0.25);
      if (zPhase > 30) {
        ctx.fillText("Z", ox + 16, oy - 18 - (zPhase - 30) * 0.28);
      }
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // ==================== POSE 2: WORKING (TYPING AT DESK!) ====================
  if (pose === "working") {
    const focusBob = motionPaused ? 0 : typeFrame === 0 ? 0 : 1;

    // Ground shadow under swivel chair + animal
    ctx.fillStyle = "rgba(18, 12, 10, 0.35)";
    ctx.fillRect(ox - 12, oy + 4, 24, 6);

    // Swivel chair backrest visible slightly behind animal
    px(ctx, ox, oy, -5, -4, 10, 7, OUTLINE, s);
    px(ctx, ox, oy, -4, -3, 8, 5, "#2b2a30", s);
    px(ctx, ox, oy, -1, 3, 2, 3, "#1b1a1f", s);
    px(ctx, ox, oy, -4, 5, 8, 1, "#1b1a1f", s);

    // Wagging tail peeking from side of chair
    drawSpeciesTail(ctx, ox, oy + 2, animalId, wag, s);

    // Seated torso + signature crimson studio scarf/vest
    px(ctx, ox, oy + focusBob, -4, -6, 8, 6, OUTLINE, s);
    px(ctx, ox, oy + focusBob, -3, -5, 6, 4, pal.body, s);
    px(ctx, ox, oy + focusBob, -2, -5, 4, 2, pal.accent, s);

    // Expressive species head looking intently at the laptop screen
    drawSpeciesHead(ctx, ox, oy + focusBob, animalId, false, blink, s);

    // ACTIVELY TYPING PAWS / FLIPPERS / WINGS / TENTACLES reaching forward onto the desk keyboard!
    px(ctx, ox, oy, -7, -4, 14, 3, OUTLINE, s);
    px(ctx, ox, oy, -6, -4, 12, 2, "#6c737f", s);
    for (let key = -5; key < 6; key += 2) px(ctx, ox, oy, key, -4, 1, 1, "#cfd7df", s);
    const leftY = typeFrame === 0 ? -5 : -4;
    const rightY = typeFrame === 0 ? -4 : -5;
    if (animalId === "polvo") {
      // Octopus uses multiple wriggling tentacles on BOTH sides of the keyboard!
      px(ctx, ox, oy, -6, leftY, 3, 2, OUTLINE, s);
      px(ctx, ox, oy, -5, leftY, 2, 1, pal.body, s);
      px(ctx, ox, oy, 3, rightY, 3, 2, OUTLINE, s);
      px(ctx, ox, oy, 3, rightY, 2, 1, pal.body, s);
      px(ctx, ox, oy, -6, -2, 2, 3, pal.bodyShade, s);
      px(ctx, ox, oy, 4, -2, 2, 3, pal.bodyShade, s);
    } else {
      px(ctx, ox, oy, -6, leftY, 3, 2, OUTLINE, s);
      px(ctx, ox, oy, -5, leftY, 2, 1, pal.belly, s);
      px(ctx, ox, oy, 3, rightY, 3, 2, OUTLINE, s);
      px(ctx, ox, oy, 3, rightY, 2, 1, pal.belly, s);
    }

    // Tiny glowing typing sparkles / pixel activity dots above the head
    if (!motionPaused) {
      const sp = (tick + animalId.length * 11) % 36;
      if (sp < 24) {
        ctx.fillStyle = sp % 2 === 0 ? "#8cf0ff" : "#ffdf80";
        ctx.fillRect(ox - 10 + (sp % 5) * 4, oy - 34 - Math.floor(sp / 4), 2, 2);
      }
    }

    ctx.restore();
    return;
  }

  // ==================== POSE 3: READING CABINET (HOLDING OPEN FILE!) ====================
  if (pose === "reading_cabinet") {
    const readNod = motionPaused ? 0 : Math.floor(tick / 18) % 2;

    // Ground shadow
    ctx.fillStyle = "rgba(18, 12, 10, 0.35)";
    ctx.fillRect(ox - 11, oy + 4, 22, 6);

    drawSpeciesTail(ctx, ox, oy + 1, animalId, wag, s);

    // Standing body + legs
    px(ctx, ox, oy, -4, -6, 8, 7, OUTLINE, s);
    px(ctx, ox, oy, -3, -5, 6, 5, pal.body, s);
    px(ctx, ox, oy, -2, -5, 4, 2, pal.accent, s);
    // Feet
    px(ctx, ox, oy, -3, 1, 2, 2, OUTLINE, s);
    px(ctx, ox, oy, 1, 1, 2, 2, OUTLINE, s);

    // Head nodding slightly while reading
    drawSpeciesHead(ctx, ox, oy + readNod, animalId, false, blink, s);

    // OPEN PIXEL DOCUMENT / FOLDER held in paws!
    px(ctx, ox, oy, -6, -5, 6, 5, OUTLINE, s);
    px(ctx, ox, oy, -5, -4, 4, 3, "#ffffff", s);
    px(ctx, ox, oy, -5, -4, 4, 1, "#c4252d", s); // crimson dossier header
    // Tiny text lines on the page
    px(ctx, ox, oy, -4, -2, 2, 1, "#4a4444", s);
    px(ctx, ox, oy, 0, -5, 6, 5, OUTLINE, s);
    px(ctx, ox, oy, 1, -4, 4, 3, "#f6dfb4", s);
    px(ctx, ox, oy, 2, -3, 2, 1, "#855231", s);
    // Paw holding the document + right paw turning page
    px(ctx, ox, oy, -2, -3, 2, 2, pal.belly, s);
    px(ctx, ox, oy, 4, -3 + readNod, 2, 2, pal.belly, s);

    ctx.restore();
    return;
  }

  // ==================== POSE 4: WAITING IN LIVING ROOM (COFFEE MUG!) ====================
  if (pose === "waiting") {
    const sipBob = motionPaused ? 0 : Math.floor(tick / 24) % 2;

    ctx.fillStyle = "rgba(18, 12, 10, 0.3)";
    ctx.fillRect(ox - 10, oy + 3, 20, 5);

    drawSpeciesTail(ctx, ox, oy, animalId, wag, s);
    px(ctx, ox, oy, -4, -6, 8, 6, OUTLINE, s);
    px(ctx, ox, oy, -3, -5, 6, 4, pal.body, s);
    px(ctx, ox, oy, -2, -5, 4, 2, pal.accent, s);

    drawSpeciesHead(ctx, ox, oy, animalId, false, blink, s);

    px(ctx, ox, oy, 6, -4 - sipBob, 2, 2, pal.belly, s);
    // Tiny white porcelain coffee mug held in paw with rising steam
    px(ctx, ox, oy, 3, -5 - sipBob, 4, 4, OUTLINE, s);
    px(ctx, ox, oy, 4, -4 - sipBob, 2, 2, "#ffffff", s);
    px(ctx, ox, oy, 4, -4 - sipBob, 2, 1, "#5c381c", s);
    if (!motionPaused && tick % 24 < 16) {
      px(ctx, ox, oy, 4, -7 - sipBob, 1, 1, "rgba(255,255,255,0.75)", s);
    }

    ctx.restore();
    return;
  }

  // ==================== POSE 5: WALKING (4-FRAME TOP-DOWN RPG WALK CYCLE!) ====================
  const stride = motionPaused ? 0 : Math.sin(stepPhase);
  const walkBob = motionPaused ? 0 : Math.abs(stride) > 0.4 ? -1 : 0;
  const leftLegY = stride > 0.25 ? 0 : 1;
  const rightLegY = stride < -0.25 ? 0 : 1;

  // Ground shadow
  ctx.fillStyle = "rgba(18, 12, 10, 0.35)";
  ctx.fillRect(ox - 11, oy + 4, 22, 6);

  ctx.save();
  if (facingLeft) {
    ctx.translate(ox, 0);
    ctx.scale(-1, 1);
    ctx.translate(-ox, 0);
  }

  drawSpeciesTail(ctx, ox, oy + walkBob, animalId, wag, s);

  // Legs / Tentacles
  if (animalId === "polvo") {
    px(ctx, ox, oy, -5, 0 + leftLegY, 2, 3, OUTLINE, s);
    px(ctx, ox, oy, -2, 0 + rightLegY, 2, 3, OUTLINE, s);
    px(ctx, ox, oy, 1, 0 + leftLegY, 2, 3, OUTLINE, s);
    px(ctx, ox, oy, 4, 0 + rightLegY, 2, 3, OUTLINE, s);
    px(ctx, ox, oy, -4, 0 + leftLegY, 1, 2, pal.body, s);
    px(ctx, ox, oy, -1, 0 + rightLegY, 1, 2, pal.body, s);
    px(ctx, ox, oy, 1, 0 + leftLegY, 1, 2, pal.body, s);
    px(ctx, ox, oy, 4, 0 + rightLegY, 1, 2, pal.body, s);
  } else {
    px(ctx, ox, oy, -3, 0 + leftLegY, 2, 3, OUTLINE, s);
    px(ctx, ox, oy, 1, 0 + rightLegY, 2, 3, OUTLINE, s);
    px(ctx, ox, oy, -3, 1 + leftLegY, 2, 1, pal.bodyShade, s);
    px(ctx, ox, oy, 1, 1 + rightLegY, 2, 1, pal.bodyShade, s);
  }

  // Torso + Crimson Scarf/Vest
  px(ctx, ox, oy + walkBob, -4, -6, 8, 7, OUTLINE, s);
  px(ctx, ox, oy + walkBob, -3, -5, 6, 5, pal.body, s);
  px(ctx, ox, oy + walkBob, -2, -4, 4, 3, pal.belly, s);
  px(ctx, ox, oy + walkBob, -3, -5, 6, 2, pal.accent, s);

  // Swinging arms / wings / flippers
  const armSwing = stride > 0 ? 1 : 0;
  px(ctx, ox, oy + walkBob, -5, -4 + armSwing, 2, 3, OUTLINE, s);
  px(ctx, ox, oy + walkBob, 3, -4 + (1 - armSwing), 2, 3, OUTLINE, s);
  px(ctx, ox, oy + walkBob, -4, -3 + armSwing, 1, 2, pal.body, s);
  px(ctx, ox, oy + walkBob, 3, -3 + (1 - armSwing), 1, 2, pal.body, s);

  // Expressive Head
  drawSpeciesHead(ctx, ox, oy + walkBob, animalId, false, blink, s);

  ctx.restore();
  ctx.restore();
}