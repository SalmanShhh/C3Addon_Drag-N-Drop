export const config = {
  returnType: "number",
  description:
    "The distance between the object and the drag point, in pixels. Compared with the break distance.",
  highlight: false,
  isDeprecated: false,
  params: [],
};

export const expose = false;

export default function () {
  return this._distanceFromPoint;
}
