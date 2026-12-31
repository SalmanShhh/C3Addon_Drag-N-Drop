export const config = {
  listName: "On drag start",
  displayText: "{my}: On drag start",
  description:
    "Triggered when the object starts being dragged.",
  isTrigger: true,
  isInvertible: false,
  params: [],
};

export const expose = false;

export default function () {
  return true;
}
