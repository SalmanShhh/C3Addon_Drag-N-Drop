export const config = {
  listName: "Remove drop slots",
  displayText: "{my}: Remove drop slots {0}",
  description:
    "Remove all slots with a tag, or every slot. The objects used as slots are not destroyed.",
  isAsync: false,
  highlight: false,
  isDeprecated: false,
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

export const expose = true;

export default function (tags) {
  this._removeDropSlots(tags);
}
