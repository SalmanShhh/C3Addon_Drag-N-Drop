export const config = {
  listName: "Drop",
  displayText: "{my}: Drop ({0})",
  description:
    "Stop dragging the object. Ignored if it is not being dragged.",
  isAsync: false,
  highlight: false,
  isDeprecated: false,
  params: [
    {
      id: "how",
      name: "Type",
      desc: "Release is a normal drop: the object can go into a slot or be thrown, and triggers On drop. Cancel does neither, and triggers On drag cancel.",
      type: "combo",
      initialValue: "release",
      items: [{ release: "Release" }, { cancel: "Cancel" }],
    },
  ],
};

export const expose = true;

export default function (how) {
  this._drop(how);
}
