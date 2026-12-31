// Deprecated in 1.5.0.0: replaced by "SlotUID".
export const config = {
  returnType: "number",
  description:
    "The UID of the object snapped to on the last drop, or -1 if it did not snap to an object.",
  highlight: false,
  isDeprecated: true,
  params: [],
};

export const expose = false;

export default function () {
  return this._snappedUid;
}
