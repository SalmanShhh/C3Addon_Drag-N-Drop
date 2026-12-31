<img src="./src/icon.svg" width="100" /><br>
# Drag N Drop
<i>Drag objects with the mouse, touch, or anything else: a gamepad, a virtual cursor, or another object. Turn on Drag With: Mouse or Touch for instant dragging with no events, or use Start drag, Set drag point and Drop to control everything yourself. Includes smooth, spring and grid movement, collisions with solids, drop slots with a magnet, direction limits, break distance and throwing.</i> <br>
### Version 1.5.0.0

[<img src="https://placehold.co/200x50/4493f8/FFF?text=Download&font=montserrat" width="200"/>](https://github.com/SalmanShhh/C3Addon_Drag-N-Drop/releases/download/salmanshh_dragndrop-1.5.0.0.c3addon/salmanshh_dragndrop-1.5.0.0.c3addon)
<br>
<sub> [See all releases](https://github.com/SalmanShhh/C3Addon_Drag-N-Drop/releases) </sub> <br>

#### What's New in 1.5.0.0
- **Added:** - Collisions property and Set collisions action: a dragged object can slide along, stop at, or be pushed out of objects with the Solid behavior, with no second behavior needed. The default is None, so existing projects are unchanged.
- **Added:** - On hit solid trigger.
- **Added:** - Drop slots: turn any object, an image point on an object, or a position into a slot that dragged objects can be dropped into. The slot does not need the behavior. Choose how many objects a slot holds, use tags to change many slots at once, and turn on the magnet to pull objects in. Actions: Add drop slot, Add drop slot at position, Set slot range, Set drop slots enabled and Remove drop slots. Conditions: On drop in slot, Is in slot and Is over slot. Expressions: SlotCount, SlotTags, SlotUID, SlotX and SlotY.
- **Added:** - Drag With property: choose Mouse or Touch to make an object draggable with no events at all, including multi-touch. The default is Events, so existing projects are unchanged.
- **Added:** - Slot Range and Magnet Strength properties.
- **Added:** - Set follow mode to speed, Set follow mode to spring and Set follow mode to grid: each one switches the mode and its settings in a single action.
- **Added:** - Drag N Drop Examples.c3p: one layout per feature, plus a pull back and release band.
- **Added:** - Inventory Puzzle Example.c3p: pack items of different sizes into a grid case, turning them to fit.
- **Changed:** - Actions, conditions, expressions and properties are reworded in plain Construct terms, matching the built-in Drag & Drop behavior (On drag start, On drop).
- **Changed:** - Properties are grouped in the order you use them.
- **Changed:** - Set follow mode, Set follow speed, Set spring and Set grid are deprecated in favour of the combined actions. Set drag point to object is deprecated too: use Set drag point with Object.X and Object.Y.
- **Changed:** - The snapping actions, conditions and expressions are deprecated, because drop slots now do the same and more.
- **Changed:** - Everything deprecated is hidden when you add new events but still works in existing projects.
- **Fixed:** - Start drag following object, Set drag point to object and Add snap object now use the picked instances instead of ignoring conditions.

<sub>[View full changelog](#changelog)</sub>

---
<b><u>Author:</u></b> SalmanShh <br>
<sub>Made using [CAW](https://marketplace.visualstudio.com/items?itemName=skymen.caw) </sub><br>

## Table of Contents
- [Usage](#usage)
- [Examples Files](#examples-files)
- [Properties](#properties)
- [Actions](#actions)
- [Conditions](#conditions)
- [Expressions](#expressions)
---
## Usage
To build the addon, run the following commands:

```
npm i
npm run build
```

To run the dev server, run

```
npm i
npm run dev
```

## Examples Files
| Images | Description | Download |
| --- | --- | --- |
| <img src="./examples/Drag Example.png" width="100" /> | Drag Example | [<img src="https://placehold.co/120x30/4493f8/FFF?text=Download&font=montserrat" width="120"/>](https://github.com/SalmanShhh/C3Addon_Drag-N-Drop/raw/refs/heads/main/examples/Drag%20Example.c3p) |
| <img src="./examples/Drag N Drop Examples 01 No events.png" width="100" /><img src="./examples/Drag N Drop Examples 02 Using events.png" width="100" /><img src="./examples/Drag N Drop Examples 03 Follow modes.png" width="100" /><img src="./examples/Drag N Drop Examples 04 Directions.png" width="100" /><img src="./examples/Drag N Drop Examples 05 Collisions.png" width="100" /><img src="./examples/Drag N Drop Examples 06 Drop slots.png" width="100" /><img src="./examples/Drag N Drop Examples 07 Magnet.png" width="100" /><img src="./examples/Drag N Drop Examples 08 Slot types and tags.png" width="100" /><img src="./examples/Drag N Drop Examples 09 Throwing.png" width="100" /><img src="./examples/Drag N Drop Examples 10 Drag and release.png" width="100" /><img src="./examples/Drag N Drop Examples 11 Break distance.png" width="100" /><img src="./examples/Drag N Drop Examples 12 Follow an object.png" width="100" /> | Drag N Drop Examples | [<img src="https://placehold.co/120x30/4493f8/FFF?text=Download&font=montserrat" width="120"/>](https://github.com/SalmanShhh/C3Addon_Drag-N-Drop/raw/refs/heads/main/examples/Drag%20N%20Drop%20Examples.c3p) |
| <img src="./examples/Inventory Puzzle Example 1.png" width="100" /><img src="./examples/Inventory Puzzle Example 2.png" width="100" /> | Inventory Puzzle Example | [<img src="https://placehold.co/120x30/4493f8/FFF?text=Download&font=montserrat" width="120"/>](https://github.com/SalmanShhh/C3Addon_Drag-N-Drop/raw/refs/heads/main/examples/Inventory%20Puzzle%20Example.c3p) |

---
## Properties
| Property Name | Description | Type |
| --- | --- | --- |
| Drag With | Events: start and stop drags with actions. Mouse or Touch: the object can be dragged straight away, with no events needed. | combo |
| Directions | The directions the object can be dragged in. | combo |
| Collisions | What happens when the object is dragged into an object with the Solid behavior. None: it passes through. Slide: it slides along. Stop: it stops until dragged away. Push out: it can be dragged across, and is moved to the nearest clear spot. | combo |
| Break Distance | Drop the object automatically if it falls this far behind the drag point, in pixels. 0 turns this off. | float |
| Follow Mode | How the object moves while dragged. Each mode uses the properties with the matching name below. | combo |
| Follow Speed | For Constant Speed mode: how fast the object follows, in pixels per second. 0 follows instantly. | float |
| Spring Stiffness | For Spring Physics mode: how strongly the spring pulls. Higher is faster and snappier. Try 100 to 600. | float |
| Spring Damping | For Spring Physics mode: how quickly the bounce settles. Lower is bouncier. Try 5 to 40. | float |
| Grid Cell Width | For Grid mode: width of each cell, in pixels. 0 moves freely left and right. | float |
| Grid Cell Height | For Grid mode: height of each cell, in pixels. 0 moves freely up and down. | float |
| Grid Origin X | For Grid mode: X position the grid starts from. | float |
| Grid Origin Y | For Grid mode: Y position the grid starts from. | float |
| Slot Range | How close the object must be to a drop slot to go into it, in pixels. Also the range of the magnet. With 0 the object must be over the slot. | float |
| Magnet Strength | How strongly drop slots pull the object while dragging, from 0 (no pull) to 1 (strong). Needs a Slot Range. | float |
| Enabled | Whether the object can be dragged when the layout starts. | check |


---
## Actions
| Action | Description | Params
| --- | --- | --- |
| Drop | Stop dragging the object. Ignored if it is not being dragged. | Type             *(combo)* <br> |
| Set drag point | Set the position the dragged object follows. Use this every tick while Is dragging is true. Not needed when Drag With is set to Mouse or Touch. | X             *(number)* <br>Y             *(number)* <br> |
| Set drag point to object | Set the position the dragged object follows to another object's current position. To keep following an object, use Start drag following object instead. | Object             *(object)* <br> |
| Set enabled | Enable or disable the behavior. Disabling it also stops the current drag, without triggering On drop or On drag cancel. | Enabled             *(boolean)* <br> |
| Set throw velocity | Replace the measured throw speed for the current drag. Use it before Drop. Set both to 0 for no throw. | Velocity X             *(number)* <br>Velocity Y             *(number)* <br> |
| Start drag | Start dragging the object. It follows the drag point until you use Drop. Ignored if it is already being dragged. | Drag point X             *(number)* <br>Drag point Y             *(number)* <br>Grab mode             *(combo)* <br> |
| Start drag following object | Start dragging the object and keep following another object until you use Drop. There is no need to update the drag point yourself. Ignored if it is already being dragged. | Object             *(object)* <br>Grab mode             *(combo)* <br> |
| Set follow mode to speed | Make the object follow the drag point at a steady speed. Use 0 to follow instantly. | Speed             *(number)* <br> |
| Set follow mode to grid | Make the object jump from cell to cell on a grid while it is dragged. | Cell width             *(number)* <br>Cell height             *(number)* <br>Origin X             *(number)* <br>Origin Y             *(number)* <br> |
| Set follow mode to spring | Make the object follow the drag point as if attached by a spring. | Stiffness             *(number)* <br>Damping             *(number)* <br> |
| Set break distance | End the drag automatically if the object falls too far behind the drag point. Set to 0 to turn off. | Distance             *(number)* <br>Then             *(combo)* <br> |
| Set collisions | Choose what happens when the object is dragged into an object with the Solid behavior. | Collisions             *(combo)* <br> |
| Set directions | Limit which directions the object can be dragged in. | Directions             *(combo)* <br> |
| Set follow mode | Switches how the object moves toward the drag point: Instant (snap each tick), Constant Speed (uses Follow Speed), Spring Physics (uses Spring Stiffness and Damping), or Grid (snaps to a tile grid set by the Set grid action). | Mode             *(combo)* <br> |
| Set follow speed | How fast the object catches up to the drag point, in pixels per second. 0 = instant snap. | Speed             *(number)* <br> |
| Set grid | Sets the tile grid used by the Grid follow mode: cell width and height plus an origin offset. While Follow Mode is Grid, the object snaps to the nearest cell. A width or height of 0 leaves that axis unsnapped. | Cell width             *(number)* <br>Cell height             *(number)* <br>Origin X             *(number)* <br>Origin Y             *(number)* <br> |
| Set spring | Sets the spring-physics parameters. Stiffness controls pull strength (pixels/s^2 per pixel of displacement); damping controls oscillation bleed-off (1/s). Does not switch the follow mode — use Set follow mode to Spring Physics first. | Stiffness             *(number)* <br>Damping             *(number)* <br> |
| Add drop slot | Add an object, or an image point on it, that this object can be dropped into. Adding the same slot again only changes its settings. | Object             *(object)* <br>Image point             *(any)* <br>Max objects             *(number)* <br>Tags             *(string)* <br> |
| Add drop slot at position | Add a position in the layout as a slot. This object's origin goes on the position. | X             *(number)* <br>Y             *(number)* <br>Max objects             *(number)* <br>Tags             *(string)* <br> |
| Remove drop slots | Remove all slots with a tag, or every slot. The objects used as slots are not destroyed. | Tag             *(string)* <br> |
| Set drop slots enabled | Turn all slots with a tag on or off, for example to lock them. Nothing can be dropped into a disabled slot. An object that is already in it stays there. | Tag             *(string)* <br>Enabled             *(boolean)* <br> |
| Set slot range | Choose how close the object must be to go into a drop slot, and how strongly slots pull it while dragging. | Range             *(number)* <br>Magnet strength             *(number)* <br> |
| Add snap object | Add an object to snap to. All picked instances are added. Also set a snap radius, or use the Overlap snap mode, to turn snapping on. | Object             *(object)* <br> |
| Add snap position | Add a position to snap to. Also set a snap radius, or use the Overlap snap mode, to turn snapping on. | X             *(number)* <br>Y             *(number)* <br> |
| Clear snap targets | Remove every snap object and snap position. |  |
| Set magnet strength | How strongly the object is pulled toward an in-range snap target while dragging, from 0 (snap only on drop) to 1 (strong homing). | Strength             *(number)* <br> |
| Set snap mode | How snapping detects a target: Radius (object within snap radius) or Overlap (the drag position collides with a target object, or the dragged object overlaps it). | Mode             *(combo)* <br> |
| Set snap radius | Distance in pixels within which the object snaps to a target on drop and is magnetised while dragging. 0 disables snapping. | Radius             *(number)* <br> |


---
## Conditions
| Condition | Description | Params
| --- | --- | --- |
| Is dragging | True while the object is being dragged. |  |
| Is enabled | True if the behavior is enabled. |  |
| On drag cancel | Triggered when a drag is cancelled instead of dropped. The object does not go into a slot and is not thrown. |  |
| On drag start | Triggered when the object starts being dragged. |  |
| On drop | Triggered when the object is dropped normally. Use the Throw expressions here to throw the object. |  |
| On hit solid | Triggered when the object is dragged into a solid. Needs Collisions to be on. |  |
| Is in slot | True while the object is in a drop slot. False while it is being dragged. | Tag *(string)* <br> |
| Is over slot | True while the object is being dragged and would go into a drop slot if you let go now. Use it to highlight the slot. | Tag *(string)* <br> |
| On drop in slot | Triggered after On drop when the object went into a drop slot. Choose a tag to only react to some slots. | Tag *(string)* <br> |
| Is snapping | True while the object is being dragged and would snap if dropped now. |  |
| On snap | Triggered after On drop when the object snapped to something. Use SnappedObjectUID to find out what. |  |


---
## Expressions
| Expression | Description | Return Type | Params
| --- | --- | --- | --- |
| DragPointObjectUID | The UID of the object being followed after Start drag following object, or -1 if there is none. | number |  | 
| DragPointX | The X position the dragged object is following, in layout co-ordinates. | number |  | 
| DragPointY | The Y position the dragged object is following, in layout co-ordinates. | number |  | 
| DropReason | Why the last drag ended: "manual" if it was dropped or cancelled, or "broke_distance" if it went past the break distance. | string |  | 
| ThrowSpeed | The overall throw speed, in pixels per second. Use in On drop. | number |  | 
| ThrowVelocityX | The horizontal throw speed, in pixels per second. Use in On drop. | number |  | 
| ThrowVelocityY | The vertical throw speed, in pixels per second. Use in On drop. | number |  | 
| DistanceFromPoint | The distance between the object and the drag point, in pixels. Compared with the break distance. | number |  | 
| SpringVelocityX | The object's horizontal speed in Spring follow mode, in pixels per second. | number |  | 
| SpringVelocityY | The object's vertical speed in Spring follow mode, in pixels per second. | number |  | 
| SlotCount | How many objects are in the drop slot the object is in, with the object itself. While dragging, how many are in the slot it would go into. 0 if there is none. | number |  | 
| SlotTags | The tags of the drop slot the object is in, separated by spaces. While dragging, the slot it would go into if dropped now. Empty if there is none. | string |  | 
| SlotUID | The UID of the object whose drop slot the object is in. While dragging, the slot it would go into if dropped now. -1 if there is none, or if the slot is a position. | number |  | 
| SlotX | The X position of the drop slot the object is in. While dragging, the slot it would go into if dropped now. 0 if there is none. | number |  | 
| SlotY | The Y position of the drop slot the object is in. While dragging, the slot it would go into if dropped now. 0 if there is none. | number |  | 
| SnappedObjectUID | The UID of the object snapped to on the last drop, or -1 if it did not snap to an object. | number |  | 
| SnapTargetX | The X position of the nearest snap target while dragging, or of the one snapped to after a drop. | number |  | 
| SnapTargetY | The Y position of the nearest snap target while dragging, or of the one snapped to after a drop. | number |  | 


---
## Changelog

**1.5.0.0**
- **Added:** - Collisions property and Set collisions action: a dragged object can slide along, stop at, or be pushed out of objects with the Solid behavior, with no second behavior needed. The default is None, so existing projects are unchanged.
- **Added:** - On hit solid trigger.
- **Added:** - Drop slots: turn any object, an image point on an object, or a position into a slot that dragged objects can be dropped into. The slot does not need the behavior. Choose how many objects a slot holds, use tags to change many slots at once, and turn on the magnet to pull objects in. Actions: Add drop slot, Add drop slot at position, Set slot range, Set drop slots enabled and Remove drop slots. Conditions: On drop in slot, Is in slot and Is over slot. Expressions: SlotCount, SlotTags, SlotUID, SlotX and SlotY.
- **Added:** - Drag With property: choose Mouse or Touch to make an object draggable with no events at all, including multi-touch. The default is Events, so existing projects are unchanged.
- **Added:** - Slot Range and Magnet Strength properties.
- **Added:** - Set follow mode to speed, Set follow mode to spring and Set follow mode to grid: each one switches the mode and its settings in a single action.
- **Added:** - Drag N Drop Examples.c3p: one layout per feature, plus a pull back and release band.
- **Added:** - Inventory Puzzle Example.c3p: pack items of different sizes into a grid case, turning them to fit.
- **Changed:** - Actions, conditions, expressions and properties are reworded in plain Construct terms, matching the built-in Drag & Drop behavior (On drag start, On drop).
- **Changed:** - Properties are grouped in the order you use them.
- **Changed:** - Set follow mode, Set follow speed, Set spring and Set grid are deprecated in favour of the combined actions. Set drag point to object is deprecated too: use Set drag point with Object.X and Object.Y.
- **Changed:** - The snapping actions, conditions and expressions are deprecated, because drop slots now do the same and more.
- **Changed:** - Everything deprecated is hidden when you add new events but still works in existing projects.
- **Fixed:** - Start drag following object, Set drag point to object and Add snap object now use the picked instances instead of ignoring conditions.

**1.4.1.0**
- **Added:** - Grid follow mode: fourth Follow Mode that snaps the dragged object to a tile grid, with a Set grid action and 4 grid panel properties (Cell Width/Height, Origin X/Y).
- **Changed:** - Grid movement folded into default placement: the _tick switch now handles Grid via the same direct placement as Instant (quantization moved earlier); Instant/Speed/Spring behavior unchanged.
- **Fixed:** - Magnet in Grid mode: snap targets now pull a grid-dragged object off-grid; grid quantization runs before the magnet instead of overwriting it.
- **Fixed:** - Snapping confirmed across all four modes: snap-on-drop, On Snapped, Is snapping, and SnapTarget all verified for Instant/Speed/Spring/Grid.

**1.4.0.1**

**1.4.0.0**
- **Added:** - "Grid" Follow Mode: fourth Follow Mode option that snaps the dragged object to a tile grid, plus a Set grid action and 4 grid panel properties (Cell Width/Height, Origin X/Y).
- **Added:** - Spring Physics follow mode (earlier): Set spring action and SpringVelocityX/Y expressions.

**1.3.0.0**
- **Added:** - Follow Mode panel property (combo: Instant / Constant Speed / Spring Physics) that explicitly selects how the object chases the drag point
- **Added:** - Spring Stiffness and Spring Damping panel properties
- **Added:** - Set follow mode action to switch movement mode at runtime
- **Added:** - Set spring action to tune stiffness and damping at runtime
- **Added:** - SpringVelocityX and SpringVelocityY expressions for reading the object's live spring velocity
- **Added:** - Spring-physics movement in the runtime: Hooke's law restoring force plus viscous damping, integrated with semi-implicit Euler for frame-rate stability
- **Added:** - Save/load persistence for followMode
- **Added:** -
- **Added:** -
- **Added:** -
- **Added:** -
- **Added:** -
- **Changed:** - Throw measurement now samples the object's own spring velocity in spring mode instead of the drag-point delta, giving the physically correct release velocity

**1.2.1.0**
- **Added:** - Added "Set drag point to object" ACEs
- **Added:** - Shows icon in the Actions similar to the Built-in Addons now, to avoid confusion

**1.2.0.0**

**1.1.2.0**
- **Added:** Added a "Snap mode: radius or collision"

**1.1.1.0**
- **Changed:** clean up of ACEs & categorised.

**1.1.0.0**
- **Added:** - Snapping, Magnetism and Homing.
- **Changed:** - overhaul on the vocabulary for the ACEs.
- **Changed:** - Exposed a few simple properties
- **Changed:** - Reworked axis lock into 8Direction-style Directions

**1.0.0.0**

**0.0.0.0**
- **Added:** Initial release.
