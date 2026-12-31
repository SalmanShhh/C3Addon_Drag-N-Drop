export const config = {
  returnType: "number",
  description:
    "The UID of the object whose drop slot the object is in. While dragging, the slot it would go into if dropped now. -1 if there is none, or if the slot is a position.",
  highlight: false,
  isDeprecated: false,
  params: [],
};

export const expose = false;

export default function () {
  return this._getSlotUid();
}
