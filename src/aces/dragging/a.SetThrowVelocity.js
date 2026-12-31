export const config = {
  listName: "Set throw velocity",
  displayText: "{my}: Set throw velocity to ({0}, {1})",
  description:
    "Replace the measured throw speed for the current drag. Use it before Drop. Set both to 0 for no throw.",
  isAsync: false,
  highlight: false,
  isDeprecated: false,
  params: [
    {
      id: "velX",
      name: "Velocity X",
      desc: "Horizontal throw speed, in pixels per second.",
      type: "number",
      initialValue: "0",
    },
    {
      id: "velY",
      name: "Velocity Y",
      desc: "Vertical throw speed, in pixels per second.",
      type: "number",
      initialValue: "0",
    },
  ],
};

export const expose = true;

export default function (velX, velY) {
  this._setThrowVelocity(velX, velY);
}
