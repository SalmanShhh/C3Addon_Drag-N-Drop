export const config = {
  listName: "Add drop slot",
  displayText: "{my}: Add drop slot {0} (image point {1}, max objects {2}, tags {3})",
  description:
    "Add an object, or an image point on it, that this object can be dropped into. Adding the same slot again only changes its settings.",
  isAsync: false,
  highlight: false,
  isDeprecated: false,
  params: [
    {
      id: "object",
      name: "Object",
      desc: "The object to use as a slot, such as a Sprite. It does not need this behavior. All picked instances are added.",
      type: "object",
    },
    {
      id: "imagePoint",
      name: "Image point",
      desc: 'Leave empty ("") to use the middle of the object. Or the name or number of an image point, to give one object several slots.',
      type: "any",
      initialValue: '""',
    },
    {
      id: "maxObjects",
      name: "Max objects",
      desc: "How many objects the slot can hold at the same time. 0 for no limit.",
      type: "number",
      initialValue: "1",
    },
    {
      id: "tags",
      name: "Tags",
      desc: 'Optional. Words to group slots, such as "weapon". Separate several tags with spaces.',
      type: "string",
      initialValue: '""',
      autocompleteId: "drag-n-drop-slot-tag",
    },
  ],
};

export const expose = true;

export default function (object, imagePoint, maxObjects, tags) {
  this._addDropSlot(object, imagePoint, maxObjects, tags);
}
