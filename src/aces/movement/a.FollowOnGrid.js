export const config = {
  listName: "Set follow mode to grid",
  displayText: "{my}: Set follow mode to grid ({0} x {1}, origin {2}, {3})",
  description: "Make the object jump from cell to cell on a grid while it is dragged.",
  isAsync: false,
  highlight: false,
  isDeprecated: false,
  params: [
    {
      id: "cellWidth",
      name: "Cell width",
      desc: "Width of each grid cell, in pixels. 0 moves freely left and right.",
      type: "number",
      initialValue: "32",
    },
    {
      id: "cellHeight",
      name: "Cell height",
      desc: "Height of each grid cell, in pixels. 0 moves freely up and down.",
      type: "number",
      initialValue: "32",
    },
    {
      id: "originX",
      name: "Origin X",
      desc: "X position the grid starts from, in layout co-ordinates.",
      type: "number",
      initialValue: "0",
    },
    {
      id: "originY",
      name: "Origin Y",
      desc: "Y position the grid starts from, in layout co-ordinates.",
      type: "number",
      initialValue: "0",
    },
  ],
};

export const expose = true;

export default function (cellWidth, cellHeight, originX, originY) {
  this._setGrid(cellWidth, cellHeight, originX, originY);
  this._setFollowMode("grid");
}
