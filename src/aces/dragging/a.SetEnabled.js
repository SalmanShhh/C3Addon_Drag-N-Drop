export const config = {
  listName: "Set enabled",
  displayText: "{my}: Set enabled {0}",
  description:
    "Enable or disable the behavior. Disabling it also stops the current drag, without triggering On drop or On drag cancel.",
  isAsync: false,
  highlight: false,
  isDeprecated: false,
  params: [
    {
      id: "enabled",
      name: "Enabled",
      desc: "Whether the object can be dragged.",
      type: "boolean",
      initialValue: "true",
    },
  ],
};

export const expose = true;

export default function (enabled) {
  this._setEnabled(enabled);
}
