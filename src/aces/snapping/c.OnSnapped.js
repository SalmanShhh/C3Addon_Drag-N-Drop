// Deprecated in 1.5.0.0: replaced by "On drop in slot".
export const config = {
  listName: "On snap",
  displayText: "{my}: On snap",
  description:
    "Triggered after On drop when the object snapped to something. Use SnappedObjectUID to find out what.",
  isTrigger: true,
  isInvertible: false,
  isDeprecated: true,
  params: [],
};

export const expose = false;

export default function () {
  return true;
}
