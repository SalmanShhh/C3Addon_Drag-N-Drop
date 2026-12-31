export const config = {
  returnType: "string",
  description:
    "Why the last drag ended: \"manual\" if it was dropped or cancelled, or \"broke_distance\" if it went past the break distance.",
  highlight: false,
  isDeprecated: false,
  params: [],
};

export const expose = false;

export default function () {
  return this._dropReason;
}
