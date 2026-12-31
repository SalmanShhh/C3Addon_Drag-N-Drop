// Deprecated in 1.5.0.0: replaced by "Set slot range".
// Hidden from the Add action dialog, but kept because live projects use it.
export const config = {
  listName: "Set snap radius",
  displayText: "{my}: Set snap radius to {0}",
  description:
    "Distance in pixels within which the object snaps to a target on drop and is magnetised while dragging. 0 disables snapping.",
  isAsync: false,
  highlight: false,
  isDeprecated: true,
  params: [
    {
      id: "radius",
      name: "Radius",
      desc: "Snap and magnet range in pixels. 0 disables snapping.",
      type: "number",
      initialValue: "0",
    },
  ],
};

export const expose = true;

export default function (radius) {
  this._setSnapRadius(radius);
}
