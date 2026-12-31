import { id, addonType } from "../../config.caw.js";
import AddonTypeMap from "../../template/addonTypeMap.js";
import {
  canReach,
  moveAroundSolids,
  normalizeCollisions,
} from "./collisions.js";
import {
  addDropper,
  countOthersInSlot,
  findFreeSlot,
  findSlotInRange,
  hasTags,
  isInSlot,
  locateSlot,
  parseTags,
  positionInSlot,
  removeDropper,
  slotKey,
  slotPosition,
} from "./dropSlots.js";
import {
  addPointerDragger,
  getPointerPosition,
  removePointerDragger,
} from "./pointerDrag.js";

// How many recent drag-point velocity samples feed the throw average.
const MAX_HISTORY = 8;
const QUARTER_TURN = Math.PI / 4;

// ---------------------------------------------------------------------------
// Small stateless helpers keep the drag logic readable and easy to tweak.
// ---------------------------------------------------------------------------

function safeNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// Combo params arrive as a 0-based index at runtime; accept the string form too
// so the same setters work when called from the addon's script interface.
function normalizeGrabMode(value) {
  // ["keep_offset", "center_on_point"]
  if (value === 1 || value === "1" || value === "center_on_point") {
    return "center_on_point";
  }
  return "keep_offset";
}

// Directions follow the 8Direction / VectorCursor style: a free 360 default
// plus single-axis and snapped multi-direction locks.
// ["free", "up_down", "left_right", "four_dir", "eight_dir"]
function normalizeDirections(value) {
  switch (value) {
    case 1:
    case "1":
    case "up_down":
      return "up_down";
    case 2:
    case "2":
    case "left_right":
      return "left_right";
    case 3:
    case "3":
    case "four_dir":
      return "four_dir";
    case 4:
    case "4":
    case "eight_dir":
      return "eight_dir";
    default:
      return "free";
  }
}

function normalizeEndAction(value) {
  // ["drop", "cancel"] for break distance and ["release", "cancel"] for Drop
  if (value === 1 || value === "1" || value === "cancel") {
    return "cancel";
  }
  return value === "release" ? "release" : "drop";
}

function normalizeSnapMode(value) {
  // ["radius", "overlap"]
  if (value === 1 || value === "1" || value === "overlap") {
    return "overlap";
  }
  return "radius";
}

// ["instant", "speed", "spring", "grid"]
function normalizeFollowMode(value) {
  switch (value) {
    case 1: case "1": case "speed":  return "speed";
    case 2: case "2": case "spring": return "spring";
    case 3: case "3": case "grid":   return "grid";
    default:                          return "instant";
  }
}

// Quantizes a coordinate to the nearest tile-grid line of the given cell size,
// offset by origin. A cell size <= 0 leaves the value unchanged (axis is free).
function snapToGrid(value, cell, origin) {
  if (!(cell > 0)) return value;
  return Math.round((value - origin) / cell) * cell + origin;
}

// Rounds a movement step (dx, dy) to the chosen direction set by snapping the
// step's direction and projecting onto it. This rounds the way the drag is
// actually moving this tick, so the object travels in 4 / 8 direction lines.
function constrainStep(dx, dy, mode) {
  switch (mode) {
    case "up_down":
      return [0, dy];
    case "left_right":
      return [dx, 0];
    case "four_dir":
      // Move along whichever cardinal axis this step leans toward most.
      return Math.abs(dx) >= Math.abs(dy) ? [dx, 0] : [0, dy];
    case "eight_dir": {
      if (dx === 0 && dy === 0) return [0, 0];
      // Snap the step's angle to the nearest 45 degrees, then project onto it.
      const snapped = Math.round(Math.atan2(dy, dx) / QUARTER_TURN) * QUARTER_TURN;
      const cos = Math.cos(snapped);
      const sin = Math.sin(snapped);
      const magnitude = dx * cos + dy * sin;
      return [cos * magnitude, sin * magnitude];
    }
    default:
      return [dx, dy];
  }
}

