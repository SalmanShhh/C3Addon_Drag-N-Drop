// Deprecated in 1.5.0.0: replaced by "Add drop slot".
export const config = {
  listName: "Add snap object",
  displayText: "{my}: Add snap object {0}",
  description:
    "Add an object to snap to. All picked instances are added. Also set a snap radius, or use the Overlap snap mode, to turn snapping on.",
  isAsync: false,
  highlight: false,
  isDeprecated: true,
  params: [
    {
      id: "object",
      name: "Object",
      desc: "The object to snap to, such as a slot or tile Sprite.",
      type: "object",
    },
  ],
};

export const expose = true;

export default function (object) {
  this._addSnapObject(object);
}
