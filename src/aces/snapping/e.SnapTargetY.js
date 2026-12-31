// Deprecated in 1.5.0.0: replaced by "SlotY".
export const config = {
  returnType: "number",
  description:
    "The Y position of the nearest snap target while dragging, or of the one snapped to after a drop.",
  highlight: false,
  isDeprecated: true,
  params: [],
};

export const expose = false;

export default function () {
  return this._snapTargetY;
}
