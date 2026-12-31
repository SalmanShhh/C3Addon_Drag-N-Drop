export const config = {
  listName: "Set follow mode to speed",
  displayText: "{my}: Set follow mode to speed ({0} pixels per second)",
  description:
    "Make the object follow the drag point at a steady speed. Use 0 to follow instantly.",
  isAsync: false,
  highlight: false,
  isDeprecated: false,
  params: [
    {
      id: "speed",
      name: "Speed",
      desc: "Follow speed, in pixels per second. 0 follows instantly.",
      type: "number",
      initialValue: "600",
    },
  ],
};

export const expose = true;

export default function (speed) {
  this._setFollowSpeed(speed);
  this._setFollowMode("speed");
}
