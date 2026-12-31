import {
  ADDON_CATEGORY,
  ADDON_TYPE,
  PLUGIN_TYPE,
  PROPERTY_TYPE,
} from "./template/enums.js";
import _version from "./version.js";
export const addonType = ADDON_TYPE.BEHAVIOR;
export const type = PLUGIN_TYPE.OBJECT;
export const id = "salmanshh_dragndrop";
export const name = "Drag N Drop";
export const version = _version;
export const minConstructVersion = undefined;
export const author = "SalmanShh";
export const website = "https://www.construct.net";
export const documentation = "https://www.construct.net";
export const description = "Drag objects with the mouse, touch, or anything else: a gamepad, a virtual cursor, or another object. Turn on Drag With: Mouse or Touch for instant dragging with no events, or use Start drag, Set drag point and Drop to control everything yourself. Includes smooth, spring and grid movement, collisions with solids, drop slots with a magnet, direction limits, break distance and throwing.";
export const category = ADDON_CATEGORY.GENERAL;

export const hasDomside = false;
export const files = {
  extensionScript: {
    enabled: false, // set to false to disable the extension script
    watch: true, // set to true to enable live reload on changes during development
    targets: ["x86", "x64"],
    // you don't need to change this, the build step will rename the dll for you. Only change this if you change the name of the dll exported by Visual Studio
    name: "MyExtension",
  },
  fileDependencies: [],
  remoteFileDependencies: [
    // {
    //   src: "https://example.com/api.js", // Must use https:// or same-protocol // URLs. http:// is not allowed.
    //   type: "" // Optional: "" or "module". Empty string or omit for classic script.
    // }
  ],
  cordovaPluginReferences: [],
  cordovaResourceFiles: [],
};

// categories that are not filled will use the folder name
export const aceCategories = {
  dragging: "Dragging & throwing",
  movement: "Movement",
  snapping: "Snapping",
  slots: "Drop slots",
};

export const info = {
  // icon: "icon.svg",
  // PLUGIN world only
  // defaultImageUrl: "default-image.png",
  Set: {
    // COMMON to all
    CanBeBundled: true,
    IsDeprecated: false,
    GooglePlayServicesEnabled: false,

    // BEHAVIOR only
    IsOnlyOneAllowed: false,

    // PLUGIN world only
    IsResizable: false,
    IsRotatable: false,
    Is3D: false,
    HasImage: false,
    IsTiled: false,
    SupportsZElevation: false,
    SupportsColor: false,
    SupportsEffects: false,
    MustPreDraw: false,

    // PLUGIN object only
    IsSingleGlobal: true,
  },
  // PLUGIN only
  AddCommonACEs: {
    Position: false,
    SceneGraph: false,
    Size: false,
    Angle: false,
    Appearance: false,
    ZOrder: false,
  },
};

