export const config = {
  returnType: "number",
  description:
    "How many objects are in the drop slot the object is in, with the object itself. While dragging, how many are in the slot it would go into. 0 if there is none.",
  highlight: false,
  isDeprecated: false,
  params: [],
};

export const expose = false;

export default function () {
  return this._getSlotCount();
}
