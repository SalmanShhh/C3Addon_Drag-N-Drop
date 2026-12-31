export const config = {
  listName: "On drop in slot",
  displayText: "{my}: On drop in slot {0}",
  description:
    "Triggered after On drop when the object went into a drop slot. Choose a tag to only react to some slots.",
  isTrigger: true,
  isInvertible: false,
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
