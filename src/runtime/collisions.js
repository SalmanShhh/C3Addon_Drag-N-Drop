// ---------------------------------------------------------------------------
// Moving a dragged object without passing through solids.
//
// Everything is worked out by placing the object and asking the engine's own
// testOverlapSolid(), so collision polygons, rotation, tilemaps and solid
// collision filter tags all behave the way they do for Construct's behaviors.
// ---------------------------------------------------------------------------

const MAX_STEPS = 512; // most samples along one move; a longer move finishes next tick
const MAX_SLIDES = 8; // most surfaces to slide along in one tick
const PRECISION = 0.005; // how close to a surface the object stops, in pixels
const PROBE = 4; // how far to look when working out which way a surface runs
const MIN_MOVE = 0.05; // moves shorter than this are not worth sliding for
const ESCAPE_ANGLES = 24;
const TOUCH = 0.1; // how much smaller an object is made to ignore touching edges

const HALF_TURN = Math.PI;
const QUARTER_TURN = Math.PI / 2;
const DEGREE = Math.PI / 180;

// Angles tried either side of a blocked move, and the limit that still makes
// progress. The last one is past 90 so that a surface at 89.9 is still found.
const DEFLECTIONS = [15, 30, 45, 60, 75, 95].map((degrees) => degrees * DEGREE);
const MAX_DEFLECTION = 89.99 * DEGREE;
const LEVEL_DIRECTIONS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// Leans a slide away from the surface so it does not bump along it.
const SLIDE_LEAN = 0.15 * DEGREE;

function place(inst, x, y) {
  inst.x = x;
  inst.y = y;
}

function isBlockedAt(inst, x, y) {
  place(inst, x, y);
  return !!inst.testOverlapSolid();
}

function shortestSide(inst) {
  return Math.min(Math.abs(inst.width), Math.abs(inst.height));
}

// Construct counts edges that only touch as overlapping, which would hold an
// object that exactly fits its gap or grid cell. Runs the callback with the
// object very slightly smaller, so that touching does not count.
function ignoringTouch(inst, callback) {
  const { width, height } = inst;
  if (shortestSide(inst) <= TOUCH * 2) return callback();
  inst.width = width - Math.sign(width) * TOUCH;
  inst.height = height - Math.sign(height) * TOUCH;
  try {
    return callback();
  } finally {
    inst.width = width;
    inst.height = height;
  }
}

// Moves in a straight line and stops at the last clear point before a solid.
// The samples are closer together than the object is wide, so it cannot skip
// over a thin wall. Returns true if a solid was in the way.
function moveStraight(inst, toX, toY) {
  const fromX = inst.x;
  const fromY = inst.y;
  const distance = Math.hypot(toX - fromX, toY - fromY);
  if (distance === 0) return false;

  const dirX = (toX - fromX) / distance;
  const dirY = (toY - fromY) / distance;
  const step = Math.max(1, Math.min(8, shortestSide(inst) / 4));
  const count = Math.min(MAX_STEPS, Math.ceil(distance / step));

  for (let i = 1; i <= count; i++) {
    const end = i * step >= distance;
    const x = end ? toX : fromX + dirX * i * step;
    const y = end ? toY : fromY + dirY * i * step;
    if (!isBlockedAt(inst, x, y)) continue;

    let clear = (i - 1) * step;
    let blocked = Math.min(i * step, distance);
    while (blocked - clear > PRECISION) {
      const middle = (clear + blocked) / 2;
      if (isBlockedAt(inst, fromX + dirX * middle, fromY + dirY * middle)) {
        blocked = middle;
      } else {
        clear = middle;
      }
    }
    place(inst, fromX + dirX * clear, fromY + dirY * clear);
    return true;
  }
  return false;
}

