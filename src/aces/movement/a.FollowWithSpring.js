export const config = {
  listName: "Set follow mode to spring",
  displayText: "{my}: Set follow mode to spring (stiffness {0}, damping {1})",
  description: "Make the object follow the drag point as if attached by a spring.",
  isAsync: false,
  highlight: false,
  isDeprecated: false,
  params: [
    {
      id: "stiffness",
      name: "Stiffness",
      desc: "How strongly the spring pulls. Higher is faster and snappier. Try 100 to 600.",
      type: "number",
      initialValue: "300",
    },
    {
      id: "damping",
      name: "Damping",
      desc: "How quickly the bounce settles. Lower is bouncier. Try 5 to 40.",
      type: "number",
      initialValue: "20",
    },
  ],
};

export const expose = true;

export default function (stiffness, damping) {
  this._setSpring(stiffness, damping);
  this._setFollowMode("spring");
}