export const properties = [
  // A small, simple panel: the common defaults live here, and every one can
  // still be overridden at runtime through its matching action.
  // NOTE: this order must match the reads in src/runtime/instance.js.
  // "Enabled" is intentionally kept LAST in this panel (project convention).
  // New properties go ABOVE Enabled; Construct matches saved values by id, so
  // this does not break existing projects.
  // Must default to "events": existing projects take the default for a new
  // property, and they already start and stop their drags with events.
  {
    type: PROPERTY_TYPE.COMBO,
    id: "dragWith",
    options: {
      initialValue: "events",
      interpolatable: false,
      items: [
        { events: "Events" },
        { pointer: "Mouse or Touch" },
      ],
    },
    name: "Drag With",
    desc: "Events: start and stop drags with actions. Mouse or Touch: the object can be dragged straight away, with no events needed.",
  },
  {
    type: PROPERTY_TYPE.COMBO,
    id: "directions",
    options: {
      initialValue: "free",
      interpolatable: false,
      items: [
        { free: "Free (360)" },
        { up_down: "Up & Down" },
        { left_right: "Left & Right" },
        { four_dir: "4 Directions" },
        { eight_dir: "8 Directions" },
      ],
    },
    name: "Directions",
    desc: "The directions the object can be dragged in.",
  },
  // Must default to "none": existing projects take the default, and some of them
  // already handle walls with another behavior.
  {
    type: PROPERTY_TYPE.COMBO,
    id: "collisions",
    options: {
      initialValue: "none",
      interpolatable: false,
      items: [
        { none: "None" },
        { slide: "Slide along solids" },
        { stop: "Stop at solids" },
        { push_out: "Push out of solids" },
      ],
    },
    name: "Collisions",
    desc: "What happens when the object is dragged into an object with the Solid behavior. None: it passes through. Slide: it slides along. Stop: it stops until dragged away. Push out: it can be dragged across, and is moved to the nearest clear spot.",
  },
  {
    type: PROPERTY_TYPE.FLOAT,
    id: "breakDistance",
    options: {
      initialValue: 0,
      minValue: 0,
      interpolatable: false,
    },
    name: "Break Distance",
    desc: "Drop the object automatically if it falls this far behind the drag point, in pixels. 0 turns this off.",
  },
  {
    type: PROPERTY_TYPE.COMBO,
    id: "followMode",
    options: {
      initialValue: "speed",
      interpolatable: false,
      items: [
        { instant: "Instant" },
        { speed: "Constant Speed" },
        { spring: "Spring Physics" },
        { grid: "Grid" },
      ],
    },
    name: "Follow Mode",
    desc: "How the object moves while dragged. Each mode uses the properties with the matching name below.",
  },
  {
    type: PROPERTY_TYPE.FLOAT,
    id: "followSpeed",
    options: {
      initialValue: 0,
      minValue: 0,
      interpolatable: false,
    },
    name: "Follow Speed",
    desc: "For Constant Speed mode: how fast the object follows, in pixels per second. 0 follows instantly.",
  },
  {
    type: PROPERTY_TYPE.FLOAT,
    id: "springStiffness",
    options: {
      initialValue: 300,
      minValue: 0,
      interpolatable: false,
    },
    name: "Spring Stiffness",
    desc: "For Spring Physics mode: how strongly the spring pulls. Higher is faster and snappier. Try 100 to 600.",
  },
  {
    type: PROPERTY_TYPE.FLOAT,
    id: "springDamping",
    options: {
      initialValue: 20,
      minValue: 0,
      interpolatable: false,
    },
    name: "Spring Damping",
    desc: "For Spring Physics mode: how quickly the bounce settles. Lower is bouncier. Try 5 to 40.",
  },
  {
    type: PROPERTY_TYPE.FLOAT,
    id: "gridWidth",
    options: {
      initialValue: 32,
      minValue: 0,
      interpolatable: false,
    },
    name: "Grid Cell Width",
    desc: "For Grid mode: width of each cell, in pixels. 0 moves freely left and right.",
  },
  {
    type: PROPERTY_TYPE.FLOAT,
    id: "gridHeight",
    options: {
      initialValue: 32,
      minValue: 0,
      interpolatable: false,
    },
    name: "Grid Cell Height",
    desc: "For Grid mode: height of each cell, in pixels. 0 moves freely up and down.",
  },
  {
    type: PROPERTY_TYPE.FLOAT,
    id: "gridOriginX",
    options: {
      initialValue: 0,
      interpolatable: false,
    },
    name: "Grid Origin X",
    desc: "For Grid mode: X position the grid starts from.",
  },
  {
    type: PROPERTY_TYPE.FLOAT,
    id: "gridOriginY",
    options: {
      initialValue: 0,
      interpolatable: false,
    },
    name: "Grid Origin Y",
    desc: "For Grid mode: Y position the grid starts from.",
  },
  {
    type: PROPERTY_TYPE.FLOAT,
    id: "slotRange",
    options: {
      initialValue: 0,
      minValue: 0,
      interpolatable: false,
    },
    name: "Slot Range",
    desc: "How close the object must be to a drop slot to go into it, in pixels. Also the range of the magnet. With 0 the object must be over the slot.",
  },
  {
    type: PROPERTY_TYPE.FLOAT,
    id: "magnetStrength",
    options: {
      initialValue: 0,
      minValue: 0,
      maxValue: 1,
      interpolatable: false,
    },
    name: "Magnet Strength",
    desc: "How strongly drop slots pull the object while dragging, from 0 (no pull) to 1 (strong). Needs a Slot Range.",
  },
  {
    // Kept LAST in the panel by project convention.
    type: PROPERTY_TYPE.CHECK,
    id: "enabled",
    options: {
      initialValue: true,
      interpolatable: false,
    },
    name: "Enabled",
    desc: "Whether the object can be dragged when the layout starts.",
  },
];