// The direction to carry on in after a solid blocked the way to (toX, toY): the
// smallest turn that is clear. Returns a unit vector, or null for a dead end.
function findSlideDirection(inst, toX, toY) {
  const { x, y } = inst;
  const forward = Math.atan2(toY - y, toX - x);
  const probe = Math.min(PROBE, Math.max(1, shortestSide(inst)));
  const isClear = (angle) =>
    !isBlockedAt(inst, x + Math.cos(angle) * probe, y + Math.sin(angle) * probe);

  let best = null;
  for (const side of [1, -1]) {
    let blocked = 0;
    for (const deflection of DEFLECTIONS) {
      if (!isClear(forward + side * deflection)) {
        blocked = deflection;
        continue;
      }
      let clear = deflection;
      for (let i = 0; i < 9; i++) {
        const middle = (clear + blocked) / 2;
        if (isClear(forward + side * middle)) clear = middle;
        else blocked = middle;
      }
      if (best === null || clear < best.turn) best = { turn: clear, side };
      break;
    }
  }

  let direction = null;
  if (best !== null && best.turn + SLIDE_LEAN < MAX_DEFLECTION) {
    const angle = forward + best.side * (best.turn + SLIDE_LEAN);
    direction = [Math.cos(angle), Math.sin(angle)];
  }
  // Most walls are level or upright: follow those exactly. This also finds the
  // way along a corridor the object only just fits, which the search steps over.
  let levelTurn = best === null ? MAX_DEFLECTION : best.turn + DEGREE;
  for (const [levelX, levelY] of LEVEL_DIRECTIONS) {
    const cos = Math.cos(forward) * levelX + Math.sin(forward) * levelY;
    const turn = Math.acos(Math.max(-1, Math.min(1, cos)));
    if (turn >= Math.min(levelTurn, MAX_DEFLECTION)) continue;
    if (isBlockedAt(inst, x + levelX * probe, y + levelY * probe)) continue;
    levelTurn = turn;
    direction = [levelX, levelY];
  }
  place(inst, x, y);
  return direction;
}

// Moves toward (toX, toY), gliding along any solid in the way. When the speed is
// limited, (toX, toY) is only this tick's part of the way to (aimX, aimY), and
// the object glides toward that at the same speed.
function moveSliding(inst, toX, toY, aimX, aimY) {
  let { x, y } = inst;
  const isLimited = aimX !== toX || aimY !== toY;
  let budget = isLimited ? Math.hypot(toX - x, toY - y) : Infinity;
  const spend = () => {
    budget -= Math.hypot(inst.x - x, inst.y - y);
    ({ x, y } = inst);
  };

  if (!moveStraight(inst, toX, toY)) return false;
  spend();

  for (let i = 0; i < MAX_SLIDES && budget > PRECISION; i++) {
    const direction = findSlideDirection(inst, aimX, aimY);
    if (direction === null) break;
    const wanted = (aimX - x) * direction[0] + (aimY - y) * direction[1];
    if (wanted < MIN_MOVE) break;
    const along = Math.min(wanted, budget);
    moveStraight(inst, x + direction[0] * along, y + direction[1] * along);
    spend();

    // Past the end of the surface the way may be clear again.
    const distance = Math.hypot(aimX - x, aimY - y);
    const part = distance > budget ? Math.max(0, budget) / distance : 1;
    const isBlocked = moveStraight(
      inst,
      part === 1 ? aimX : x + (aimX - x) * part,
      part === 1 ? aimY : y + (aimY - y) * part
    );
    spend();
    if (!isBlocked) break;
  }
  return true;
}

// With Directions set to 4 or 8, a blocked object may only turn onto the
// horizontal or vertical part of the way to its goal.
function moveAlongAxes(inst, budget, goalX, goalY) {
  const { x, y } = inst;
  const dx = Math.max(-budget, Math.min(budget, goalX - x));
  const dy = Math.max(-budget, Math.min(budget, goalY - y));
  const moves = [[x + dx, y], [x, y + dy]];
  if (Math.abs(dy) > Math.abs(dx)) moves.reverse();
  for (const [toX, toY] of moves) {
    moveStraight(inst, toX, toY);
    if (Math.hypot(inst.x - x, inst.y - y) >= MIN_MOVE) return;
    place(inst, x, y);
  }
}

function escapeAngles(directions) {
  switch (directions) {
    case "up_down":
      return [-QUARTER_TURN, QUARTER_TURN];
    case "left_right":
      return [0, HALF_TURN];
    default: {
      const count = { four_dir: 4, eight_dir: 8 }[directions] || ESCAPE_ANGLES;
      return Array.from({ length: count }, (_, i) => (i / count) * 2 * HALF_TURN);
    }
  }
}

