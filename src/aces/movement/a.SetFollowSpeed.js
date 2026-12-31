// Deprecated in 1.5.0.0: replaced by "Set follow mode to speed".
// Hidden from the Add action dialog, but kept because live projects use it.
export const config = {
  listName: "Set follow speed",
  displayText: "{my}: Set follow speed to {0}",
  description:
    "How fast the object catches up to the drag point, in pixels per second. 0 = instant snap.",
  isAsync: false,
  highlight: false,
  isDeprecated: true,
  params: [
    {
      id: "speed",
      name: "Speed",
      desc: "Pixels per second. 0 means the object snaps to the drag point each tick.",
      type: "number",
      initialValue: "0",
    },
  ],
};

export const expose = true;

export default function (speed) {
  this._setFollowSpeed(speed);
}
