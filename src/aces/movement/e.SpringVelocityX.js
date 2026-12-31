export const config = {
  returnType: "number",
  description:
    "The object's horizontal speed in Spring follow mode, in pixels per second.",
  highlight: false,
  isDeprecated: false,
  params: [],
};

export const expose = false;

export default function () {
  return this._springVelX;
}
