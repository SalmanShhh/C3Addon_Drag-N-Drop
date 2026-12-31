export const config = {
  listName: "On drag cancel",
  displayText: "{my}: On drag cancel",
  description:
    "Triggered when a drag is cancelled instead of dropped. The object does not go into a slot and is not thrown.",
  isTrigger: true,
  isInvertible: false,
  params: [],
};

export const expose = false;

export default function () {
  return true;
}
