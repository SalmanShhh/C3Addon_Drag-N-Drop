// ---------------------------------------------------------------------------
// Built-in mouse / touch dragging, used when "Drag With" is "Mouse or Touch".
//
// One set of runtime listeners is shared by every instance, so a press on
// overlapping objects only picks up the one on top. Each finger drags its own
// object, which makes multi-touch work without any events.
// ---------------------------------------------------------------------------

const draggers = new Set(); // behavior instances that react to the pointer
const pointers = new Map(); // pointerId -> { x, y } in CSS pixels
const listeningRuntimes = new WeakSet();

export function addPointerDragger(dragger) {
  draggers.add(dragger);
  const runtime = dragger.runtime;
  if (listeningRuntimes.has(runtime)) return;
  listeningRuntimes.add(runtime);
  runtime.addEventListener("pointerdown", onPointerDown);
  runtime.addEventListener("pointermove", onPointerMove);
  runtime.addEventListener("pointerup", (e) => onPointerEnd(e, "release"));
  runtime.addEventListener("pointercancel", (e) => onPointerEnd(e, "cancel"));
}

export function removePointerDragger(dragger) {
  draggers.delete(dragger);
}

// Latest layout position of a pointer on the dragged object's layer. Converted
// on demand, so the object stays under the pointer while the layout scrolls.
export function getPointerPosition(dragger, pointerId) {
  const pointer = pointers.get(pointerId);
  return pointer ? toLayer(dragger, pointer) : null;
}

function toLayer(dragger, pointer) {
  return dragger.instance.layer.cssPxToLayer(pointer.x, pointer.y);
}

function isAbove(a, b) {
  const layerA = a.instance.layer.index;
  const layerB = b.instance.layer.index;
  return layerA !== layerB
    ? layerA > layerB
    : a.instance.zIndex > b.instance.zIndex;
}

function onPointerDown(e) {
  // Only the primary button drags; touch and pen contacts also report button 0.
  if (e.button) return;
  const pointer = { x: e.clientX, y: e.clientY };

  let top = null;
  for (const dragger of draggers) {
    if (!dragger._canPointerGrab()) continue;
    const [x, y] = toLayer(dragger, pointer);
    if (dragger.instance.containsPoint(x, y) && (!top || isAbove(dragger, top))) {
      top = dragger;
    }
  }
  if (!top) return;

  pointers.set(e.pointerId, pointer);
  top._startPointerDrag(e.pointerId);
}

function onPointerMove(e) {
  const pointer = pointers.get(e.pointerId);
  if (pointer) {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  }
}

function onPointerEnd(e, how) {
  if (e.type === "pointerup" && e.button) return;
  if (!pointers.has(e.pointerId)) return;
  for (const dragger of [...draggers]) {
    if (dragger._pointerId === e.pointerId) dragger._drop(how);
  }
  pointers.delete(e.pointerId);
}
