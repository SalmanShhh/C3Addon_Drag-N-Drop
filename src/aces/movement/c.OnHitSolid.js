export const config = {
  listName: "On hit solid",
  displayText: "{my}: On hit solid",
  description:
    "Triggered when the object is dragged into a solid. Needs Collisions to be on.",
  isTrigger: true,
  isInvertible: false,
  params: [],
};

export const expose = false;

export default function () {
  return true;
}
