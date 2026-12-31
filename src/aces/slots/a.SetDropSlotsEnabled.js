export const config = {
  listName: "Set drop slots enabled",
  displayText: "{my}: Set drop slots {0} enabled {1}",
  description:
    "Turn all slots with a tag on or off, for example to lock them. Nothing can be dropped into a disabled slot. An object that is already in it stays there.",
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
    {
      id: "enabled",
      name: "Enabled",
      desc: "Whether objects can be dropped into the slots.",
      type: "boolean",
      initialValue: "true",
    },
  ],
};

export const expose = true;

export default function (tags, enabled) {
  this._setDropSlotsEnabled(tags, enabled);
}
