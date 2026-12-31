export const config = {
  listName: "Add drop slot at position",
  displayText: "{my}: Add drop slot at ({0}, {1}) (max objects {2}, tags {3})",
  description:
    "Add a position in the layout as a slot. This object's origin goes on the position.",
  isAsync: false,
  highlight: false,
  isDeprecated: false,
  params: [
    {
      id: "x",
      name: "X",
      desc: "X position of the slot, in layout co-ordinates.",
      type: "number",
      initialValue: "0",
    },
    {
      id: "y",
      name: "Y",
      desc: "Y position of the slot, in layout co-ordinates.",
      type: "number",
      initialValue: "0",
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

export default function (x, y, maxObjects, tags) {
  this._addDropSlotAtPosition(x, y, maxObjects, tags);
}
