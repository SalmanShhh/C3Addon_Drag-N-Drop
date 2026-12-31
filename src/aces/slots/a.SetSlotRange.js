export const config = {
  listName: "Set slot range",
  displayText: "{my}: Set slot range to {0} (magnet strength {1})",
  description:
    "Choose how close the object must be to go into a drop slot, and how strongly slots pull it while dragging.",
  isAsync: false,
  highlight: false,
  isDeprecated: false,
  params: [
    {
      id: "range",
      name: "Range",
      desc: "Distance to the slot, in pixels. Also the range of the magnet. With 0 the object must be over the slot.",
      type: "number",
      initialValue: "48",
    },
    {
      id: "strength",
      name: "Magnet strength",
      desc: "How strongly slots in range pull the object while dragging, from 0 (no pull) to 1 (strong).",
      type: "number",
      initialValue: "0",
    },
  ],
};

export const expose = true;

export default function (range, strength) {
  this._setSnapRadius(range);
  this._setMagnetStrength(strength);
}
