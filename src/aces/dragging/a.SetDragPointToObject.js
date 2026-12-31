export const config = {
  listName: "Set drag point to object",
  displayText: "{my}: Set drag point to {0}",
  description:
    "Set the position the dragged object follows to another object's current position. To keep following an object, use Start drag following object instead.",
  isAsync: false,
  highlight: false,
  isDeprecated: true,
  params: [
    {
      id: "object",
      name: "Object",
      desc: "The object to take the position from.",
      type: "object",
    },
  ],
};

export const expose = true;

export default function (object) {
  this._setDragPointToObject(object);
}
