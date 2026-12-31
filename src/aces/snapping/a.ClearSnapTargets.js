// Deprecated in 1.5.0.0: replaced by "Remove drop slots".
export const config = {
  listName: "Clear snap targets",
  displayText: "{my}: Clear snap targets",
  description:
    "Remove every snap object and snap position.",
  isAsync: false,
  highlight: false,
  isDeprecated: true,
  params: [],
};

export const expose = true;

export default function () {
  this._clearSnapTargets();
}
