export const config = {
  listName: "Start drag following object",
  displayText: "{my}: Start drag following {0} ({1})",
  description:
    "Start dragging the object and keep following another object until you use Drop. There is no need to update the drag point yourself. Ignored if it is already being dragged.",
  isAsync: false,
  highlight: false,
  isDeprecated: false,
  params: [
    {
      id: "object",
      name: "Object",
      desc: "The object to follow, such as a hand, claw or cursor Sprite.",
      type: "object",
    },
    {
      id: "grabMode",
      name: "Grab mode",
      desc: "Keep offset holds the object where it was grabbed. Center on point moves its origin onto the drag point.",
      type: "combo",
      initialValue: "keep_offset",
      items: [{ keep_offset: "Keep offset" }, { center_on_point: "Center on point" }],
    },
  ],
};

export const expose = true;

export default function (object, grabMode) {
  this._startDragAtObject(object, grabMode);
}
