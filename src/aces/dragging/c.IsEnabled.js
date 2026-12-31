export const config = {
  listName: "Is enabled",
  displayText: "{my}: Is enabled",
  description:
    "True if the behavior is enabled.",
  isTrigger: false,
  isInvertible: true,
  params: [],
};

export const expose = false;

export default function () {
  return this._enabled;
}
