export const config = {
  listName: "Is in slot",
  displayText: "{my}: Is in slot {0}",
  description:
    "True while the object is in a drop slot. False while it is being dragged.",
  isTrigger: false,
  isInvertible: true,
  params: [
    {
      id: "tags",
      name: "Tag",
      desc: 'Only slots with this tag. Leave empty ("") for every slot.',
      type: "string",
      initialValue: '""',
      autocompleteId: "drag-n-drop-slot-tag",
    },
  ],
};

export const expose = false;

export default function (tags) {
  return this._isInSlotWithTags(tags);
}
