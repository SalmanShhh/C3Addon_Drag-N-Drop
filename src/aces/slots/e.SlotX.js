export const config = {
  returnType: "number",
  description:
    "The X position of the drop slot the object is in. While dragging, the slot it would go into if dropped now. 0 if there is none.",
  highlight: false,
  isDeprecated: false,
  params: [],
};

export const expose = false;

export default function () {
  return this._getSlotPosition()[0];
}
