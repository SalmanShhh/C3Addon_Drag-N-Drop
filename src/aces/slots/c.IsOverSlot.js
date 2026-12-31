export const config = {
  listName: "Is over slot",
  displayText: "{my}: Is over slot {0}",
  description:
    "True while the object is being dragged and would go into a drop slot if you let go now. Use it to highlight the slot.",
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
  return this._isOverSlotWithTags(tags);
}
