export const config = {
  returnType: "number",
  description:
    "The UID of the object being followed after Start drag following object, or -1 if there is none.",
  highlight: false,
  isDeprecated: false,
  params: [],
};

export const expose = false;

export default function () {
  return this._followUid;
}
