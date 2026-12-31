// Deprecated in 1.5.0.0: replaced by "Add drop slot at position".
export const config = {
  listName: "Add snap position",
  displayText: "{my}: Add snap position ({0}, {1})",
  description:
    "Add a position to snap to. Also set a snap radius, or use the Overlap snap mode, to turn snapping on.",
  isAsync: false,
  highlight: false,
  isDeprecated: true,
  params: [
    {
      id: "x",
      name: "X",
      desc: "X position to snap to, in layout co-ordinates.",
      type: "number",
      initialValue: "0",
    },
    {
      id: "y",
      name: "Y",
      desc: "Y position to snap to, in layout co-ordinates.",
      type: "number",
      initialValue: "0",
    },
  ],
};

export const expose = true;

export default function (x, y) {
  this._addSnapPosition(x, y);
}