export default function (parentClass) {
  return class extends parentClass {
    constructor() {
      super();
      // `this.instance` is null here, so only touch primitives, Maps, and
      // _getInitProperties(). Per-tick work happens in _tick().
      this._setTicking(true);
      this.events = {};

      // The Properties Panel exposes a small set of common defaults; every one
      // can still be overridden at runtime through its action.
      // NOTE: order must match the properties array in config.caw.js, where
      // "Enabled" is intentionally kept last.
      const properties = this._getInitProperties() || [];
      this._pointerDrag     = properties[0] === 1; // ["events", "pointer"]
      this._directions      = normalizeDirections(properties[1]);
      this._collisions      = normalizeCollisions(properties[2]);
      this._breakDistance   = Math.max(0, safeNumber(properties[3], 0));
      this._followMode      = normalizeFollowMode(properties[4]);
      this._followSpeed     = Math.max(0, safeNumber(properties[5], 0));
      this._springStiffness = Math.max(0, safeNumber(properties[6], 0));
      this._springDamping   = Math.max(0, safeNumber(properties[7], 0));
      this._gridW           = Math.max(0, safeNumber(properties[8], 32));
      this._gridH           = Math.max(0, safeNumber(properties[9], 32));
      this._gridOriginX     = safeNumber(properties[10], 0);
      this._gridOriginY     = safeNumber(properties[11], 0);
      this._snapRadius      = Math.max(0, safeNumber(properties[12], 0)); // Slot Range: for the slots, the magnet and the old snap targets
      this._magnetStrength  = clamp(safeNumber(properties[13], 0), 0, 1); // 0 = no pull while dragging
      this._snapMode        = "radius"; // or "overlap"; only for the old snap targets
      this._enabled         = properties[14] !== false;

      // Break action is action-driven only (no panel row); defaults to drop.
      this._breakAction = "drop";

      // Drag lifecycle state.
      this._dragging = false;
      // UID of an object the drag point is glued to each tick, or -1 for a
      // free point (StartDragAtObject sets this; manual point updates clear it).
      this._followUid = -1;
      // Pointer that is dragging this object, or null when events are in control.
      this._pointerId = null;
      this._dragPointX = 0;
      this._dragPointY = 0;
      this._prevDragPointX = 0;
      this._prevDragPointY = 0;

      // Grab mode offset (object position minus drag point at grab time).
      this._grabOffsetX = 0;
      this._grabOffsetY = 0;

      // Live measurement.
      this._distanceFromPoint = 0;

      // Throw measurement + override.
      this._throwVelX = 0;
      this._throwVelY = 0;
      this._throwSpeed = 0;
      this._overrideThrowVelX = 0;
      this._overrideThrowVelY = 0;
      this._hasThrowOverride = false;
      this._history = [];
      this._historyCursor = 0;

      // Spring-physics follow state.
      this._springVelX = 0;
      this._springVelY = 0;

      // Whether a solid was in the way on the last tick.
      this._hitSolid = false;

      // Why the last drag ended: "manual" or "broke_distance".
      this._dropReason = "manual";

      // Snap / magnet (homing) state. Inactive until a target is registered.
      this._snapPositions = []; // [{ x, y }]
      this._snapUids = new Set(); // registered target instance UIDs
      this._isSnapping = false; // within snap radius of a target this tick
      this._snapTargetX = 0;
      this._snapTargetY = 0;
      this._snappedUid = -1; // UID snapped to on the last drop, or -1

      // Drop slot state.
      this._slots = new Map(); // key -> the slots this object can be dropped into
      this._slotKey = null; // key of the slot the object was last put in, or null
    }

    _postCreate() {
      addDropper(this);
      // Runs after the attached object finishes creation, before the first
      // _tick(). Seed the drag point at the object's position so expressions
      // read sensible values before any drag starts.
      if (this.instance) {
        this._dragPointX = safeNumber(this.instance.x, 0);
        this._dragPointY = safeNumber(this.instance.y, 0);
        this._prevDragPointX = this._dragPointX;
        this._prevDragPointY = this._dragPointY;
        this._snapTargetX = this._dragPointX;
        this._snapTargetY = this._dragPointY;
        if (this._pointerDrag) addPointerDragger(this);
      }
    }

    // -----------------------------------------------------------------------
    // Trigger / script-event plumbing
    // -----------------------------------------------------------------------

    _trigger(method) {
      this.dispatch(method);
      super._trigger(self.C3[AddonTypeMap[addonType]][id].Cnds[method]);
    }

    on(tag, callback, options) {
      if (!this.events[tag]) {
        this.events[tag] = [];
      }
      this.events[tag].push({ callback, options });
    }

    off(tag, callback) {
      if (this.events[tag]) {
        this.events[tag] = this.events[tag].filter(
          (event) => event.callback !== callback
        );
      }
    }

    dispatch(tag) {
      if (this.events[tag]) {
        this.events[tag].forEach((event) => {
          if (event.options && event.options.params) {
            const fn = self.C3[AddonTypeMap[addonType]][id].Cnds[tag];
            if (fn && !fn.call(this, ...event.options.params)) {
              return;
            }
          }
          event.callback();
          if (event.options && event.options.once) {
            this.off(tag, event.callback);
          }
        });
      }
    }

    // -----------------------------------------------------------------------
    // Per-tick drag update
    // -----------------------------------------------------------------------

    _tick() {
      if (!this._enabled || !this._dragging || !this.instance) {
        return;
      }

      // Glued drag: keep the drag point on the followed object so the dragged
      // object sticks to a moving target. If that object is gone, fall back to
      // a fixed-point drag at the last known position.
      if (this._followUid !== -1) {
        const followed = this._getInstanceByUid(this._followUid);
        if (followed) {
          this._dragPointX = safeNumber(followed.x, this._dragPointX);
          this._dragPointY = safeNumber(followed.y, this._dragPointY);
        } else {
          this._followUid = -1;
        }
      }

      // Mouse / touch drag: follow the pointer that picked the object up.
      if (this._pointerId !== null) {
        const position = getPointerPosition(this, this._pointerId);
        if (position) {
          this._dragPointX = safeNumber(position[0], this._dragPointX);
          this._dragPointY = safeNumber(position[1], this._dragPointY);
        }
      }

      // Per-instance dt respects any timeScale the developer set on the object.
      const dt = safeNumber(this.instance.dt, 0);

      // Resolve the target from the drag point and the grab offset.
      const goalX = this._dragPointX + this._grabOffsetX;
      const goalY = this._dragPointY + this._grabOffsetY;
      let targetX = goalX;
      let targetY = goalY;

      // Direction lock: round THIS tick's movement (from the object toward the
      // target) to the allowed direction set, so the drag travels in 4/8 lines.
      if (this._directions !== "free") {
        const [cdx, cdy] = constrainStep(
          targetX - this.instance.x,
          targetY - this.instance.y,
          this._directions
        );
        targetX = this.instance.x + cdx;
        targetY = this.instance.y + cdy;
      }

      // Grid follow mode: quantize the target to the nearest tile-grid cell
      // first, so the magnet below can still pull it off-grid toward a snap
      // target. This keeps snapping working the same in every follow mode.
      if (this._followMode === "grid") {
        [targetX, targetY] = this._toCell(targetX, targetY);
      }

      // Magnet: bias the target toward the nearest slot in range. Applied for
      // every follow mode (including grid, after the quantization above).
      if (this._snapRadius > 0 && this._magnetStrength > 0) {
        const near = this._findMagnetTarget(targetX, targetY);
        if (near) {
          const proximity = clamp(1 - near.dist / this._snapRadius, 0, 1);
          const factor = clamp(this._magnetStrength * proximity, 0, 1);
          targetX += (near.x - targetX) * factor;
          targetY += (near.y - targetY) * factor;
        }
      }

      // Mode-dispatched movement: each mode decides where the object goes this
      // tick. "instant" and "grid" go straight to the target (grid was already
      // quantized above).
      const fromX = this.instance.x;
      const fromY = this.instance.y;
      let nextX = targetX;
      let nextY = targetY;
      switch (this._followMode) {
        case "spring": {
          nextX = fromX;
          nextY = fromY;
          if (dt > 0) {
            // Semi-implicit Euler: update velocity first, then position.
            // Hooke's law restoring force minus viscous damping.
            const ax = this._springStiffness * (targetX - fromX) - this._springDamping * this._springVelX;
            const ay = this._springStiffness * (targetY - fromY) - this._springDamping * this._springVelY;
            this._springVelX += ax * dt;
            this._springVelY += ay * dt;
            nextX += this._springVelX * dt;
            nextY += this._springVelY * dt;
          }
          break;
        }
        case "speed": {
          if (this._followSpeed > 0 && dt > 0) {
            const dx = targetX - fromX;
            const dy = targetY - fromY;
            const dist = Math.hypot(dx, dy);
            const maxStep = this._followSpeed * dt;
            if (dist > maxStep && dist > 1e-6) {
              const ratio = maxStep / dist;
              nextX = fromX + dx * ratio;
              nextY = fromY + dy * ratio;
            }
          }
          break;
        }
      }

      const hadHitSolid = this._hitSolid;
      this._hitSolid = false;
      if (this._collisions === "none") {
        // SDK v2 position setters invalidate the bounding box automatically.
        this.instance.x = nextX;
        this.instance.y = nextY;
      } else {
        this._hitSolid = moveAroundSolids(this.instance, nextX, nextY, {
          mode: this._collisions,
          directions: this._directions,
          aimX: this._followMode === "speed" ? targetX : nextX,
          aimY: this._followMode === "speed" ? targetY : nextY,
          goalX,
          goalY,
          toCell: this._followMode === "grid" ? (x, y) => this._toCell(x, y) : null,
        });
      }

      // What a solid left of this tick's speed. Being pushed out can move the
      // object further than it was going, which must not speed it up.
      let blockedVelX = 0;
      let blockedVelY = 0;
      if (this._hitSolid && dt > 0) {
        const movedX = this.instance.x - fromX;
        const movedY = this.instance.y - fromY;
        const moved = Math.hypot(movedX, movedY);
        const wanted = Math.hypot(nextX - fromX, nextY - fromY);
        const scale = moved > wanted ? wanted / moved : 1;
        blockedVelX = (movedX * scale) / dt;
        blockedVelY = (movedY * scale) / dt;
        this._springVelX = blockedVelX;
        this._springVelY = blockedVelY;
      }

      // Gap between the object and the drag point; grows when the object cannot
      // keep up (a slow follow speed and a fast-moving drag point).
      this._distanceFromPoint = Math.hypot(
        this.instance.x - this._dragPointX,
        this.instance.y - this._dragPointY
      );

      // Live snap state for the Is Snapping condition and SnapTarget expressions.
      this._updateSnapState();

      // Sample velocity for throw: spring mode and an object held back by a
      // solid use the object's own velocity (physically correct); otherwise the
      // drag-point delta (hand speed).
      if (dt > 0) {
        if (this._hitSolid) {
          this._recordVelocity(blockedVelX, blockedVelY);
        } else if (this._followMode === "spring") {
          this._recordVelocity(this._springVelX, this._springVelY);
        } else {
          this._recordVelocity(
            (this._dragPointX - this._prevDragPointX) / dt,
            (this._dragPointY - this._prevDragPointY) / dt
          );
        }
      }
      this._prevDragPointX = this._dragPointX;
      this._prevDragPointY = this._dragPointY;

      if (this._hitSolid && !hadHitSolid) {
        this._trigger("OnHitSolid");
      }

      // Tear-free model: once the gap outgrows the break distance, end the drag.
      if (this._breakDistance > 0 && this._distanceFromPoint > this._breakDistance) {
        this._endDrag(this._breakAction !== "cancel", "broke_distance");
      }
    }

    _toCell(x, y) {
      return [
        snapToGrid(x, this._gridW, this._gridOriginX),
        snapToGrid(y, this._gridH, this._gridOriginY),
      ];
    }

    // -----------------------------------------------------------------------
    // Snap targets. Drop slots replaced them, but projects made with version
    // 1.4 or older still use their actions, which are deprecated.
    // -----------------------------------------------------------------------

    _getInstanceByUid(uid) {
      const runtime = this.runtime;
      if (runtime && typeof runtime.getInstanceByUid === "function") {
        return runtime.getInstanceByUid(uid);
      }
      return null;
    }

    _hasSnapTargets() {
      return this._snapPositions.length > 0 || this._snapUids.size > 0;
    }

    // Nearest registered snap target to (x, y): { x, y, uid, dist } or null.
    // Used by the magnet, which is always distance-based.
    _findNearestSnap(x, y) {
      let best = null;

      for (const point of this._snapPositions) {
        const dist = Math.hypot(x - point.x, y - point.y);
        if (!best || dist < best.dist) {
          best = { x: point.x, y: point.y, uid: -1, dist };
        }
      }

      for (const uid of this._snapUids) {
        if (this.instance && uid === this.instance.uid) continue; // never snap to self
        const target = this._getInstanceByUid(uid);
        if (!target) {
          continue;
        }
        const tx = safeNumber(target.x, 0);
        const ty = safeNumber(target.y, 0);
        const dist = Math.hypot(x - tx, y - ty);
        if (!best || dist < best.dist) {
          best = { x: tx, y: ty, uid, dist };
        }
      }

      return best;
    }

    // Nearest target that is currently a valid snap, honouring the snap mode:
    // "radius" tests the object's distance to the target; "overlap" tests a
    // collision at the drag position (the drag point inside a target object, or
    // the dragged object overlapping it). With collisions on, a target behind or
    // inside a solid does not count. Returns { x, y, uid, dist } or null.
    _findActiveSnap() {
      if (!this.instance || !this._hasSnapTargets()) {
        return null;
      }
      const overlap = this._snapMode === "overlap";
      // Radius mode needs a radius; overlap mode works without one.
      if (!overlap && this._snapRadius <= 0) {
        return null;
      }

      const refX = overlap ? this._dragPointX : this.instance.x;
      const refY = overlap ? this._dragPointY : this.instance.y;
      let best = null;
      const consider = (tx, ty, uid, active) => {
        if (!active || !canReach(this.instance, tx, ty, this._collisions)) return;
        const dist = Math.hypot(refX - tx, refY - ty);
        if (!best || dist < best.dist) {
          best = { x: tx, y: ty, uid, dist };
        }
      };

      for (const point of this._snapPositions) {
        const active = overlap
          ? this._dragPointWithinRadius(point.x, point.y) ||
            this._objectContains(point.x, point.y)
          : Math.hypot(this.instance.x - point.x, this.instance.y - point.y) <=
            this._snapRadius;
        consider(point.x, point.y, -1, active);
      }

      for (const uid of this._snapUids) {
        if (uid === this.instance.uid) continue; // never snap to self
        const target = this._getInstanceByUid(uid);
        if (!target) continue;
        const tx = safeNumber(target.x, 0);
        const ty = safeNumber(target.y, 0);
        const active = overlap
          ? (typeof target.containsPoint === "function" &&
              target.containsPoint(this._dragPointX, this._dragPointY)) ||
            (typeof this.instance.testOverlap === "function" &&
              this.instance.testOverlap(target))
          : Math.hypot(this.instance.x - tx, this.instance.y - ty) <=
            this._snapRadius;
        consider(tx, ty, uid, active);
      }

      return best;
    }

    _dragPointWithinRadius(x, y) {
      if (this._snapRadius <= 0) return false;
      return Math.hypot(this._dragPointX - x, this._dragPointY - y) <= this._snapRadius;
    }

    _objectContains(x, y) {
      return (
        typeof this.instance.containsPoint === "function" &&
        this.instance.containsPoint(x, y)
      );
    }

    _updateSnapState() {
      const active = this._findActiveSnap();
      if (active) {
        this._snapTargetX = active.x;
        this._snapTargetY = active.y;
        this._isSnapping = true;
        return;
      }

      this._isSnapping = false;
      // Show the nearest target for live feedback (highlighting the drop slot).
      if (!this.instance) {
        return;
      }
      const refX = this._snapMode === "overlap" ? this._dragPointX : this.instance.x;
      const refY = this._snapMode === "overlap" ? this._dragPointY : this.instance.y;
      const nearest = this._hasSnapTargets() ? this._findNearestSnap(refX, refY) : null;
      this._snapTargetX = nearest ? nearest.x : this.instance.x;
      this._snapTargetY = nearest ? nearest.y : this.instance.y;
    }

    // -----------------------------------------------------------------------
    // Drop slots
    // -----------------------------------------------------------------------

    _locateSlot(slot) {
      return locateSlot(slot, this.instance, (uid) => this._getInstanceByUid(uid));
    }

    _locateEnabledSlots() {
      return [...this._slots.values()]
        .filter((slot) => slot.enabled)
        .map((slot) => this._locateSlot(slot))
        .filter(Boolean);
    }

    _findFreeSlot(pointer, range) {
      return findFreeSlot(this.instance, this._locateEnabledSlots(), pointer, range);
    }

    // What the magnet pulls an object at (x, y) toward: the nearest free slot or
    // old snap target in range, as { x, y, dist }, or null.
    _findMagnetTarget(x, y) {
      const range = this._snapRadius;
      const slot = findSlotInRange(this.instance, this._locateEnabledSlots(), x, y, range);
      const snap = this._findNearestSnap(x, y);
      if (!snap || snap.dist > range) return slot;
      return slot && slot.dist <= snap.dist ? slot : snap;
    }

    // The slot a drop would put the object in now, or null.
    _findDropSlot(usePointer) {
      const pointer = usePointer ? [this._dragPointX, this._dragPointY] : null;
      const slot = this._findFreeSlot(pointer, this._snapRadius);
      if (!slot) return null;
      const [x, y] = positionInSlot(this.instance, slot);
      return canReach(this.instance, x, y, this._collisions) ? slot : null;
    }

    // The slot the object is in, or null. It leaves when a drag picks it up or
    // when events move it away.
    _restingSlot() {
      if (this._slotKey === null || this._dragging || !this.instance) return null;
      const stored = this._slots.get(this._slotKey);
      const slot = stored && this._locateSlot(stored);
      if (slot && isInSlot(this.instance, slot)) return slot;
      this._slotKey = null;
      return null;
    }

    // An object that already lies on a free slot counts as being in it. Being in
    // range is not enough, because it is not moved into the slot.
    _settleInSlot() {
      if (this._dragging || this._restingSlot()) return;
      this._slotKey = this._findFreeSlot(null, 1)?.key ?? null;
    }

    // The slot the object is in or, while dragging, would go into.
    _currentSlot() {
      return this._dragging ? this._findDropSlot(true) : this._restingSlot();
    }

    _getSlotUid() {
      return this._currentSlot()?.uid ?? -1;
    }

    _getSlotTags() {
      return this._currentSlot()?.tags.join(" ") ?? "";
    }

    // How many objects are in that slot, with this one if it is in it.
    _getSlotCount() {
      const slot = this._currentSlot();
      if (!slot) return 0;
      return countOthersInSlot(slot, this.instance) + (this._dragging ? 0 : 1);
    }

    _isOverSlotWithTags(tags) {
      const slot = this._dragging ? this._findDropSlot(true) : null;
      return slot !== null && hasTags(slot, tags);
    }

    _isInSlotWithTags(tags) {
      const slot = this._restingSlot();
      return slot !== null && hasTags(slot, tags);
    }

    _getSlotPosition() {
      const slot = this._currentSlot();
      return slot ? slotPosition(slot, this.instance.layer) : [0, 0];
    }

    // -----------------------------------------------------------------------
    // Throw measurement
    // -----------------------------------------------------------------------

    _recordVelocity(velocityX, velocityY) {
      this._history[this._historyCursor] = { velocityX, velocityY };
      this._historyCursor = (this._historyCursor + 1) % MAX_HISTORY;
    }

    _averageVelocity() {
      if (this._history.length === 0) {
        return { x: 0, y: 0 };
      }
      let totalX = 0;
      let totalY = 0;
      for (const sample of this._history) {
        totalX += sample.velocityX;
        totalY += sample.velocityY;
      }
      return { x: totalX / this._history.length, y: totalY / this._history.length };
    }

    _resetThrowSampling() {
      this._history = [];
      this._historyCursor = 0;
    }

    // -----------------------------------------------------------------------
    // Drag lifecycle
    // -----------------------------------------------------------------------

    _startDrag(dragPointX, dragPointY, grabMode) {
      // Start/stop are events; a disabled behaviour or an active drag is ignored.
      if (!this._enabled || this._dragging || !this.instance) {
        return;
      }

      const dpX = safeNumber(dragPointX, this.instance.x);
      const dpY = safeNumber(dragPointY, this.instance.y);

      this._dragPointX = dpX;
      this._dragPointY = dpY;
      this._prevDragPointX = dpX;
      this._prevDragPointY = dpY;

      // keep_offset records the grab offset; center_on_point zeroes it.
      if (normalizeGrabMode(grabMode) === "center_on_point") {
        this._grabOffsetX = 0;
        this._grabOffsetY = 0;
      } else {
        this._grabOffsetX = this.instance.x - dpX;
        this._grabOffsetY = this.instance.y - dpY;
      }

      this._dragging = true;
      // A plain point-based start is not glued to any object.
      this._followUid = -1;
      this._pointerId = null;
      this._dropReason = "manual";
      this._distanceFromPoint = 0;
      this._hasThrowOverride = false;
      this._throwVelX = 0;
      this._throwVelY = 0;
      this._throwSpeed = 0;
      this._springVelX = 0;
      this._springVelY = 0;
      this._hitSolid = false;
      this._isSnapping = false;
      this._snappedUid = -1;
      this._resetThrowSampling();

      this._trigger("OnDragStarted");
    }

    // Like _startDrag, but begins at the target object's position and keeps the
    // drag point glued to it each tick so the dragged object sticks to it.
    _startDragAtObject(object, grabMode) {
      if (!this._enabled || this._dragging || !this.instance) {
        return;
      }
      const target = this._resolveInstance(object);
      if (!target) {
        return;
      }
      this._startDrag(target.x, target.y, grabMode);
      // _startDrag clears _followUid; glue on only once the drag has started.
      if (this._dragging) {
        this._followUid = target.uid;
      }
    }

    // Mouse / touch dragging (see pointerDrag.js). An object that is already
    // being dragged still counts as a hit, so a second finger on it does not
    // pick up whatever is underneath.
    _canPointerGrab() {
      const { instance } = this;
      return (
        this._enabled &&
        instance.isVisible &&
        instance.layer.isSelfAndParentsVisible &&
        instance.layer.isSelfAndParentsInteractive
      );
    }

    _startPointerDrag(pointerId) {
      if (this._dragging) {
        return;
      }
      const [x, y] = getPointerPosition(this, pointerId);
      this._startDrag(x, y, "keep_offset");
      // _startDrag clears _pointerId; an On drag start event may also have
      // dropped the object again already.
      if (this._dragging) {
        this._pointerId = pointerId;
      }
    }

    _drop(how) {
      if (!this._dragging) {
        return;
      }
      this._endDrag(normalizeEndAction(how) !== "cancel", "manual");
    }

    // applyThrow=true releases (throw + OnDropped); false cancels silently.
    _endDrag(applyThrow, reason) {
      if (!this._dragging) {
        return;
      }

      this._dropReason = reason;
      this._snappedUid = -1;
      let didSnap = false;

      // A release over a free drop slot goes in, ahead of any snap target. When
      // the object broke away, the pointer is no longer holding it.
      const slot =
        applyThrow && this.instance ? this._findDropSlot(reason === "manual") : null;
      if (slot) {
        [this.instance.x, this.instance.y] = positionInSlot(this.instance, slot);
      }
      if (applyThrow) {
        this._slotKey = slot ? slot.key : null;
      }

      // A release on an active snap target (radius or overlap) locks onto it.
      if (applyThrow && !slot && this.instance) {
        const near = this._findActiveSnap();
        if (near) {
          this.instance.x = near.x;
          this.instance.y = near.y;
          this._snappedUid = near.uid;
          didSnap = true;
        }
      }

      // Snapping suppresses the throw so a placed object does not fling off.
      if (applyThrow && !slot && !didSnap) {
        if (this._hasThrowOverride) {
          this._throwVelX = this._overrideThrowVelX;
          this._throwVelY = this._overrideThrowVelY;
        } else {
          const velocity = this._averageVelocity();
          this._throwVelX = velocity.x;
          this._throwVelY = velocity.y;
        }
      } else {
        this._throwVelX = 0;
        this._throwVelY = 0;
      }
      this._throwSpeed = Math.hypot(this._throwVelX, this._throwVelY);

      this._dragging = false;
      this._followUid = -1;
      this._pointerId = null;
      this._hasThrowOverride = false;
      this._isSnapping = false;
      this._resetThrowSampling();

      this._trigger(applyThrow ? "OnDropped" : "OnDragCancelled");
      if (didSnap) {
        this._trigger("OnSnapped");
      }
      if (slot) {
        this._trigger("OnDroppedInSlot");
      }
    }

    // -----------------------------------------------------------------------
    // Action setters
    // -----------------------------------------------------------------------

    // Instances meant by an object param. In events that is the picked instances
    // of the object type; from script it can also be a single instance.
    _instancesOf(object) {
      if (!object) {
        return [];
      }
      if (typeof object.uid === "number") {
        return [object];
      }
      if (typeof object.getPickedInstances === "function") {
        return object.getPickedInstances();
      }
      return [];
    }

    _resolveInstance(object) {
      return this._instancesOf(object)[0] || null;
    }

    _setDragPoint(x, y) {
      // A manual point update takes over from any glued-object follow.
      this._followUid = -1;
      this._dragPointX = safeNumber(x, this._dragPointX);
      this._dragPointY = safeNumber(y, this._dragPointY);
    }

    _setDragPointToObject(object) {
      const target = this._resolveInstance(object);
      if (target) {
        this._setDragPoint(target.x, target.y);
      }
    }

    _setFollowSpeed(speed) {
      this._followSpeed = Math.max(0, safeNumber(speed, 0));
    }

    _setFollowMode(mode) {
      const prev = this._followMode;
      this._followMode = normalizeFollowMode(mode);
      // Clear spring velocity when leaving spring mode so residual velocity
      // does not carry over if the mode is switched back during a drag.
      if (prev === "spring" && this._followMode !== "spring") {
        this._springVelX = 0;
        this._springVelY = 0;
      }
    }

    _setSpring(stiffness, damping) {
      this._springStiffness = Math.max(0, safeNumber(stiffness, 0));
      this._springDamping   = Math.max(0, safeNumber(damping, 0));
    }

    // Configures the tile grid used by the "grid" follow mode. A width or
    // height <= 0 leaves that axis unsnapped.
    _setGrid(cellWidth, cellHeight, originX, originY) {
      this._gridW = Math.max(0, safeNumber(cellWidth, 0));
      this._gridH = Math.max(0, safeNumber(cellHeight, 0));
      this._gridOriginX = safeNumber(originX, 0);
      this._gridOriginY = safeNumber(originY, 0);
    }

    _setDirections(directions) {
      this._directions = normalizeDirections(directions);
    }

    _setCollisions(mode) {
      this._collisions = normalizeCollisions(mode);
    }

    _setBreakDistance(distance, action) {
      this._breakDistance = Math.max(0, safeNumber(distance, 0));
      this._breakAction = normalizeEndAction(action) === "cancel" ? "cancel" : "drop";
    }

    _setThrowVelocity(velX, velY) {
      this._overrideThrowVelX = safeNumber(velX, 0);
      this._overrideThrowVelY = safeNumber(velY, 0);
      this._hasThrowOverride = true;
    }

    _setEnabled(enabled) {
      const next = !!enabled;
      if (!next && this._dragging) {
        // Disabling cancels any in-progress drag silently (no event per spec).
        this._dragging = false;
        this._followUid = -1;
        this._pointerId = null;
        this._hasThrowOverride = false;
        this._isSnapping = false;
        this._resetThrowSampling();
      }
      this._enabled = next;
    }

    _addSnapPosition(x, y) {
      this._snapPositions.push({ x: safeNumber(x, 0), y: safeNumber(y, 0) });
    }

    _addSnapObject(object) {
      for (const inst of this._instancesOf(object)) {
        this._snapUids.add(inst.uid);
      }
    }

    _clearSnapTargets() {
      this._snapPositions = [];
      this._snapUids.clear();
      this._isSnapping = false;
    }

    _addDropSlot(object, imagePoint, maxObjects, tags) {
      const isWholeObject = imagePoint === undefined || imagePoint === "";
      const places = this._instancesOf(object).map((inst) =>
        isWholeObject ? { uid: inst.uid } : { uid: inst.uid, imagePoint }
      );
      this._addSlots(places, maxObjects, tags);
    }

    _addDropSlotAtPosition(x, y, maxObjects, tags) {
      this._addSlots([{ x: safeNumber(x, 0), y: safeNumber(y, 0) }], maxObjects, tags);
    }

    _addSlots(places, maxObjects, tags) {
      const max = Math.max(0, Math.floor(safeNumber(maxObjects, 1)));
      const newTags = parseTags(tags);
      for (const place of places) {
        const key = slotKey(place);
        const existing = this._slots.get(key);
        if (!existing) {
          this._slots.set(key, { ...place, tags: newTags, enabled: true, max });
        } else {
          existing.max = max;
          if (newTags.length > 0) existing.tags = newTags;
        }
      }
      this._settleInSlot();
    }

    _setDropSlotsEnabled(tags, enabled) {
      for (const slot of this._slots.values()) {
        if (hasTags(slot, tags)) slot.enabled = Boolean(enabled);
      }
      this._settleInSlot();
    }

    _removeDropSlots(tags) {
      for (const [key, slot] of this._slots) {
        if (hasTags(slot, tags)) this._slots.delete(key);
      }
    }

    _setSnapRadius(radius) {
      this._snapRadius = Math.max(0, safeNumber(radius, 0));
      if (this._snapRadius <= 0 && this._snapMode !== "overlap") {
        this._isSnapping = false;
      }
    }

    _setMagnetStrength(strength) {
      this._magnetStrength = clamp(safeNumber(strength, 0), 0, 1);
    }

    _setSnapMode(mode) {
      this._snapMode = normalizeSnapMode(mode);
    }

    // -----------------------------------------------------------------------
    // Debugger
    // -----------------------------------------------------------------------

    _getDebuggerProperties() {
      return [
        {
          title: "$" + this.behaviorType.name,
          properties: [
            { name: "$enabled", value: this._enabled, onedit: (v) => { this._enabled = !!v; } },
            { name: "$dragWith", value: this._pointerDrag ? "pointer" : "events" },
            { name: "$dragging", value: this._dragging },
            { name: "$dragPointX", value: this._dragPointX, onedit: (v) => { this._dragPointX = safeNumber(v, this._dragPointX); } },
            { name: "$dragPointY", value: this._dragPointY, onedit: (v) => { this._dragPointY = safeNumber(v, this._dragPointY); } },
            { name: "$distanceFromPoint", value: this._distanceFromPoint },
            { name: "$directions", value: this._directions },
            { name: "$collisions", value: this._collisions },
            { name: "$followSpeed", value: this._followSpeed, onedit: (v) => { this._followSpeed = Math.max(0, safeNumber(v, this._followSpeed)); } },
            { name: "$followMode", value: this._followMode, onedit: (v) => { this._setFollowMode(v); } },
            { name: "$springStiffness", value: this._springStiffness, onedit: (v) => { this._springStiffness = Math.max(0, safeNumber(v, 0)); } },
            { name: "$springDamping", value: this._springDamping, onedit: (v) => { this._springDamping = Math.max(0, safeNumber(v, 0)); } },
            { name: "$springVelX", value: this._springVelX },
            { name: "$springVelY", value: this._springVelY },
            { name: "$gridW", value: this._gridW, onedit: (v) => { this._gridW = Math.max(0, safeNumber(v, this._gridW)); } },
            { name: "$gridH", value: this._gridH, onedit: (v) => { this._gridH = Math.max(0, safeNumber(v, this._gridH)); } },
            { name: "$gridOriginX", value: this._gridOriginX, onedit: (v) => { this._gridOriginX = safeNumber(v, this._gridOriginX); } },
            { name: "$gridOriginY", value: this._gridOriginY, onedit: (v) => { this._gridOriginY = safeNumber(v, this._gridOriginY); } },
            { name: "$breakDistance", value: this._breakDistance, onedit: (v) => { this._breakDistance = Math.max(0, safeNumber(v, this._breakDistance)); } },
            { name: "$slotRange", value: this._snapRadius, onedit: (v) => { this._snapRadius = Math.max(0, safeNumber(v, this._snapRadius)); } },
            { name: "$snapMode", value: this._snapMode },
            { name: "$magnetStrength", value: this._magnetStrength, onedit: (v) => { this._magnetStrength = clamp(safeNumber(v, this._magnetStrength), 0, 1); } },
            { name: "$isSnapping", value: this._isSnapping },
            { name: "$slotUID", value: this._getSlotUid() },
            { name: "$slotTags", value: this._getSlotTags() },
            { name: "$throwVelocityX", value: this._throwVelX },
            { name: "$throwVelocityY", value: this._throwVelY },
          ],
        },
      ];
    }

    // -----------------------------------------------------------------------
    // Lifecycle / serialisation
    // -----------------------------------------------------------------------

    _release() {
      // End any drag without firing events as the instance is destroyed.
      this._dragging = false;
      this._followUid = -1;
      this._pointerId = null;
      removePointerDragger(this);
      removeDropper(this);
      super._release();
    }

    _saveToJson() {
      // The dragging state is not saved; only the scalar options persist.
      return {
        enabled: this._enabled,
        followSpeed: this._followSpeed,
        directions: this._directions,
        collisions: this._collisions,
        breakDistance: this._breakDistance,
        breakAction: this._breakAction,
        followMode: this._followMode,
        springStiffness: this._springStiffness,
        springDamping: this._springDamping,
        gridW: this._gridW,
        gridH: this._gridH,
        gridOriginX: this._gridOriginX,
        gridOriginY: this._gridOriginY,
        snapRadius: this._snapRadius,
        snapMode: this._snapMode,
        magnetStrength: this._magnetStrength,
        snapPositions: this._snapPositions,
        snapUids: Array.from(this._snapUids),
        slots: Array.from(this._slots.values()),
        slotKey: this._slotKey,
      };
    }

    _loadFromJson(o) {
      this._enabled = o?.enabled !== false;
      this._followSpeed = Math.max(0, safeNumber(o?.followSpeed, this._followSpeed));
      this._directions = normalizeDirections(o?.directions);
      // Saves from before collisions existed keep the panel setting.
      this._collisions = normalizeCollisions(o?.collisions ?? this._collisions);
      this._breakDistance = Math.max(0, safeNumber(o?.breakDistance, this._breakDistance));
      this._breakAction = o?.breakAction === "cancel" ? "cancel" : "drop";
      // Fall back to the panel-configured mode when an older save lacks the field.
      this._followMode = o?.followMode !== undefined ? normalizeFollowMode(o.followMode) : this._followMode;
      this._springStiffness = Math.max(0, safeNumber(o?.springStiffness, this._springStiffness));
      this._springDamping   = Math.max(0, safeNumber(o?.springDamping,   this._springDamping));
      this._gridW = Math.max(0, safeNumber(o?.gridW, this._gridW));
      this._gridH = Math.max(0, safeNumber(o?.gridH, this._gridH));
      this._gridOriginX = safeNumber(o?.gridOriginX, this._gridOriginX);
      this._gridOriginY = safeNumber(o?.gridOriginY, this._gridOriginY);
      this._snapRadius = Math.max(0, safeNumber(o?.snapRadius, this._snapRadius));
      this._snapMode = normalizeSnapMode(o?.snapMode);
      this._magnetStrength = clamp(safeNumber(o?.magnetStrength, this._magnetStrength), 0, 1);
      this._snapPositions = Array.isArray(o?.snapPositions)
        ? o.snapPositions.map((p) => ({ x: safeNumber(p?.x, 0), y: safeNumber(p?.y, 0) }))
        : [];
      this._snapUids = new Set(Array.isArray(o?.snapUids) ? o.snapUids : []);
      this._slots = new Map((o?.slots ?? []).map((slot) => [slotKey(slot), slot]));
      this._slotKey = o?.slotKey ?? null;
      // A save made mid-drag loads as not dragging.
      this._dragging = false;
      this._followUid = -1;
      this._pointerId = null;
      this._hasThrowOverride = false;
      this._isSnapping = false;
      this._snappedUid = -1;
      this._resetThrowSampling();
    }
  };
}
