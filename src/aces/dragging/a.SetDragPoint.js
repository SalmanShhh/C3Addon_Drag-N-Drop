export const config = {
  listName: "Set drag point",
  displayText: "{my}: Set drag point to ({0}, {1})",
  description:
    "Set the position the dragged object follows. Use this every tick while Is dragging is true. Not needed when Drag With is set to Mouse or Touch.",
  isAsync: false,
  highlight: false,
  isDeprecated: false,
  params: [
    {
      id: "x",
      name: "X",
      desc: "X position to follow, in layout co-ordinates. For example Mouse.X or Touch.X.",
      type: "number",
      initialValue: "0",
    },
    {
      id: "y",
      name: "Y",
      desc: "Y position to follow, in layout co-ordinates. For example Mouse.Y or Touch.Y.",
      type: "number",
      initialValue: "0",
    },
  ],
};

export const expose = true;

export default function (x, y) {
  this._setDragPoint(x, y);
}
