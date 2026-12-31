export const config = {
  listName: "Set break distance",
  displayText: "{my}: Set break distance to {0} ({1})",
  description:
    "End the drag automatically if the object falls too far behind the drag point. Set to 0 to turn off.",
  isAsync: false,
  highlight: false,
  isDeprecated: false,
  params: [
    {
      id: "distance",
      name: "Distance",
      desc: "How far the object can fall behind, in pixels. 0 turns this off.",
      type: "number",
      initialValue: "0",
    },
    {
      id: "action",
      name: "Then",
      desc: "Drop triggers On drop, and can put the object in a slot or throw it. Cancel triggers On drag cancel, and does neither.",
      type: "combo",
      initialValue: "drop",
      items: [{ drop: "Drop" }, { cancel: "Cancel" }],
    },
  ],
};

export const expose = true;

export default function (distance, action) {
  this._setBreakDistance(distance, action);
}
