export const config = {
  returnType: "number",
  description:
    "The horizontal throw speed, in pixels per second. Use in On drop.",
  highlight: false,
  isDeprecated: false,
  params: [],
};

export const expose = false;

export default function () {
  return this._throwVelX;
}