// Moves an object that is inside a solid to the nearest clear spot, up to its
// own size away. Returns false, leaving it where it was, if there is none.
function escapeSolids(inst, directions) {
  const { x, y } = inst;
  const longest = Math.max(Math.abs(inst.width), Math.abs(inst.height));
  const step = Math.max(1, shortestSide(inst) / 8);
  const isClear = (angle, distance) =>
    !isBlockedAt(inst, x + Math.cos(angle) * distance, y + Math.sin(angle) * distance);
  // Distance to the surface at an angle that is known to be clear at `clear`.
  const refine = (angle, blocked, clear) => {
    while (clear - blocked > PRECISION) {
      const middle = (clear + blocked) / 2;
      if (isClear(angle, middle)) clear = middle;
      else blocked = middle;
    }
    return clear;
  };

  const angles = escapeAngles(directions);
  for (let ring = step; ring < longest + step; ring += step) {
    let best = null;
    for (const angle of angles) {
      if (!isClear(angle, ring)) continue;
      const distance = refine(angle, ring - step, ring);
      if (best === null || distance < best.distance) best = { angle, distance };
    }
    if (best === null) continue;

    // Home in on the true shortest way out of an angled surface.
    if (directions === "free") {
      let span = HALF_TURN / ESCAPE_ANGLES;
      for (let i = 0; i < 6; i++, span /= 2) {
        for (const angle of [best.angle - span, best.angle + span]) {
          if (!isClear(angle, best.distance)) continue;
          const distance = refine(angle, 0, best.distance);
          if (distance < best.distance) best = { angle, distance };
        }
      }
    }
    place(
      inst,
      x + Math.cos(best.angle) * best.distance,
      y + Math.sin(best.angle) * best.distance
    );
    return true;
  }
  place(inst, x, y);
  return false;
}

// Combo params arrive as a 0-based index at runtime; script can pass the name.
const COLLISION_MODES = ["none", "slide", "stop", "push_out"];

export function normalizeCollisions(value) {
  if (COLLISION_MODES.includes(value)) return value;
  return COLLISION_MODES[Number(value)] || "none";
}

// Whether the object could go straight to a point without touching a solid.
export function canReach(inst, x, y, mode) {
  if (mode === "none") return true;
  const fromX = inst.x;
  const fromY = inst.y;
  const reached = ignoringTouch(inst, () =>
    mode === "push_out" ? !isBlockedAt(inst, x, y) : !moveStraight(inst, x, y)
  );
  place(inst, fromX, fromY);
  return reached;
}

// One move from a clear position, keeping to the allowed directions.
function moveFromClear(inst, toX, toY, options) {
  const { mode, directions, aimX, aimY, goalX, goalY } = options;
  if (directions === "free" && mode !== "stop") {
    return moveSliding(inst, toX, toY, aimX, aimY);
  }
  const { x, y } = inst;
  if (!moveStraight(inst, toX, toY)) return false;
  if (
    mode !== "stop" &&
    (directions === "four_dir" || directions === "eight_dir") &&
    Math.hypot(inst.x - x, inst.y - y) < MIN_MOVE
  ) {
    moveAlongAxes(inst, Math.hypot(toX - x, toY - y), goalX, goalY);
  }
  return true;
}

// Moves the object as far toward (toX, toY) as the solids allow. Returns true
// if a solid was in the way. Options:
//   mode          "slide", "stop" or "push_out"
//   directions    the Directions setting, which every correction respects
//   aimX, aimY    where to slide to: (toX, toY), or if the speed is limited, the
//                 end of the move that (toX, toY) is part of
//   goalX, goalY  where the drag wants the object to end up, which can be past
//                 this tick's move and outside the allowed directions
//   toCell        in Grid mode, rounds an [x, y] position to its cell
export function moveAroundSolids(inst, toX, toY, options) {
  const { x, y } = inst;
  const move = () => moveBetweenSolids(inst, toX, toY, options);
  // Grid cells usually sit edge to edge with walls. Otherwise only ignore
  // touching if the object already does, so that it comes to rest clear.
  const isTouching =
    isBlockedAt(inst, x, y) && ignoringTouch(inst, () => !isBlockedAt(inst, x, y));
  return options.toCell || isTouching ? ignoringTouch(inst, move) : move();
}

function moveBetweenSolids(inst, toX, toY, options) {
  const { mode, directions, toCell } = options;
  const { x: fromX, y: fromY } = inst;
  let hit;

  if (mode === "push_out") {
    if (!isBlockedAt(inst, toX, toY)) return false;
    hit = true;
    if (!escapeSolids(inst, directions)) {
      // Too deep to push out, so approach from where the object was instead.
      place(inst, fromX, fromY);
      moveFromClear(inst, toX, toY, options);
    }
  } else {
    // The drag may begin inside a solid, or a solid may move into the object.
    const wasInside = isBlockedAt(inst, fromX, fromY);
    if (wasInside && !escapeSolids(inst, directions)) {
      // Buried: let it be dragged out rather than hold it there for good.
      place(inst, toX, toY);
      return false;
    }
    hit = moveFromClear(inst, toX, toY, options) || wasInside;
  }

  // A blocked object rests on the last cell it reached, not between cells.
  if (hit && toCell) {
    const [cellX, cellY] = toCell(inst.x, inst.y);
    if (moveStraight(inst, cellX, cellY)) place(inst, fromX, fromY);
  }
  return hit;
}
