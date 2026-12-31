export const config = {
  listName: "Set collisions",
  displayText: "{my}: Set collisions to {0}",
  description:
    "Choose what happens when the object is dragged into an object with the Solid behavior.",
  isAsync: false,
  highlight: false,
  isDeprecated: false,
  params: [
    {
      id: "mode",
      name: "Collisions",
      desc: "None passes through solids. Slide glides along them. Stop stops until dragged away. Push out can be dragged across, and is moved to the nearest clear spot.",
      type: "combo",
      initialValue: "slide",
      items: [
        { none: "None" },
        { slide: "Slide along solids" },
        { stop: "Stop at solids" },
        { push_out: "Push out of solids" },
      ],
    },
  ],
};

export const expose = true;

export default function (mode) {
  this._setCollisions(mode);
}
