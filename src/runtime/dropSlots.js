// ---------------------------------------------------------------------------
// Drop slots: places that a dragged object can be dropped into.
//
// A slot is an object, an image point of an object, or a position. The object
// it is on knows nothing about this behavior. Each dragged object remembers the
// slot it is in, and a slot is full when enough others remember it. Works
// across layers, so slots can be on a UI layer.
//
// Stored slots are { uid }, { uid, imagePoint } or { x, y }, each with `tags`,
// `enabled` and `max`, how many objects it holds (0 for no limit). locateSlot() turns one into where it is now.
// ---------------------------------------------------------------------------

const droppers = new Set(); // every instance of this behavior

export function addDropper(dropper) {
  droppers.add(dropper);
}

export function removeDropper(dropper) {
  droppers.delete(dropper);
}

// Tags are words separated by spaces. Like Construct's own tags, upper and lower
// case do not matter when comparing them.
export function parseTags(tags) {
  return String(tags ?? "").split(/\s+/).filter(Boolean);
}

// Whether a slot has every one of the given tags. No tags matches any slot.
export function hasTags(slot, tags) {
  const own = slot.tags.map((tag) => tag.toLowerCase());
  return parseTags(tags).every((tag) => own.includes(tag.toLowerCase()));
}

// The same place gives the same key, whichever object it was added to.
export function slotKey(slot) {
  if (slot.uid === undefined) return `${slot.x},${slot.y}`;
  if (slot.imagePoint === undefined) return `${slot.uid}`;
  return `${slot.uid}:${JSON.stringify(slot.imagePoint).toLowerCase()}`;
}

// Where a stored slot is, or null when its object no longer exists. `point` is
// null when the slot is a whole object. Positions are on the layer of the
// object that gets dropped.
export function locateSlot(slot, inst, getInstanceByUid) {
  const { tags, max } = slot;
  const key = slotKey(slot);
  if (slot.uid === undefined) {
    return { key, tags, max, uid: -1, object: null, layer: inst.layer, point: [slot.x, slot.y] };
  }
  const object = getInstanceByUid(slot.uid);
  // Objects without a layer, such as Keyboard, cannot be slots.
  if (!object || !object.layer) return null;
  let point = null;
  if (slot.imagePoint !== undefined) {
    // Only objects with images have image points. The rest use their origin.
    point = object.getImagePoint
      ? [...object.getImagePoint(slot.imagePoint)].slice(0, 2)
      : [object.x, object.y];
  }
  return { key, tags, max, uid: slot.uid, object, layer: object.layer, point };
}

function toOtherLayer(x, y, from, to) {
  if (from === to) return [x, y];
  const [cssX, cssY] = from.layerToCssPx(x, y);
  return to.cssPxToLayer(cssX, cssY);
}

// The middle of an object, wherever its origin is.
function middleOf(inst, layer) {
  const box = inst.getBoundingBox();
  return toOtherLayer(
    (box.left + box.right) / 2,
    (box.top + box.bottom) / 2,
    inst.layer,
    layer
  );
}

function boxContains(inst, x, y) {
  const box = inst.getBoundingBox();
  return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
}

// Where the slot is, on a layer.
export function slotPosition(slot, layer) {
  return slot.point
    ? toOtherLayer(...slot.point, slot.layer, layer)
    : middleOf(slot.object, layer);
}

// How far an object at (x, y) is from its place in the slot.
function distanceToSlot(inst, slot, x, y) {
  const [slotX, slotY] = positionInSlot(inst, slot);
  return Math.hypot(slotX - x, slotY - y);
}

// An object is over a point when it covers it, and over another object when
// either one covers the middle of the other. A slot object covers what is inside
// its collision polygon, so irregular shapes work. Being within `range` of its place
// in the slot always counts.
function isOver(inst, slot, range) {
  return (
    distanceToSlot(inst, slot, inst.x, inst.y) <= range ||
    boxContains(inst, ...slotPosition(slot, inst.layer)) ||
    (slot.point === null && slot.object.containsPoint(...middleOf(inst, slot.layer)))
  );
}

// How many objects are in the slot, not counting `inst`.
export function countOthersInSlot(slot, inst) {
  let count = 0;
  for (const dropper of droppers) {
    if (dropper.instance !== inst && dropper._restingSlot()?.key === slot.key) count++;
  }
  return count;
}

function isAvailable(slot, inst) {
  return (
    slot.object !== inst &&
    slot.layer.isSelfAndParentsVisible &&
    (slot.max === 0 || countOthersInSlot(slot, inst) < slot.max)
  );
}

// Whether an object that was put in a slot is still there. Events may have
// moved either one since. The origin can be outside the object, so being right
// on the point counts too.
export function isInSlot(inst, slot) {
  return isOver(inst, slot, 1);
}

// Where to put an object so that it is in the slot: its origin on a point, or
// its middle on the middle of another object.
export function positionInSlot(inst, slot) {
  const [slotX, slotY] = slotPosition(slot, inst.layer);
  if (slot.point) return [slotX, slotY];
  const [x, y] = middleOf(inst, inst.layer);
  return [inst.x + slotX - x, inst.y + slotY - y];
}

// The free slot an object is over, or null. An object slot under the pointer
// comes first, then the nearest slot. `pointer` is [x, y] on the object's
// layer, or null to go by the object alone.
export function findFreeSlot(inst, slots, pointer, range) {
  let best = null;
  for (const slot of slots) {
    const isPointed =
      pointer !== null &&
      slot.point === null &&
      slot.object.containsPoint(...toOtherLayer(...pointer, inst.layer, slot.layer));
    if (!isPointed && !isOver(inst, slot, range)) continue;
    if (!isAvailable(slot, inst)) continue;

    const distance = distanceToSlot(inst, slot, inst.x, inst.y);
    if (
      best === null ||
      (isPointed && !best.isPointed) ||
      (isPointed === best.isPointed && distance < best.distance)
    ) {
      best = { slot, isPointed, distance };
    }
  }
  return best && best.slot;
}

// The place in the nearest free slot within `range` of (x, y), for the magnet:
// { x, y, dist } or null.
export function findSlotInRange(inst, slots, x, y, range) {
  let best = null;
  for (const slot of slots) {
    const dist = distanceToSlot(inst, slot, x, y);
    if (dist > range || (best && dist >= best.dist) || !isAvailable(slot, inst)) continue;
    const [slotX, slotY] = positionInSlot(inst, slot);
    best = { x: slotX, y: slotY, dist };
  }
  return best;
}
