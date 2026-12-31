export const config = {
  listName: "On drop",
  displayText: "{my}: On drop",
  description:
    "Triggered when the object is dropped normally. Use the Throw expressions here to throw the object.",
  isTrigger: true,
  isInvertible: false,
  params: [],
};

export const expose = false;

export default function () {
  return true;
}
