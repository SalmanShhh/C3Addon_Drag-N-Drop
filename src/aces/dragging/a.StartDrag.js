export const config = {
  listName: "Start drag",
  displayText: "{my}: Start drag at ({0}, {1}) ({2})",
  description:
    "Start dragging the object. It follows the drag point until you use Drop. Ignored if it is already being dragged.",
  isAsync: false,
  highlight: false,
  isDeprecated: false,
  params: [
    {
      id: "dragPointX",
      name: "Drag point X",
      desc: "X position to follow, in layout co-ordinates. For example Mouse.X or Touch.X.",
      type: "number",
      initialValue: "0",
    },
    {
      id: "dragPointY",
      name: "Drag point Y",
      desc: "Y position to follow, in layout co-ordinates. For example Mouse.Y or Touch.Y.",
      type: "number",
      initialValue: "0",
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

export default function (dragPointX, dragPointY, grabMode) {
  this._startDrag(dragPointX, dragPointY, grabMode);
}
