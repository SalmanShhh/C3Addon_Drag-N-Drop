export const config = {
  returnType: "number",
  description:
    "The Y position the dragged object is following, in layout co-ordinates.",
  highlight: false,
  isDeprecated: false,
  params: [],
};

export const expose = false;

export default function () {
  return this._dragPointY;
}
