// Deprecated in 1.5.0.0: replaced by "Is over slot".
export const config = {
  listName: "Is snapping",
  displayText: "{my}: Is snapping",
  description:
    "True while the object is being dragged and would snap if dropped now.",
  isTrigger: false,
  isInvertible: true,
  isDeprecated: true,
  params: [],
};

export const expose = false;

export default function () {
  return this._isSnapping;
}
