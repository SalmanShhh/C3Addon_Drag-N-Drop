export const config = {
  listName: "Set directions",
  displayText: "{my}: Set directions to {0}",
  description:
    "Limit which directions the object can be dragged in.",
  isAsync: false,
  highlight: false,
  isDeprecated: false,
  params: [
    {
      id: "directions",
      name: "Directions",
      desc: "The directions the object can be dragged in.",
      type: "combo",
      initialValue: "free",
      items: [
        { free: "Free (360)" },
        { up_down: "Up & Down" },
        { left_right: "Left & Right" },
        { four_dir: "4 Directions" },
        { eight_dir: "8 Directions" },
      ],
    },
  ],
};

export const expose = true;

export default function (directions) {
  this._setDirections(directions);
}
