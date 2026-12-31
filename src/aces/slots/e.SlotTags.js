export const config = {
  returnType: "string",
  description:
    "The tags of the drop slot the object is in, separated by spaces. While dragging, the slot it would go into if dropped now. Empty if there is none.",
  highlight: false,
  isDeprecated: false,
  params: [],
};

export const expose = false;

export default function () {
  return this._getSlotTags();
}
