# Drag N Drop Guide

Drag N Drop lets players drag objects around. It works in two ways:

- **With no events.** Set the **Drag With** property to **Mouse or Touch** and the object can be dragged straight away, including with several fingers at once.
- **With events.** Leave **Drag With** on **Events** and use **Start drag**, **Set drag point** and **Drop**. A gamepad button, a virtual cursor, a touch gesture or an AI routine can all control the drag this way.

While an object is dragged it follows a **drag point**, usually the mouse or touch position. The behaviour can stop the object at walls, limit the drag directions, drop the object into slots, let go of it when it is pulled too far, and move it instantly, at a steady speed, on a spring, or on a grid. It also measures the throw speed for you.

**See it working:** open `examples/Drag N Drop Examples.c3p`. It has one layout for each feature.

## Table of Contents

1. [Scenarios Where This Addon Excels](#1-scenarios-where-this-addon-excels)
2. [Core Concepts](#2-core-concepts)
3. [Project Setup](#3-project-setup)
4. [Behaviour Properties](#4-behaviour-properties)
5. [Drag Lifecycle: Start Drag and Drop](#5-drag-lifecycle-start-drag-and-drop)
6. [The Drag Point](#6-the-drag-point)
7. [Follow Modes: Grab Mode, Follow Speed, and Spring Physics](#7-follow-modes-grab-mode-follow-speed-and-spring-physics)
8. [Directions (Movement Lock)](#8-directions-movement-lock)
9. [Break Distance](#9-break-distance)
10. [Throw Velocity](#10-throw-velocity)
11. [Drop Slots and the Magnet](#11-drop-slots-and-the-magnet)
12. [Actions Reference](#12-actions-reference)
13. [Conditions Reference](#13-conditions-reference)
14. [Triggers Reference](#14-triggers-reference)
15. [Expressions Reference](#15-expressions-reference)
16. [System Use Cases](#16-system-use-cases)
17. [Game Use Cases](#17-game-use-cases)
18. [C3 Debugger](#18-c3-debugger)
19. [Scripting](#19-scripting)
20. [Collisions with Solids](#20-collisions-with-solids)
21. [Tips and Common Mistakes](#21-tips-and-common-mistakes)

## 1. Scenarios Where This Addon Excels

- **Gamepad and controller-driven UI**: Start and stop dragging from a controller button. The drag point comes from a virtual cursor or joystick, with no mouse anywhere in the chain.
- **Hold-to-grab interactions**: Adventure, puzzle, and VR-style interfaces where picking something up is a held gesture you control, not an instant click.
- **Physics-sandbox and throwing games**: Throw velocity is measured automatically, so flick-to-throw needs no per-frame accumulator.
- **Snap-to-grid and magnetic slots**: Inventory slots, jigsaw boards, and node editors where pieces pull toward and lock into place. Drop slots handle it with a range and a magnet strength.
- **Yank-to-release interactions**: Give the object a follow speed so it lags, then flick the cursor away and it auto-drops or cancels once the gap grows past a break distance, with no distance maths.
- **Tile-grid editors and builders**: Set the follow mode to Grid and the object snaps cell to cell as you drag, landing exactly on a tile. Level editors, city builders, board games, and even step sequencers (with the grid axes mapped to time and pitch) get clean alignment for free, no rounding maths in your events.
- **Springy, juicy dragging**: Spring Physics mode ties the object to the cursor with a tunable spring, so it overshoots and settles like a rubber band. Perfect for satisfying mobile UIs, wobbly creatures, slingshots, and pull-and-release charge mechanics, with the throw measured from the object's own velocity.
- **One behaviour, four feels**: Switch between Instant, Constant Speed, Spring Physics, and Grid at runtime with a single action, so the same object can snap precisely, glide, bounce, or grid-lock depending on context, like a power-up, a settings toggle, or a status effect changing how it drags.
- **Puzzle games at scale**: Dozens of draggable pieces, each respecting direction locks, all sharing one behaviour configuration.
- **Accessibility-driven input**: Switch-access, eye-gaze, or dwell-click systems can start and stop drags from any event without touching the object's drag logic.

## 2. Core Concepts

### The problem this addon solves

The built-in Drag & Drop behaviour bakes the mouse and touch connection into its engine. The moment you need gamepad dragging, a hold-to-pick-up gesture, a custom drag handle, or a VR pointer, you fall back to hand-built logic: per-frame `Set X` and `Set Y` events, instance variables tracking velocity for a throw, and a per-object "is dragging" boolean copied across every draggable type. Stopping an object being dragged through a wall, snapping it to a grid, or tearing a stuck object free all mean writing distance and overlap maths by hand every frame.

Drag N Drop replaces that with two actions, **Start Drag** and **Drop**, that you fire from any event, plus a **Set Drag Point** action you call each tick to steer the object. Dropping into slots is one action that says which objects are slots. Stopping at walls is one property. Auto-dropping an object that gets yanked too far is one action with a distance and a choice. Throw velocity is measured for you and returned when the object drops.

### Key design decisions

- **You choose who owns the drag point.** With Drag With set to Events, you call Set drag point each tick and the object follows that point. If you never set it, the object does not move while dragged. With Drag With set to Mouse or Touch, the behaviour does this for you.
- **The follow mode is explicit, never guessed.** A single **Follow Mode** choice (Instant, Constant Speed, or Spring Physics) decides how the object chases the drag point. The mode is never inferred from whether a speed or stiffness happens to be zero, so the feel is always exactly what you selected, and you can read it back in one debugger field.
- **With Events, start and stop are always yours.** Start Drag begins a drag, Drop ends it. Hover detection, click radius, and hold gestures are your event-sheet conditions.
- **One action covers both ways to end a drag.** Drop takes a *Type* choice. **Release** fires On drop and applies the measured throw. **Cancel** ends the drag silently with no throw and fires On drag cancel.
- **Break distance auto-ends a yanked drag.** Set a break distance and, when the gap between the object and the drag point grows past it (because a slow follow speed left the object lagging behind a fast cursor), the object automatically drops or cancels.
- **Collisions are built in and opt-in.** Set **Collisions** and the dragged object slides along, stops at, or is pushed out of anything with Construct's Solid behaviour. The default is None.
- **Drop slots are opt-in.** Nothing changes until you add a slot. With a magnet strength above zero, slots in range also pull the object while you drag it.
- **Throw is always measured, never auto-applied.** The behaviour hands the result to On drop as ThrowVelocityX, ThrowVelocityY, and ThrowSpeed. You read the values, scale them, and route them to Physics, Bullet, or your own system.
- **You decide what a drop means.** Drop slots put the object in place and tell you which slot it went into. What happens next is up to your events.

### Key concepts at a glance

| Term | What it means |
| --- | --- |
| **Drag Point** | The world-space point the dragged object follows each tick. You set this every frame while dragging, usually the cursor or touch position. |
| **Grab Mode** | Chosen when the drag starts: keep the object's offset from the drag point, or centre the object on it. |
| **Follow Mode** | How the object moves toward the drag point: Instant (snap), Constant Speed (capped pixels per second), or Spring Physics (a spring-damper that overshoots and settles). |
| **Follow Speed** | In Constant Speed mode, how quickly the object catches up to the drag point. 0 snaps instantly, higher values cap the catch-up speed. |
| **Spring Stiffness / Damping** | In Spring Physics mode, the pull strength toward the drag point and the bleed-off that calms the bounce. Together they decide how lively or settled the spring feels. |
| **Directions** | A movement lock, 8Direction style: free, a single axis, or snapped to 4 or 8 directions. |
| **Collisions** | What happens when the object is dragged into a solid: pass through, slide along it, stop, or be pushed out. |
| **Break Distance** | The maximum gap allowed between the object and the drag point. Exceeding it auto-drops or auto-cancels the drag. |
| **Drop Slot** | An object, image point or position the dragged object can be dropped into. It holds one object, or as many as you allow. |
| **Magnet** | A pull toward the nearest drop slot in range while dragging. |
| **Throw Velocity** | The release velocity measured from recent drag-point movement, handed back on drop for you to apply. |

## 3. Project Setup

**The quick way, with no events:**

1. Add the **Drag N Drop** behaviour to an object, such as a Sprite.
2. In the Properties Bar, set **Drag With** to **Mouse or Touch**.
3. Preview. The object can be dragged.

Only the left mouse button drags, only the top object is picked up when several overlap, and each finger can drag its own object. You can still use every trigger, such as **On drop**, and every other property.

**The flexible way, with events:**

1. Add the behaviour and leave **Drag With** on **Events**.
2. Use **Start drag** with the position you want the object to follow.
3. Every tick while dragging, use **Set drag point** with the current mouse or touch position.
4. End the drag with **Drop**. Choose Release for a normal drop, or Cancel to end the drag without a slot or a throw.

A minimal mouse-driven setup looks like this:

```text
Event: On Left mouse button Clicked on Sprite
  Action: Sprite (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Keep offset)
  // begins the drag and records the grab offset under the cursor

Event: Sprite (DragNDrop) -> Is dragging
  Action: Sprite (DragNDrop) -> Set drag point to (Mouse.X, Mouse.Y)
  // steer the object every tick while it is held

Event: On Left mouse button Released
  Action: Sprite (DragNDrop) -> Drop (Release)
  // ends the drag and reports the measured throw
```

That is the whole loop: one action to start, one to update each tick, one to stop. Everything else (directions, break distance, drop slots, throw scaling) is optional and layered on top.

## 4. Behaviour Properties

The panel keeps a small set of the most common defaults. Apart from Drag With, they can all be changed at runtime with an action, so the panel value is just the starting point.

| Property | Type | Default | Description |
| --- | --- | --- | --- |
| **Drag With** | Combo | Events | **Events**: you start and stop drags with actions. **Mouse or Touch**: the object can be dragged straight away with no events. |
| **Directions** | Combo | Free (360) | Movement lock: Free, Up & Down, Left & Right, 4 Directions, or 8 Directions. |
| **Collisions** | Combo | None | What happens when the object is dragged into an object with the Solid behaviour: None (passes through), Slide along solids, Stop at solids, or Push out of solids. See [Collisions with Solids](#20-collisions-with-solids). |
| **Break Distance** | Number | 0 | Gap to the drag point that auto-ends the drag. 0 disables it. |
| **Follow Mode** | Combo | Constant Speed | How the object moves toward the drag point: Instant (snap), Constant Speed (uses Follow Speed), Spring Physics (uses Spring Stiffness and Damping), or Grid (snaps to the tile grid below). With the default Follow Speed of 0, Constant Speed snaps instantly, so the out-of-box feel is unchanged. |
| **Follow Speed** | Number | 0 | In Constant Speed mode, the max speed in pixels per second the object catches up to the drag point. 0 is an instant snap. |
| **Spring Stiffness** | Number | 300 | Spring acceleration coefficient (pixels/s² per pixel). Only used in Spring Physics mode. 300 is a responsive, lively default. |
| **Spring Damping** | Number | 20 | Velocity bleed-off per second that calms the spring's bounce. Only used in Spring Physics mode. Around 2 × √stiffness is critically damped (no overshoot); the default 20 leaves a gentle bounce. |
| **Grid Cell Width** | Number | 32 | Tile width in pixels for the Grid follow mode. 0 leaves the X axis unsnapped. Change it at runtime with Set follow mode to grid. |
| **Grid Cell Height** | Number | 32 | Tile height in pixels for the Grid follow mode. 0 leaves the Y axis unsnapped. |
| **Grid Origin X** | Number | 0 | X offset of the grid origin in pixels. Shifts where cell boundaries fall. |
| **Grid Origin Y** | Number | 0 | Y offset of the grid origin in pixels. |
| **Slot Range** | Number | 0 | How close the object must be to a drop slot to go into it, in pixels. Also the range of the magnet. With 0 the object must be over the slot. |
| **Magnet Strength** | Number | 0 | How strongly drop slots pull the object while dragging, from 0 to 1. Needs a Slot Range. |
| **Enabled** | Boolean | true | Whether the behaviour is active when the layout starts. Kept last in the panel by convention. |

Slot Range and Magnet Strength need slots to work with. Add them with **Add drop slot**. See [Drop Slots and the Magnet](#11-drop-slots-and-the-magnet).

## 5. Drag Lifecycle: Start Drag and Drop

A drag has exactly two ends of the lifecycle, both event-driven. **Start Drag** begins a drag and fires **On drag start**. **Drop** ends it. Drop is a single action with a *Type* choice so you never have to remember a second action:

- **Release** applies the measured throw and fires **On drop**.
- **Cancel** ends silently with no throw and fires **On drag cancel**.

Start Drag is ignored if the object is already being dragged, and Drop is ignored if it is not dragging, so the lifecycle is always unambiguous. To switch from one drag straight into another, call Drop first.

```text
Event: On Touch start on Piece
  Action: Piece (DragNDrop) -> Start drag at (Touch.X, Touch.Y) (Keep offset)

Event: Piece (DragNDrop) -> On drag start
  Action: Piece -> Set animation to "Held"
  // visual feedback the moment the grab succeeds

Event: On Touch end
  Action: Piece (DragNDrop) -> Drop (Release)

Event: Piece (DragNDrop) -> On drop
  Action: Piece -> Set animation to "Idle"
```

**Gotcha:** On drag start only fires when Start Drag actually succeeds. If the object is already being dragged, the second Start Drag is silently ignored and no trigger fires.

## 6. The Drag Point

The **drag point** is the world-space coordinate the object chases each tick. When Drag With is Mouse or Touch, the behaviour keeps it updated for you. When Drag With is Events, you are responsible for keeping it updated with **Set Drag Point**, so the drag point is the single bridge between your input and the object. Call it every tick while the object is dragging, typically with a cursor, touch, or virtual-cursor value.

```text
Event: Sprite (DragNDrop) -> Is dragging
  Action: Sprite (DragNDrop) -> Set drag point to (Mouse.X, Mouse.Y)
  // for touch, use (Touch.X, Touch.Y); for a virtual cursor, use its CursorX/CursorY
```

To make a dragged object follow another object, use **Start drag following object**. It keeps the drag point on that object until you drop, with no Set drag point needed:

```text
Event: Keyboard -> On Space pressed
  Condition: Crate -> Is overlapping Claw
  Action: Crate (DragNDrop) -> Start drag following Claw (Keep offset)
  // the crate now moves with the claw until you use Drop
```

**Gotcha:** If you never call Set Drag Point, the object stays where it was grabbed. The drag point starts at the value you passed to Start Drag and only moves when you move it.

## 7. Follow Modes: Grab Mode, Follow Speed, and Spring Physics

The **follow mode** decides how the object travels toward the drag point each tick. Set it with the **Follow Mode** property, or at runtime with **Set follow mode to speed**, **Set follow mode to spring** or **Set follow mode to grid**. Each action switches the mode and sets its values together. For Instant, use Set follow mode to speed with a speed of 0. Each mode uses its own settings:

| Follow Mode | What it does | Reads |
| --- | --- | --- |
| **Instant** | The object snaps exactly onto its target every tick. Crisp and precise. | nothing extra |
| **Constant Speed** | The object closes the gap at a capped pixels-per-second rate, so it trails a fast pointer and catches up when it slows. This is the default, and with the default Follow Speed of 0 it snaps instantly. | Follow Speed |
| **Spring Physics** | The object is pulled toward the target like it is tied on a spring: it accelerates, overshoots, and settles. | Spring Stiffness, Spring Damping |
| **Grid** | The object snaps to the nearest cell of a tile grid each tick, jumping cell to cell as you drag and landing exactly on a cell when dropped. Set the cell size on the panel or with Set follow mode to grid. | Grid Cell Width / Height / Origin |

The mode is explicit. Spring Physics is always a spring even if the stiffness is misconfigured, and Constant Speed is always speed-based even if the speed is 0 (in which case it snaps). Nothing is inferred from a value being zero.

### Grab mode

Grab mode is chosen at the instant the drag begins, as the third parameter of Start Drag, because it only matters at grab time:

- **Keep offset** records the object's offset from the drag point and re-adds it each tick. The object stays exactly where you grabbed it relative to the cursor. This is the natural choice for grabbing a handle or grabbing a piece anywhere on its body.
- **Center on point** drops the offset to zero so the object's origin snaps onto the drag point. Use this when the object should jump to and centre on the pointer.

```text
Event: On Left mouse button Clicked on Card
  Action: Card (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Keep offset)
  // grabbed where clicked, no jump

Event: On Right mouse button Clicked on Card
  Action: Card (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Center on point)
  // card snaps so its origin sits under the cursor
```

### Follow speed (Constant Speed mode)

**Follow speed** is the maximum speed, in pixels per second, at which the object closes the gap to the drag point while in **Constant Speed** mode. A positive value caps how fast it can move, so when the drag point outruns it the object trails behind smoothly and catches up when the pointer slows. A follow speed of 0 in Constant Speed mode snaps the object exactly onto its target every tick.

```text
Event: On start of layout
  Action: HeavyCrate (DragNDrop) -> Set follow mode to speed (600 pixels per second)
  // the crate can chase the cursor at up to 600 px/s and lags behind a fast flick
```

**Gotcha:** Follow speed only does something in Constant Speed mode, and it is a speed cap, not a smoothing percentage. A high value (for example 2000) keeps up with almost any normal pointer motion and feels close to instant. A low value (for example 150) produces a heavy, draggy feel.

### Spring physics (Spring Physics mode)

**Spring Physics** mode attaches the object to the drag point with a virtual spring. Instead of moving at a fixed rate, the object **accelerates** toward the point under a spring force, builds up velocity, overshoots, and then settles, exactly like dragging something on a spring joint. Two numbers shape the feel, set with **Set follow mode to spring**:

- **Stiffness** is the pull strength (pixels per second squared, per pixel of distance). Higher stiffness snaps toward the point faster and harder.
- **Damping** bleeds velocity off each second. Low damping leaves a lively, bouncy wobble; high damping calms it until the object glides in with no overshoot at all.

```text
Event: On start of layout
  Action: Token (DragNDrop) -> Set follow mode to spring (stiffness 200, damping 10)
  // the token springs toward the cursor with a lively, bouncy lag

Event: On Left mouse button Clicked on Token
  Action: Token (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Keep offset)
Event: Token (DragNDrop) -> Is dragging
  Action: Token (DragNDrop) -> Set drag point to (Mouse.X, Mouse.Y)
```

The relationship between stiffness and damping is what decides the character of the spring. As a guide, **critical damping** (the fastest settle with no bounce) is around `damping = 2 × √stiffness`:

| Stiffness | Damping | Feel |
| --- | --- | --- |
| 200 | 10 | Lively, obvious oscillation and bounce |
| 200 | 28 | Critically damped, fast settle with no overshoot |
| 200 | 60 | Overdamped, slow and heavy with no bounce |
| 600 | 30 | Snappy, quick settle with a hint of bounce |
| 80 | 5 | Floaty, slow wide wobble |

While in spring mode the object's live velocity is readable through **SpringVelocityX** and **SpringVelocityY**, which is handy for a trajectory preview, a stretch effect, or feeding a particle trail. On release this same velocity becomes the throw (see [Throw Velocity](#10-throw-velocity)).

**Gotcha:** A bouncy spring (low damping) naturally overshoots, so the gap to the drag point spikes during the overshoot. If you also use a **break distance**, give it generous headroom in spring mode or the overshoot can trip an auto-drop you did not intend. Switching the follow mode away from Spring Physics clears the spring's stored velocity, so the object will not keep coasting from a previous bounce.

## 8. Directions (Movement Lock)

**Directions** constrains how the dragged object is allowed to move, in the same style as the 8Direction and VectorCursor behaviours. Each tick it rounds the object's **current movement** toward the drag point to the nearest allowed direction, so the object travels in clean axis or diagonal lines while still reaching the cursor.

| Option | Movement |
| --- | --- |
| **Free (360)** | No constraint. The object follows the drag point freely. This is the default. |
| **Up & Down** | Vertical only. The object moves up and down toward the drag point and its X is held. |
| **Left & Right** | Horizontal only. The object moves left and right toward the drag point and its Y is held. |
| **4 Directions** | Each tick's movement is rounded to the nearest cardinal direction (up, down, left, right), so the object steps toward the cursor along horizontal and vertical lines. |
| **8 Directions** | Each tick's movement is rounded to the nearest of eight compass directions (the cardinals plus the diagonals), so the object tracks the cursor along clean 45-degree lines. |

```text
Event: On start of layout
  Action: Knob (DragNDrop) -> Set directions to Left & Right
  // the knob can now only slide along its track

Event: On Left mouse button Clicked on Token
  Action: Token (DragNDrop) -> Set directions to 8 Directions
  Action: Token (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Keep offset)
  // the token chases the cursor but only ever moves along 8 compass directions
```

**Gotcha:** Because it is the movement that is rounded (not the absolute offset from where you grabbed), 4 and 8 Directions reach the cursor by stepping along their allowed lines rather than locking to a single ray. With a follow speed of 0 the object closes that gap almost instantly; raise follow speed for a visible, steady glide along the direction lines.

## 9. Break Distance

**Break distance** is the maximum gap allowed between the object and the drag point. The gap grows when the object cannot keep up with the drag point, which happens when you set a **follow speed** (so the object lags) and then move the cursor faster than the object can follow. Once the gap passes the break distance, the drag ends automatically.

The **Set break distance** action also chooses what "end" means (there is no panel row for it):

- **Drop** applies the throw and fires On drop with DropReason `"broke_distance"`.
- **Cancel** ends silently and fires On drag cancel.

A break distance of 0 (the default) disables this, and the object simply lags indefinitely and snaps back when the cursor slows. The panel **Break Distance** value uses Drop; switch to Cancel through the action when you need it.

```text
Event: On start of layout
  Action: Crate (DragNDrop) -> Set follow mode to speed (300 pixels per second)
  Action: Crate (DragNDrop) -> Set break distance to 120 (Drop)
  // the crate follows slowly; flick the cursor far past it and once the gap passes 120px it drops

Event: Crate (DragNDrop) -> On drop
  Condition: Crate (DragNDrop) -> Compare two values: DropReason = "broke_distance"
  Action: Crate -> Set animation to "Dropped"
```

**Gotcha:** Break distance measures the gap to the drag point, not the distance the object has travelled. With a follow speed of 0 the object snaps onto the drag point every tick, so the gap stays near zero and the break never triggers. Break distance only does something once the object can fall behind: with a follow speed, a spring, or [Collisions](#20-collisions-with-solids) holding it at a wall.

## 10. Throw Velocity

Throw is **always measured, never applied**. Each tick the behaviour records a velocity sample into a small ring buffer. On any release (a Drop with Release, or a break-distance Drop), it averages those samples and hands the result to On drop as **ThrowVelocityX**, **ThrowVelocityY**, and **ThrowSpeed**, in pixels per second. The behaviour never pushes this into a movement system. You read the values, scale them as you like, and route them to Physics, Bullet, or your own system.

What gets sampled depends on the follow mode. In **Instant** and **Constant Speed** modes the sample is the **drag point's** speed (your hand speed). In **Spring Physics** mode the sample is the **object's own spring velocity**, which is the physically correct throw: a lagging, springy object leaves your hand slower than the cursor was moving, and the measured throw reflects where the object was actually heading rather than where the cursor was.

```text
Event: SandboxObject (DragNDrop) -> On drop
  Action: SandboxObject (Physics) -> Set velocity to (Self.DragNDrop.ThrowVelocityX * 0.5, Self.DragNDrop.ThrowVelocityY * 0.5)
  // forward the measured flick to Physics, scaled to taste
```

To override or suppress the throw, call **Set Throw Velocity** before the release. Passing 0, 0 suppresses the throw entirely:

```text
Event: On Left mouse button Released
  Condition: System -> CardDroppedOutsidePlayArea = 1
  Action: Card (DragNDrop) -> Set throw velocity to (0, 0)
  Action: Card (DragNDrop) -> Drop (Release)
  // a release with no momentum
```

**Gotcha:** ThrowVelocityX, ThrowVelocityY, and ThrowSpeed are meaningful at drop time. Read them inside On drop. A Cancel never produces a throw, and a release into a drop slot also reports a zero throw so the placed object does not fling off.

## 11. Drop Slots and the Magnet

A drop slot is a place you can drop an object into: another object, an image point on an object, or a position. Any object you can place in a layout works: a Sprite, a Tiled Background, a Text and so on. The slot does not need this behaviour, only the object you drag does.

```text
Event: System -> On start of layout
  Action: Item (DragNDrop) -> Add drop slot Slot (image point "", max objects 1, tags "")

Event: Item (DragNDrop) -> On drop in slot ""
  Action: Text -> Set text to "In slot " & Item.DragNDrop.SlotUID
```

Drop the item on a slot and it goes to the middle of it. One Add drop slot action adds every picked instance, so without conditions all of them become slots.

Three layouts in `examples/Drag N Drop Examples.c3p` show this: "6 Drop slots", "7 Magnet" and "8 Slot types and tags".

### Range and magnet

Normally the object has to be over the slot. Two settings make it easier, both in the Properties bar and in the **Set slot range** action:

- **Slot Range**: the object also goes into the slot when it is this close, measured from its middle to the middle of the slot.
- **Magnet Strength**: slots in range pull the object while you drag it, from 0 (no pull) to 1 (strong). The pull grows as the object gets nearer. Full and disabled slots do not pull.

```text
Event: System -> On start of layout
  Action: Item (DragNDrop) -> Add drop slot Slot (image point "", max objects 1, tags "")
  Action: Item (DragNDrop) -> Set slot range to 120 (magnet strength 0.5)
```

**If you can hardly see the magnet, raise the range.** The pull is strongest halfway between the edge of the range and the slot, where it moves the object by a quarter of the range times the strength. A range of 120 at strength 1 pulls up to 30 pixels, but a range of 40 at strength 0.5 pulls only 5.

### Several objects in one slot

**Max objects** is how many objects a slot can hold: 1 for an inventory slot, 5 for a hand of cards, 0 for no limit. They all go to the same place, so use `SlotCount` to spread them out:

```text
Event: Card (DragNDrop) -> On drop in slot "pile"
  Action: Card -> Move to top of layer
  Action: Card -> Set Y to Self.Y - (Self.DragNDrop.SlotCount - 1) * 12
```

`SlotCount` includes the object itself, so the first card is 1. Keep the middle of each object over the slot, or it no longer counts as in it.

### Image points and positions

To put a slot somewhere other than the middle of an object, use an image point. One object can have several, such as the gun mounts on a ship:

```text
Event: System -> On start of layout
  Action: Gun (DragNDrop) -> Add drop slot Ship (image point "LeftGun", max objects 1, tags "gun left")
  Action: Gun (DragNDrop) -> Add drop slot Ship (image point "RightGun", max objects 1, tags "gun right")

Event: Gun (DragNDrop) -> On drop in slot "left"
  Action: Text -> Set text to "Mounted on the left"
```

For a spot with no object at all, use a position:

```text
Event: System -> On start of layout
  Action: Card (DragNDrop) -> Add drop slot at (320, 240) (max objects 1, tags "table")
```

- **The origin goes on the point.** The dragged object's origin is placed on the image point or position. For a sword that goes in a hand, put the sword's origin on its handle.
- **What counts as over it.** The dragged object has to cover the point, or be within the Slot Range of it.
- **Image points move with their object,** including when it turns or changes animation frame. An object already in the slot does not follow along. To carry it, use Add child on the slot's object in On drop in slot, and Remove from parent in On drag start.

### Tags: change many slots at once

A **tag** is a word that puts slots in a group. Give the tags when you add a slot, and separate several tags with spaces. One action then changes the whole group:

```text
Event: System -> On start of layout
  Action: Item (DragNDrop) -> Add drop slot Pocket (image point "", max objects 1, tags "bag")
  Action: Item (DragNDrop) -> Add drop slot Chest (image point "", max objects 0, tags "chest gold")
  Action: Item (DragNDrop) -> Set drop slots "chest" enabled No

Event: Player -> On collision with Key
  Action: Item (DragNDrop) -> Set drop slots "chest" enabled Yes

Event: Item (DragNDrop) -> On drop in slot "gold"
  Action: System -> Add 10 to Score
```

- **An empty tag means every slot,** everywhere you are asked for one: Set drop slots enabled, Remove drop slots, On drop in slot, Is in slot and Is over slot.
- **Several tags** such as `"chest gold"` only match slots that have all of them. Upper and lower case do not matter.
- **A disabled slot** takes no new objects. An object already in it stays there.
- **To change the tags or max objects of a slot,** add the same slot again. Empty tags leave the old tags as they are.
- **Each dragged object has its own list of slots.** That way a sword and a potion can fit in different places. In an event that picks one item, such as On drop in slot, add System > Pick all to change the slots of every item.

### Good to know

- **Full slots.** An object dropped on a full slot stays where you let go. There is room again when an object is dragged out, moved off the slot or destroyed.
- **Which slot it goes into.** The one under the drag point, usually the mouse or finger. If there is none, the nearest slot that the object covers or that is in range. When a slot is a whole object, covering the middle of the dragged object counts too, using the slot's collision polygon.
- **Objects that start on a slot count as in it** when you add the slot.
- **Slots can be on another layer,** such as a UI layer. Slots on hidden layers are ignored.
- **Objects created later** need their own Add drop slot, for new items and for new slots.

To highlight the slot the item would go into, use **Is over slot**. It is true while dragging, when letting go now would put the item in a slot:

```text
Event: Item (DragNDrop) -> Is over slot ""
  Action: Highlight -> Set position to (Item.DragNDrop.SlotX, Item.DragNDrop.SlotY)
  Action: Highlight -> Set visible
Event: System -> Else
  Action: Highlight -> Set invisible
```

To send an item back when it misses, save its position in On drag start, then:

```text
Event: Item (DragNDrop) -> On drop
  Condition: Item (DragNDrop) -> Is in slot "" (inverted)
  Action: Item -> Set position to (Item.StartX, Item.StartY)
```

**With the other features:** an object that goes into a slot is not thrown. With Collisions on, an object does not go into a slot that a solid keeps it from reaching. Cancelling a drag never puts the object in a slot.

### Moving from snapping to drop slots

Version 1.4 had separate snapping actions, such as Add snap object and On snap. Drop slots now do all of that. The old actions no longer appear in the Add action dialog, but projects that use them keep working. You do not have to change anything.

If you do want to switch, use the table in [Deprecated](#deprecated-actions-conditions-and-expressions) and note two differences:

- **Slots hold one object** unless you set Max objects. Snap objects had no limit. Use 0 for that.
- **Middle to middle.** An object goes with its middle on the middle of the slot object. Snapping used the origins.

## 12. Actions Reference

### Drag lifecycle

| Action | Description |
| --- | --- |
| **Start drag** | Begins dragging this object toward a drag point, using a grab mode of Keep offset or Center on point. Fires On drag start. Ignored if already dragging. |
| **Start drag following object** | Starts a drag that keeps following another object until you use Drop. |
| **Drop** | Ends the current drag. Release applies the measured throw and fires On drop. Cancel ends silently and fires On drag cancel. Ignored if not dragging. |

### Drag point

| Action | Description |
| --- | --- |
| **Set drag point** | Sets the position the object follows. Use every tick while dragging, usually with the mouse or touch position. Not needed when Drag With is Mouse or Touch. |

### Drag options

| Action | Description |
| --- | --- |
| **Set follow mode to speed** | Follows at a steady speed, in pixels per second. 0 follows instantly. |
| **Set follow mode to spring** | Follows as if on a spring. Stiffness is how hard it pulls, damping is how quickly the bounce settles. |
| **Set follow mode to grid** | Jumps between the cells of a grid. Sets the cell width, cell height and origin. A size of 0 leaves that axis free. |
| **Set directions** | Constrains movement to Free, Up & Down, Left & Right, 4 Directions, or 8 Directions. |
| **Set collisions** | Chooses what happens when the object is dragged into a solid: None, Slide along solids, Stop at solids, or Push out of solids. |
| **Set break distance** | Sets the maximum gap to the drag point before the drag auto-ends, and whether that end is a Drop or a Cancel. 0 disables it. |

### Drop slots

| Action | Description |
| --- | --- |
| **Add drop slot** | Adds an object, or an image point on it, as a slot. Max objects is how many it can hold, 0 for no limit. Tags put it in a group. |
| **Add drop slot at position** | Adds an X, Y position as a slot, with the same settings. |
| **Set slot range** | Sets how close the object must be to go into a slot, and how strongly slots in range pull it while dragging. |
| **Set drop slots enabled** | Turns all slots with a tag on or off, or every slot if the tag is empty. An object already in a slot stays there. |
| **Remove drop slots** | Removes all slots with a tag, or every slot if the tag is empty. |

### Throw and state

| Action | Description |
| --- | --- |
| **Set throw velocity** | Overrides the measured throw before a release. Pass 0, 0 to suppress the throw entirely. |
| **Set enabled** | Enables or disables the behaviour. Disabling cancels any in-progress drag. |

### Deprecated actions, conditions and expressions

These older ones no longer appear when you add an action, condition or expression. Projects that already use them keep working, so there is no need to change them.

| Deprecated | Use instead |
| --- | --- |
| Set drag point to object | Set drag point, with `Object.X` and `Object.Y` |
| Set follow mode | Set follow mode to speed, spring or grid |
| Set follow speed | Set follow mode to speed |
| Set spring | Set follow mode to spring |
| Set grid | Set follow mode to grid |
| Add snap object | Add drop slot, with 0 max objects |
| Add snap position | Add drop slot at position, with 0 max objects |
| Clear snap targets | Remove drop slots |
| Set snap radius, Set magnet strength | Set slot range |
| Set snap mode | Not needed: an object can always go into the slot it is over |
| On snap | On drop in slot |
| Is snapping | Is over slot |
| SnapTargetX, SnapTargetY | SlotX, SlotY |
| SnappedObjectUID | SlotUID |

## 13. Conditions Reference

These are the non-trigger state checks. The trigger conditions are listed separately in the Triggers Reference.

| Condition | Description |
| --- | --- |
| **Is dragging** | True while the object is being dragged. |
| **Is enabled** | True if the behaviour is active. |
| **Is over slot** | True while the object is being dragged and would go into a drop slot with the tag if you let go now. An empty tag means any slot. |
| **Is in slot** | True while the object is in a drop slot with the tag, or in any slot if the tag is empty. False while it is being dragged. |

## 14. Triggers Reference

| Trigger | Description |
| --- | --- |
| **On drag start** | Fires when Start Drag succeeds. Read DragPointX and DragPointY for the grab point. |
| **On drop** | Fires when a drag ends via Drop (Release) or a break-distance Drop. Read ThrowVelocityX, ThrowVelocityY, ThrowSpeed, and DropReason. |
| **On drag cancel** | Fires when a drag ends via Drop (Cancel) or a break-distance Cancel. No throw is applied. Read DropReason. |
| **On hit solid** | Fires when the object is dragged into a solid. Fires once per hit, not every tick while it is held against the solid. Needs Collisions to be on. |
| **On drop in slot** | Fires after On drop when the object went into a drop slot with the tag, or into any slot if the tag is empty. Read SlotTags, SlotCount, SlotUID, SlotX and SlotY. |

## 15. Expressions Reference

| Expression | Returns | Description |
| --- | --- | --- |
| **DragPointX** | number | Current world-space X of the drag point. |
| **DragPointY** | number | Current world-space Y of the drag point. |
| **DragPointObjectUID** | number | UID of the object being followed after Start drag following object, or -1 if there is none. |
| **DistanceFromPoint** | number | Current gap in pixels between the object and the drag point. Grows while the object lags behind a fast cursor, and drives the break-distance check. |
| **SpringVelocityX** | number | X component of the object's current spring velocity in pixels per second. Valid while in Spring Physics mode, and equals ThrowVelocityX at the moment of a spring-mode release. |
| **SpringVelocityY** | number | Y component of the object's current spring velocity in pixels per second. Valid while in Spring Physics mode, and equals ThrowVelocityY at the moment of a spring-mode release. |
| **SlotUID** | number | UID of the object whose drop slot the object is in. While dragging, the slot it would go into if dropped now. -1 if there is none, or if the slot is a position. |
| **SlotTags** | string | The tags of that slot, separated by spaces. Empty if there is none. |
| **SlotCount** | number | How many objects are in that slot, with the object itself. While dragging, how many are in the slot it would go into. |
| **SlotX**, **SlotY** | number | Where that slot is. 0 if there is none. |
| **ThrowVelocityX** | number | X component of the measured throw velocity. Meaningful at drop time, use inside On drop. |
| **ThrowVelocityY** | number | Y component of the measured throw velocity. Use inside On drop. |
| **ThrowSpeed** | number | Magnitude of the throw velocity. Use inside On drop. |
| **DropReason** | string | Why the drag ended: `"manual"` for a Drop action, `"broke_distance"` for an automatic break-distance end. Use inside On drop and On drag cancel. |

## 16. System Use Cases

### System A. Drag lifecycle

Starts and stops a drag through events and reacts to the lifecycle triggers.

- Scenario: A piece should begin moving only after the player presses it, and stop when they release.

```text
Event: On Left mouse button Clicked on Piece
  Action: Piece (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Keep offset)

Event: Piece (DragNDrop) -> Is dragging
  Action: Piece (DragNDrop) -> Set drag point to (Mouse.X, Mouse.Y)

Event: On Left mouse button Released
  Action: Piece (DragNDrop) -> Drop (Release)
```

Tip: To swap which object is dragged, call Drop on the first object before Start Drag on the second, because Start Drag is ignored while another drag on the same instance is active.

### System B. Drag point steering

The drag point is the only bridge between input and motion, so the input source can be anything.

- Scenario: The same drag logic should work for mouse, touch, and a virtual cursor.

```text
Event: VectorCursor -> On Interact Pressed
  Action: Sprite (DragNDrop) -> Start drag at (VectorCursor.CursorX, VectorCursor.CursorY) (Keep offset)

Event: Sprite (DragNDrop) -> Is dragging
  Action: Sprite (DragNDrop) -> Set drag point to (VectorCursor.CursorX, VectorCursor.CursorY)

Event: VectorCursor -> On Interact Released
  Action: Sprite (DragNDrop) -> Drop (Release)
```

Tip: There is no coupling code. Drag N Drop consumes the coordinates as plain numbers, so mouse, gamepad, and AI input are interchangeable.

### System C. Constraining movement with directions

Keeps movement predictable with a direction lock.

- Scenario: A rail piece should slide left and right only.

```text
Event: On start of layout
  Action: RailPiece (DragNDrop) -> Set directions to Left & Right

Event: On Left mouse button Clicked on RailPiece
  Action: RailPiece (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Keep offset)
Event: RailPiece (DragNDrop) -> Is dragging
  Action: RailPiece (DragNDrop) -> Set drag point to (Mouse.X, Mouse.Y)
```

Tip: Left & Right holds the piece's Y, so it tracks the cursor only along its rail. Clamp the X yourself in On drop or each tick if the rail has end-stops.

### System D. Drop slots with a magnet

Pulls the object toward slots and puts it in one when released near it.

- Scenario: Inventory items should be pulled toward nearby slots and drop into them.

```text
Event: On start of layout
  Action: Item (DragNDrop) -> Add drop slot Slot (image point "", max objects 1, tags "")

Event: On start of layout
  Action: Item (DragNDrop) -> Set slot range to 40 (magnet strength 0.5)

Event: Item (DragNDrop) -> On drop in slot ""
  Action: Audio -> Play "click" not looping
```

Tip: Use a magnet strength of 0 if you want no pull while dragging, and raise it for a sticky, assisted feel.

### System E. Yank-to-release with break distance

Lets a lagging object drop free once the cursor outruns it past a limit.

- Scenario: A heavy object that follows slowly should drop where it fell behind when flicked away.

```text
Event: On start of layout
  Action: Anvil (DragNDrop) -> Set follow mode to speed (250 pixels per second)
  Action: Anvil (DragNDrop) -> Set break distance to 100 (Drop)

Event: Anvil (DragNDrop) -> On drop
  Condition: Anvil (DragNDrop) -> Compare two values: DropReason = "broke_distance"
  Action: Audio -> Play "thud" not looping
```

Tip: Break distance needs a follow speed to be meaningful. Without one the object snaps onto the cursor each tick and the gap never grows.

### System F. Throw measurement and routing

Reads the measured throw on release and forwards it to a movement system.

- Scenario: A flicked disc should keep sliding using the Bullet behaviour.

```text
Event: Disc (DragNDrop) -> On drop
  Action: Disc (Bullet) -> Set speed to Disc.DragNDrop.ThrowSpeed
  Action: Disc (Bullet) -> Set angle of motion to angle(0, 0, Disc.DragNDrop.ThrowVelocityX, Disc.DragNDrop.ThrowVelocityY)
```

Tip: Scale ThrowSpeed if the raw drag-point speed feels too strong, and use Set throw velocity (0, 0) before Drop when a particular release should carry no momentum.

### System G. Spring-physics follow

Attaches the object to the drag point with a spring so it overshoots and settles instead of tracking rigidly.

- Scenario: A token should feel bouncy and alive as it chases the cursor, with the bounce tuned at runtime.

```text
Event: On start of layout
  Action: Token (DragNDrop) -> Set follow mode to spring (stiffness 200, damping 10)

Event: On Left mouse button Clicked on Token
  Action: Token (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Keep offset)
Event: Token (DragNDrop) -> Is dragging
  Action: Token (DragNDrop) -> Set drag point to (Mouse.X, Mouse.Y)

Event: On Right mouse button Clicked
  Action: Token (DragNDrop) -> Set follow mode to spring (stiffness 200, damping 28)
  // swap to a critically damped spring (no overshoot) without touching the mode
```

Tip: Keep stiffness fixed and raise damping toward 2 × √stiffness to take the bounce out, or lower it for more wobble. The follow mode stays Spring Physics throughout; the second action only changes the feel.

## 17. Game Use Cases

### 1. Simplest mouse drag

**Scenario:** A sprite should follow the mouse while held and stop on release.

```text
Event: On Left mouse button Clicked on Sprite
  Action: Sprite (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Keep offset)

Event: Sprite (DragNDrop) -> Is dragging
  Action: Sprite (DragNDrop) -> Set drag point to (Mouse.X, Mouse.Y)

Event: On Left mouse button Released
  Action: Sprite (DragNDrop) -> Drop (Release)
```

Note: This three-event loop is the foundation every other use case builds on.

### 2. Mobile jigsaw with multi-touch

**Scenario:** Several fingers each drag their own puzzle piece independently.

```text
Event: On Touch start on Piece
  Action: Piece (DragNDrop) -> Start drag at (Touch.XAt(Touch.TouchIndex), Touch.YAt(Touch.TouchIndex)) (Keep offset)

Event: Piece (DragNDrop) -> Is dragging
  For each Piece
  Action: Piece (DragNDrop) -> Set drag point to (Touch.XAt(0), Touch.YAt(0))

Event: On Touch end
  Action: Piece (DragNDrop) -> Drop (Release)
```

Note: Each piece carries its own behaviour instance, so independent simultaneous drags need no shared state.

### 3. Snap-to-slot inventory with magnetism

**Scenario:** An item card magnetises to inventory slots and snaps into the nearest one on release.

```text
Event: On start of layout
  Action: ItemCard (DragNDrop) -> Add drop slot Slot (image point "", max objects 1, tags "")
  Action: ItemCard (DragNDrop) -> Set slot range to 44 (magnet strength 0.5)

Event: On Left mouse button Clicked on ItemCard
  Action: ItemCard (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Keep offset)

Event: ItemCard (DragNDrop) -> On drop
  Condition: ItemCard (DragNDrop) -> Is in slot "" (inverted)
  Action: ItemCard -> Set position to (ItemCard.HomeX, ItemCard.HomeY)
  // dropped away from any slot, so return home
```

Note: The behaviour puts the card in the nearest slot for you; the inverted Is in slot check handles the "dropped in empty space" case.

### 4. Dock icon reorder

**Scenario:** A dock icon slides along the bar and snaps to the nearest slot when released.

```text
Event: On start of layout
  Action: Icon (DragNDrop) -> Set directions to Left & Right
  Repeat 6 times
  Action: Icon (DragNDrop) -> Add drop slot at (80 + loopindex * 64, 540) (max objects 1, tags "")
  Action: Icon (DragNDrop) -> Set slot range to 32 (magnet strength 0)

Event: On Left mouse button Clicked on Icon
  Action: Icon (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Keep offset)
Event: Icon (DragNDrop) -> Is dragging
  Action: Icon (DragNDrop) -> Set drag point to (Mouse.X, Mouse.Y)

Event: Icon (DragNDrop) -> On drop in slot ""
  Action: System -> Reorder the dock by Icon.X
```

Note: Left & Right keeps the icon on the bar, and the row of slot positions puts it in the nearest slot on release.

### 5. Physics sandbox throw

**Scenario:** A sandbox object is dragged, swung, and released into the Physics simulation.

```text
Event: On Left mouse button Clicked on Crate
  Action: Crate (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Keep offset)

Event: Crate (DragNDrop) -> Is dragging
  Action: Crate (DragNDrop) -> Set drag point to (Mouse.X, Mouse.Y)

Event: Crate (DragNDrop) -> On drop
  Action: Crate (Physics) -> Set velocity to (Self.DragNDrop.ThrowVelocityX, Self.DragNDrop.ThrowVelocityY)
```

Note: Natural flick-throws with no accumulator code, because the velocity was measured for you.

### 6. Yank a heavy object free

**Scenario:** A heavy crate that follows slowly should let go where it fell behind when the player flicks the cursor away.

```text
Event: On start of layout
  Action: Crate (DragNDrop) -> Set follow mode to speed (220 pixels per second)
  Action: Crate (DragNDrop) -> Set break distance to 100 (Drop)

Event: On Left mouse button Clicked on Crate
  Action: Crate (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Keep offset)

Event: Crate (DragNDrop) -> Is dragging
  Action: Crate (DragNDrop) -> Set drag point to (Mouse.X, Mouse.Y)
```

Note: The slow follow speed lets the cursor outrun the crate; a hard flick grows the gap past 100px and drops it where it lagged, with no distance maths in your events.

### 7. Claw machine crane

**Scenario:** An arcade claw floats heavily over the cabinet, stays inside the glass, and drops to release a prize.

```text
Event: On start of layout
  Action: Claw (DragNDrop) -> Set follow mode to speed (220 pixels per second)
  Action: Claw (DragNDrop) -> Start drag at (Claw.X, Claw.Y) (Center on point)
  // the claw is always under control, drifting heavily as the joystick steers it

Event: Every tick
  Action: System -> Set ClawX to clamp(ClawX + Gamepad.Axis(0,0), CabinetLeft, CabinetRight)
  Action: System -> Set ClawY to clamp(ClawY + Gamepad.Axis(0,1), CabinetTop, CabinetBottom)
  Action: Claw (DragNDrop) -> Set drag point to (ClawX, ClawY)

Event: On "Drop" button pressed
  Action: Claw (DragNDrop) -> Drop (Release)
  // lower-and-grab logic runs from On drop
```

Note: Follow speed gives the floaty crane feel; clamp the drag point to the cabinet bounds so the claw stays inside the glass, all without a single Set X / Set Y on the claw.

### 8. Pinball plunger

**Scenario:** Pulling the plunger straight down and releasing launches the ball, harder the further it was pulled.

```text
Event: On start of layout
  Action: Plunger (DragNDrop) -> Set directions to Up & Down

Event: On Left mouse button Clicked on Plunger
  Action: Plunger (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Keep offset)
Event: Plunger (DragNDrop) -> Is dragging
  Action: Plunger (DragNDrop) -> Set drag point to (Mouse.X, Mouse.Y)

Event: On Left mouse button Released
  Action: Plunger (DragNDrop) -> Drop (Release)
Event: Plunger (DragNDrop) -> On drop
  Action: Ball (Physics) -> Apply impulse (0, -(Plunger.Y - Plunger.RestY) * 4) at image point 0
  Action: Plunger -> Set position to (Plunger.X, Plunger.RestY)
```

Note: Up & Down keeps the plunger on its shaft, and the pulled distance (current Y minus rest Y) becomes the launch power, so no throw is needed.

### 9. Yank-to-cancel a card play

**Scenario:** A card dragged toward the board snaps back to hand if the player yanks it far too fast.

```text
Event: On start of layout
  Action: Card (DragNDrop) -> Set follow mode to speed (500 pixels per second)
  Action: Card (DragNDrop) -> Set break distance to 160 (Cancel)

Event: On Left mouse button Clicked on Card
  Action: Card (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Keep offset)
Event: Card (DragNDrop) -> Is dragging
  Action: Card (DragNDrop) -> Set drag point to (Mouse.X, Mouse.Y)

Event: Card (DragNDrop) -> On drag cancel
  Action: Card -> Set position to (Card.HandX, Card.HandY)
```

Note: A break-distance Cancel ends silently and applies no throw, so a hard flick past 160px snaps the card back to hand instead of dropping it.

### 10. Circuit wiring puzzle

**Scenario:** A wire end is routed in neat 8-direction segments and snaps onto the nearest port to complete a connection.

```text
Event: On start of layout
  Action: WireEnd (DragNDrop) -> Add drop slot Port (image point "", max objects 1, tags "")
  Action: WireEnd (DragNDrop) -> Set slot range to 30 (magnet strength 0.6)

Event: On Left mouse button Clicked on WireEnd
  Action: WireEnd (DragNDrop) -> Set directions to 8 Directions
  Action: WireEnd (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Keep offset)
Event: WireEnd (DragNDrop) -> Is dragging
  Action: WireEnd (DragNDrop) -> Set drag point to (Mouse.X, Mouse.Y)

Event: WireEnd (DragNDrop) -> On drop in slot ""
  Action: System -> Connect WireEnd to object WireEnd.DragNDrop.SlotUID
```

Note: 8 Directions keeps the wire running along clean diagonals and cardinals, while the drop slot puts it on a port and SlotUID tells you which one.

### 11. Gamepad drag with a virtual cursor

**Scenario:** A controller drives the whole interaction with no mouse anywhere.

```text
Event: VectorCursor -> On Interact Pressed
  Action: Sprite (DragNDrop) -> Start drag at (VectorCursor.CursorX, VectorCursor.CursorY) (Keep offset)

Event: Sprite (DragNDrop) -> Is dragging
  Action: Sprite (DragNDrop) -> Set drag point to (VectorCursor.CursorX, VectorCursor.CursorY)

Event: VectorCursor -> On Interact Released
  Action: Sprite (DragNDrop) -> Drop (Release)
```

Note: Swap the input source freely. Mouse and gamepad behave identically because the drag point is just two numbers.

### 12. Hold-to-grab pickup

**Scenario:** Picking something up is a held gesture, not an instant click.

```text
Event: Mouse -> Cursor is over Object
  Condition: Mouse -> Left button is down
  Condition: System -> HoldTimer >= 0.4
  Condition: Object (DragNDrop) -> Is dragging (inverted)
  Action: Object (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Keep offset)
```

Note: Because Start Drag is event-driven, the grab gesture is entirely yours to define.

### 13. Spaceship docking

**Scenario:** A drifting ship is nudged toward a station port, magnetises into the docking slot from a distance, and locks when released.

```text
Event: On start of layout
  Action: Ship (DragNDrop) -> Add drop slot at (Station.DockX, Station.DockY) (max objects 1, tags "")
  Action: Ship (DragNDrop) -> Set slot range to 120 (magnet strength 1)
  Action: Ship (DragNDrop) -> Set follow mode to speed (180 pixels per second)
  // strong long-range pull plus a slow, weighty glide into the dock

Event: On Tractor button held
  Action: Ship (DragNDrop) -> Start drag at (Ship.X, Ship.Y) (Center on point)
Event: Ship (DragNDrop) -> Is dragging
  Action: Ship (DragNDrop) -> Set drag point to (Reticle.X, Reticle.Y)

Event: On Tractor button released
  Action: Ship (DragNDrop) -> Drop (Release)
Event: Ship (DragNDrop) -> On drop in slot ""
  Action: System -> Set Docked to 1
```

Note: A wide slot range with magnet strength 1 draws the ship into the dock as it nears, and follow speed gives the heavy, assisted glide.

### 14. Fishing reel-in

**Scenario:** The line chases a darting fish toward the boat, but a lunge faster than the line can take snaps it.

```text
Event: On start of layout
  Action: Line (DragNDrop) -> Set follow mode to speed (300 pixels per second)
  Action: Line (DragNDrop) -> Set break distance to 160 (Cancel)
  Action: Line (DragNDrop) -> Add drop slot Boat (image point "", max objects 1, tags "")
  Action: Line (DragNDrop) -> Set slot range to 70 (magnet strength 0)

Event: On Fish hooked
  Action: Line (DragNDrop) -> Start drag at (Fish.X, Fish.Y) (Center on point)
Event: Line (DragNDrop) -> Is dragging
  Action: Line (DragNDrop) -> Set drag point to (Fish.X, Fish.Y)
  // the fish darts; the line, capped at 300 px/s, lags behind a hard lunge

Event: On "Net" button pressed
  Action: Line (DragNDrop) -> Drop (Release)
Event: Line (DragNDrop) -> On drop in slot ""
  Action: System -> Add 1 to FishCaught
Event: Line (DragNDrop) -> On drag cancel
  Action: System -> Set Text to "The line snapped!"
```

Note: Follow speed caps the reel, so a hard lunge grows the gap past the break distance and snaps the line, while netting the fish within range of the boat counts as a catch.

### 15. Marionette puppet hand

**Scenario:** A puppet's hand hangs from a string and trails the control point with a soft, swinging lag.

```text
Event: On start of layout
  Action: PuppetHand (DragNDrop) -> Set follow mode to speed (400 pixels per second)
  // a modest follow speed makes the string swing and settle instead of snapping rigidly

Event: On Left mouse button Clicked on Control
  Action: PuppetHand (DragNDrop) -> Start drag at (PuppetHand.X, PuppetHand.Y) (Center on point)
Event: PuppetHand (DragNDrop) -> Is dragging
  Action: PuppetHand (DragNDrop) -> Set drag point to (Mouse.X, Mouse.Y)

Event: On Left mouse button Released
  Action: PuppetHand (DragNDrop) -> Drop (Release)
```

Note: Follow speed alone turns a rigid drag into a trailing, marionette-like motion, with no physics behaviour required.

### 16. Scale a flick into a fast launch

**Scenario:** A slingshot projectile should launch faster than the raw drag speed.

```text
Event: Projectile (DragNDrop) -> On drop
  Action: Projectile (Bullet) -> Set speed to (Projectile.DragNDrop.ThrowSpeed * 2.5)
  Action: Projectile (Bullet) -> Set angle of motion to angle(0, 0, Projectile.DragNDrop.ThrowVelocityX, Projectile.DragNDrop.ThrowVelocityY)
```

Note: ThrowSpeed gives magnitude, and the angle expression turns the velocity components into a launch direction.

### 17. Accessible switch-access drag

**Scenario:** One switch press starts a drag, a second press ends it, driven by a timed cursor.

```text
Event: On Switch pressed
  Condition: Highlighted (DragNDrop) -> Is dragging (inverted)
  Action: Highlighted (DragNDrop) -> Start drag at (DwellCursor.X, DwellCursor.Y) (Keep offset)

Event: On Switch pressed
  Condition: Highlighted (DragNDrop) -> Is dragging
  Action: Highlighted (DragNDrop) -> Drop (Release)
```

Note: The same drag logic serves switch, dwell, and pointer input because nothing is hard-wired to a device.

### 18. Highlight the slot under the piece

**Scenario:** While dragging, the slot the piece would drop into should glow.

```text
Event: Piece (DragNDrop) -> Is dragging
  Condition: Piece (DragNDrop) -> Is over slot ""
  Action: Glow -> Set position to (Piece.DragNDrop.SlotX, Piece.DragNDrop.SlotY)
  Action: Glow -> Set visible

Event: Piece (DragNDrop) -> Is dragging
  Condition: Piece (DragNDrop) -> Is over slot "" (inverted)
  Action: Glow -> Set invisible
```

Note: Is over slot plus SlotX and SlotY show where the piece will go without your own distance loop.

### 19. Tug-of-war rope snap

**Scenario:** Pulling the rope handle works until you yank past the strain limit, when the rope snaps and flings the handle back.

```text
Event: On start of layout
  Action: Handle (DragNDrop) -> Set directions to Left & Right
  Action: Handle (DragNDrop) -> Set break distance to 180 (Drop)
  // pull horizontally; over-straining past 180px snaps the rope and applies the flick

Event: On Touch start on Handle
  Action: Handle (DragNDrop) -> Start drag at (Touch.X, Touch.Y) (Keep offset)
Event: Handle (DragNDrop) -> Is dragging
  Action: Handle (DragNDrop) -> Set drag point to (Touch.X, Touch.Y)

Event: Handle (DragNDrop) -> On drop
  Condition: Handle (DragNDrop) -> Compare two values: DropReason = "broke_distance"
  Action: Handle (Bullet) -> Set speed to Handle.DragNDrop.ThrowSpeed
  Action: Handle (Bullet) -> Set angle of motion to 180
```

Note: A break-distance Drop applies the measured throw, so the snapped rope launches the handle with whatever speed the player was pulling at. A normal release (DropReason "manual") just lets go.

### 20. Scrapyard magnet crane

**Scenario:** A scrap crane drags junk that is strongly pulled toward whichever recycling bin is nearest, dropping it in on release.

```text
Event: On start of layout
  Action: Scrap (DragNDrop) -> Add drop slot Bin (image point "", max objects 0, tags "")
  Action: Scrap (DragNDrop) -> Set slot range to 200 (magnet strength 0.9)
  // a wide radius and strong pull make junk leap into a nearby bin

Event: On Magnet button held on Scrap
  Action: Scrap (DragNDrop) -> Start drag at (Scrap.X, Scrap.Y) (Center on point)
Event: Scrap (DragNDrop) -> Is dragging
  Action: Scrap (DragNDrop) -> Set drag point to (Crane.X, Crane.Y)

Event: On Magnet button released
  Action: Scrap (DragNDrop) -> Drop (Release)
Event: Scrap (DragNDrop) -> On drop in slot ""
  Action: System -> Add 10 to Score
  Action: Scrap -> Destroy
```

Note: A high magnet strength over a large range makes sorting feel assisted. On drop in slot scores the drop, and SlotUID tells you which bin caught it.

### 21. Branch on why the drag ended

**Scenario:** A dropped piece should behave differently for a manual drop versus an automatic break.

```text
Event: Piece (DragNDrop) -> On drop
  Condition: Piece (DragNDrop) -> Compare two values: DropReason = "manual"
  Action: Piece -> Set animation to "Placed"

Event: Piece (DragNDrop) -> On drop
  Condition: Piece (DragNDrop) -> Compare two values: DropReason = "broke_distance"
  Action: Piece -> Set animation to "Snagged"
```

Note: DropReason is `"manual"` for a Drop action and `"broke_distance"` for a break-distance end.

### 22. Telekinesis gravity gun

**Scenario:** A psychic power grabs a distant object, hauls it in slowly, and hurls it exactly where the player aims on release.

```text
Event: On "Pull" key pressed
  Condition: TargetObject (DragNDrop) -> Is dragging (inverted)
  Action: TargetObject (DragNDrop) -> Set follow mode to speed (500 pixels per second)
  Action: TargetObject (DragNDrop) -> Start drag at (TargetObject.X, TargetObject.Y) (Center on point)
  // grab whatever the reticle is over and reel it toward the player

Event: TargetObject (DragNDrop) -> Is dragging
  Action: TargetObject (DragNDrop) -> Set drag point to (Player.X, Player.Y)

Event: On "Throw" key pressed
  Action: TargetObject (DragNDrop) -> Set throw velocity to (cos(Player.Angle) * 900, sin(Player.Angle) * 900)
  Action: TargetObject (DragNDrop) -> Drop (Release)
Event: TargetObject (DragNDrop) -> On drop
  Action: TargetObject (Physics) -> Set velocity to (Self.DragNDrop.ThrowVelocityX, Self.DragNDrop.ThrowVelocityY)
```

Note: Set throw velocity overrides the measured flick, so the object launches along the player's aim rather than wherever the drag point happened to be moving.

### 23. Chess piece onto the square under the cursor

**Scenario:** A chess piece is larger than a board square, so it should land on whichever square the cursor is over, not the square nearest the piece's centre.

```text
Event: On start of layout
  Action: ChessPiece (DragNDrop) -> Add drop slot BoardSquare (image point "", max objects 0, tags "")
  // max objects 0, so a piece can also land on a square with an enemy piece

Event: On Left mouse button Clicked on ChessPiece
  Action: ChessPiece (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Keep offset)
Event: ChessPiece (DragNDrop) -> Is dragging
  Action: ChessPiece (DragNDrop) -> Set drag point to (Mouse.X, Mouse.Y)

Event: On Left mouse button Released
  Action: ChessPiece (DragNDrop) -> Drop (Release)
Event: ChessPiece (DragNDrop) -> On drop in slot ""
  Action: ChessPiece -> Set instance variable TargetSquare to ChessPiece.DragNDrop.SlotUID
  // the piece is already centred on the hovered square; validate the move from here
```

Note: The slot under the drag point always comes first, so the piece goes to the square under the pointer even though it covers several.

### 24. Trading card onto a play zone

**Scenario:** Drop a card onto whichever large play zone the cursor is inside, even when the card sits near two zones at once.

```text
Event: On start of layout
  Action: Card (DragNDrop) -> Add drop slot DropZone (image point "", max objects 0, tags "")
  // max objects 0, so a zone holds any number of cards

Event: On Left mouse button Clicked on Card
  Action: Card (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Keep offset)
Event: Card (DragNDrop) -> Is dragging
  Action: Card (DragNDrop) -> Set drag point to (Mouse.X, Mouse.Y)

Event: Card (DragNDrop) -> Is dragging
  Condition: Card (DragNDrop) -> Is over slot ""
  Action: PlayHint -> Set visible
  // "valid drop" cue while the cursor is over any zone
Event: Card (DragNDrop) -> Is dragging
  Condition: Card (DragNDrop) -> Is over slot "" (inverted)
  Action: PlayHint -> Set invisible

Event: On Left mouse button Released
  Action: Card (DragNDrop) -> Drop (Release)
Event: Card (DragNDrop) -> On drop in slot ""
  Action: System -> Play card Card into zone Card.DragNDrop.SlotUID
Event: Card (DragNDrop) -> On drop
  Condition: Card (DragNDrop) -> Is in slot "" (inverted)
  Action: Card -> Set position to (Card.HandX, Card.HandY)
  // released outside every zone, so return to hand
```

Note: The zone under the cursor always comes first, so a card near two zones goes to the one you point at. Is over slot shows the "valid drop" cue, and SlotUID tells you which zone received the card.

### 25. Merge or craft by dragging one item onto another

**Scenario:** Dragging an item onto another item combines them, where every item is also a slot.

```text
Event: On start of layout
  Action: Item (DragNDrop) -> Add drop slot Item (image point "", max objects 1, tags "")
  // every Item can be dropped on any other Item (never on itself)

Event: On Left mouse button Clicked on Item
  Action: Item (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Keep offset)
Event: Item (DragNDrop) -> Is dragging
  Action: Item (DragNDrop) -> Set drag point to (Mouse.X, Mouse.Y)

Event: On Left mouse button Released
  Action: Item (DragNDrop) -> Drop (Release)
Event: Item (DragNDrop) -> On drop in slot ""
  Action: System -> Combine Item with object Item.DragNDrop.SlotUID
```

Note: Adding the whole Item type is safe because an object is never its own slot. Dropping one item on another triggers On drop in slot with the UID of the other item in SlotUID, ready for a merge or craft.

### 26. Map marker onto an irregular territory

**Scenario:** Drop a marker onto an irregularly shaped territory and register the region the cursor is actually inside, which a circular radius cannot represent, without teleporting the marker to the region's origin.

```text
Event: On start of layout
  Action: Marker (DragNDrop) -> Add drop slot Territory (image point "", max objects 0, tags "")
  // slots use the collision polygon, so irregular shapes work

Event: On Left mouse button Clicked on Marker
  Action: Marker (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Keep offset)
Event: Marker (DragNDrop) -> Is dragging
  Action: Marker (DragNDrop) -> Set drag point to (Mouse.X, Mouse.Y)

Event: On Left mouse button Released
  Action: Marker (DragNDrop) -> Drop (Release)
Event: Marker (DragNDrop) -> On drop in slot ""
  Action: System -> Assign marker to territory Marker.DragNDrop.SlotUID
  Action: Marker -> Set position to (Marker.DragNDrop.DragPointX, Marker.DragNDrop.DragPointY)
  // keep the marker where it was dropped; only record which territory it landed on
Event: Marker (DragNDrop) -> On drop
  Condition: Marker (DragNDrop) -> Is in slot "" (inverted)
  Action: Marker -> Set position to (Marker.HomeX, Marker.HomeY)
  // dropped on the sea with no territory under the cursor, so go back home
```

Note: The cursor is tested against the collision polygon of each territory, so an irregular region works. A drop normally moves the object to the middle of the slot, so here On drop in slot moves the marker back to DragPointX and DragPointY, where the player dropped it.

### 27. Bouncy snap into an inventory slot

**Scenario:** An item should spring toward the cursor with a satisfying overshoot while held, then bounce into the nearest slot when released. (Orthodox)

```text
Event: On start of layout
  Action: Item (DragNDrop) -> Set follow mode to spring (stiffness 300, damping 18)
  Action: Item (DragNDrop) -> Add drop slot Slot (image point "", max objects 1, tags "")
  Action: Item (DragNDrop) -> Set slot range to 44 (magnet strength 0.5)

Event: On Left mouse button Clicked on Item
  Action: Item (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Keep offset)
Event: Item (DragNDrop) -> Is dragging
  Action: Item (DragNDrop) -> Set drag point to (Mouse.X, Mouse.Y)

Event: On Left mouse button Released
  Action: Item (DragNDrop) -> Drop (Release)
Event: Item (DragNDrop) -> On drop in slot ""
  Action: Audio -> Play "click" not looping
```

Note: Spring mode adds the juicy overshoot while dragging; the drop slot still places the item exactly in the slot on release and gives no throw, so the bounce never flings it back out. A moderate damping of 18 keeps the wobble pleasant rather than chaotic.

### 28. Elastic notification banner

**Scenario:** A HUD banner slides in from offscreen and wobbles elastically to rest, driven entirely by the behaviour with no pointer involved. (Orthodox)

```text
Event: On start of layout
  Action: Banner (DragNDrop) -> Set follow mode to spring (stiffness 180, damping 12)
  Action: Banner (DragNDrop) -> Start drag at (Banner.X, Banner.Y) (Center on point)
  // grab the banner by itself so it follows a target point we control

Event: On notification raised
  Action: Banner (DragNDrop) -> Set drag point to (BannerRestX, BannerRestY)
  // the banner springs up to its resting slot and bounces to a stop

Event: On notification dismissed
  Action: Banner (DragNDrop) -> Set drag point to (BannerRestX, 0 - Banner.Height)
  // springs back offscreen
```

Note: The drag point does not have to be an input device. Here it is a fixed UI anchor, so the spring becomes a self-contained "ease with overshoot" animator for menus, toasts, and panels, no tweening plugin required.

### 29. Wobbly slime you can grab

**Scenario:** A slime creature jiggles and wobbles as the player drags it around, feeling soft and alive. (Unorthodox)

```text
Event: On start of layout
  Action: Slime (DragNDrop) -> Set follow mode to spring (stiffness 120, damping 6)
  // low stiffness and low damping give a loose, gelatinous wobble

Event: On Touch start on Slime
  Action: Slime (DragNDrop) -> Start drag at (Touch.X, Touch.Y) (Keep offset)
Event: Slime (DragNDrop) -> Is dragging
  Action: Slime (DragNDrop) -> Set drag point to (Touch.X, Touch.Y)
  Action: Slime -> Set width to 64 + abs(Slime.DragNDrop.SpringVelocityX) * 0.05
  Action: Slime -> Set height to 64 + abs(Slime.DragNDrop.SpringVelocityY) * 0.05
  // squash and stretch the body from the live spring velocity

Event: On Touch end
  Action: Slime (DragNDrop) -> Drop (Release)
```

Note: Reading SpringVelocityX and SpringVelocityY each tick drives a squash-and-stretch directly from the spring's motion, so the slime bulges in the direction it is being flung. A very low damping is what sells the gooey, overshooting wobble.

### 30. Spring slingshot with a live trajectory preview

**Scenario:** Pull a projectile back against a spring, see a predicted arc from the spring's live velocity while aiming, and launch it on release. (Orthodox)

```text
Event: On start of layout
  Action: Projectile (DragNDrop) -> Set follow mode to spring (stiffness 90, damping 4)
  // a soft, springy pull that lets the projectile lag well behind the cursor

Event: On Left mouse button Clicked on Projectile
  Action: Projectile (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Center on point)
Event: Projectile (DragNDrop) -> Is dragging
  Action: Projectile (DragNDrop) -> Set drag point to (Mouse.X, Mouse.Y)
  Action: AimDot -> Set position to (Projectile.X + Projectile.DragNDrop.SpringVelocityX * 0.3, Projectile.Y + Projectile.DragNDrop.SpringVelocityY * 0.3)
  // project the current spring velocity forward to preview the launch

Event: On Left mouse button Released
  Action: Projectile (DragNDrop) -> Drop (Release)
Event: Projectile (DragNDrop) -> On drop
  Action: Projectile (Physics) -> Set velocity to (Self.DragNDrop.ThrowVelocityX * 1.5, Self.DragNDrop.ThrowVelocityY * 1.5)
```

Note: In spring mode the throw is the object's own velocity, so the trajectory you previewed from SpringVelocityX/Y matches what gets launched. The release ThrowVelocity equals the spring velocity at that instant, scaled here for extra punch.

**A pull with a maximum length:** the "10 Drag and release" layout in `examples/Drag N Drop Examples.c3p` stretches a band from where you press, changes its color, stops at a set length and springs back on release. The limit is in Set drag point, which follows the pointer but never goes further than `MaxPull` from the start:

```text
Event: Handle (DragNDrop) -> Is dragging
  Action: Handle (DragNDrop) -> Set drag point to
    X: StartX + cos(angle(StartX, StartY, Touch.X, Touch.Y)) * min(distance(StartX, StartY, Touch.X, Touch.Y), MaxPull)
    Y: StartY + sin(angle(StartX, StartY, Touch.X, Touch.Y)) * min(distance(StartX, StartY, Touch.X, Touch.Y), MaxPull)
```

### 31. "Shaky hands" placement challenge

**Scenario:** A status effect makes the cursor feel jittery and overshooting, so placing objects precisely becomes a deliberate challenge that can be toggled on and off. (Unorthodox)

```text
Event: On Left mouse button Clicked on Bomb
  Action: Bomb (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Keep offset)
Event: Bomb (DragNDrop) -> Is dragging
  Action: Bomb (DragNDrop) -> Set drag point to (Mouse.X, Mouse.Y)

Event: On "Defuse" status applied
  Action: Bomb (DragNDrop) -> Set follow mode to spring (stiffness 260, damping 5)
  // nervous, overshooting hands: hard to place on the exact wire

Event: On "Defuse" status cleared
  Action: Bomb (DragNDrop) -> Set follow mode to speed (0 pixels per second)
  // steady hands again: pixel-perfect snapping
```

Note: Switching the follow mode at runtime turns spring overshoot into a gameplay modifier. Following at speed 0 (instant) clears the spring's stored velocity, so the cursor stops dead the moment the steadying effect kicks in, with no leftover drift.

### 32. Wrecking ball pendulum swing

**Scenario:** Grab a heavy ball on a long spring, swing it back and forth to build momentum, and release to smash a wall with the carried speed. (Unorthodox)

```text
Event: On start of layout
  Action: Ball (DragNDrop) -> Set follow mode to spring (stiffness 40, damping 2)
  // a very soft, barely-damped spring swings like a heavy pendulum

Event: On Touch start on Ball
  Action: Ball (DragNDrop) -> Start drag at (Ball.X, Ball.Y) (Center on point)
Event: Ball (DragNDrop) -> Is dragging
  Action: Ball (DragNDrop) -> Set drag point to (Touch.X, Touch.Y)
  // drag the anchor; the ball lags and swings under it

Event: On Touch end
  Action: Ball (DragNDrop) -> Drop (Release)
Event: Ball (DragNDrop) -> On drop
  Action: Ball (Physics) -> Set velocity to (Self.DragNDrop.ThrowVelocityX, Self.DragNDrop.ThrowVelocityY)
  // hand the swing's momentum straight to Physics for the smash
```

Note: With tiny stiffness and almost no damping the ball trails far behind the anchor and keeps swinging, so timing the release at the bottom of a swing delivers the most momentum. The measured throw is the ball's real velocity, so a well-timed swing hits much harder than a lazy one.

### 33. Tile map editor placement

**Scenario:** A level editor where dragged tiles snap cleanly to a 32x32 grid so they always line up. (Orthodox)

```text
Event: On start of layout
  Action: Tile (DragNDrop) -> Set follow mode to grid (32 x 32, origin 0, 0)

Event: On Left mouse button Clicked on Tile
  Action: Tile (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Center on point)
Event: Tile (DragNDrop) -> Is dragging
  Action: Tile (DragNDrop) -> Set drag point to (Mouse.X, Mouse.Y)

Event: On Left mouse button Released
  Action: Tile (DragNDrop) -> Drop (Release)
```

Note: In Grid follow mode the tile jumps cell to cell as you move, so it is always aligned. Use Center on point so the tile centres on the cursor's cell, and it lands exactly on a cell when dropped.

### 34. Tower defense build placement

**Scenario:** Drag a tower preview that snaps to the build grid, then confirm the cell is buildable on release. (Orthodox)

```text
Event: On start of layout
  Action: TowerGhost (DragNDrop) -> Set follow mode to grid (64 x 64, origin 32, 32)
  // origin 32, 32 centres the ghost inside each 64px cell

Event: On Build button pressed
  Action: TowerGhost (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Center on point)
Event: TowerGhost (DragNDrop) -> Is dragging
  Action: TowerGhost (DragNDrop) -> Set drag point to (Mouse.X, Mouse.Y)

Event: On Left mouse button Released
  Action: TowerGhost (DragNDrop) -> Drop (Release)
Event: TowerGhost (DragNDrop) -> On drop
  Condition: System -> CellIsBuildable(TowerGhost.X, TowerGhost.Y) = 1
  Action: System -> Create Tower at (TowerGhost.X, TowerGhost.Y)
```

Note: The grid origin offset places the ghost at cell centres rather than corners. Because the ghost is always grid-aligned while dragging, the buildable check in On drop just reads its snapped position.

### 35. Beat-grid step sequencer

**Scenario:** Drag note blocks onto a sequencer where the X grid is musical time steps and the Y grid is pitch lanes, an entirely non-spatial use of grid snapping. (Unorthodox)

```text
Event: On start of layout
  Action: Note (DragNDrop) -> Set follow mode to grid (48 x 24, origin SeqLeft, SeqTop)
  // 48px per 1/8 beat across, 24px per pitch lane down

Event: On Left mouse button Clicked on Note
  Action: Note (DragNDrop) -> Start drag at (Mouse.X, Mouse.Y) (Center on point)
Event: Note (DragNDrop) -> Is dragging
  Action: Note (DragNDrop) -> Set drag point to (Mouse.X, Mouse.Y)

Event: On Left mouse button Released
  Action: Note (DragNDrop) -> Drop (Release)
Event: Note (DragNDrop) -> On drop
  Action: System -> Set NoteStep to round((Note.X - SeqLeft) / 48)
  Action: System -> Set NotePitch to round((Note.Y - SeqTop) / 24)
  // the snapped position maps straight to a step and a pitch lane
```

Note: Grid snapping does not have to mean spatial tiles. Here the two axes encode time and pitch, so a note always lands on a valid step and lane, and aligning the grid origin to the sequencer's top-left makes the snapped X/Y convert directly to musical values.

### 36. Grid inventory with items of different sizes

**Scenario:** The player packs a case: items take up several squares, can be turned, and only go where they fit. `examples/Inventory Puzzle Example.c3p` is a finished puzzle built this way, with 15 events.

A Highlight sprite does most of the work. While an item is held, line the highlight up with the squares under it, then check whether another item is in the way. These are sub-events of Is dragging:

```text
Event: Item (DragNDrop) -> Is dragging
  Action: Item (DragNDrop) -> Set drag point to (Touch.X, Touch.Y)
  Action: Highlight -> Move to the squares under the item, inside the grid
  Action: System -> Set Fits to true
  Sub-event: System -> Pick all Item
             Item (DragNDrop) -> Is dragging (inverted)
             Highlight -> Is overlapping Item
    Action: System -> Set Fits to false

Event: Item (DragNDrop) -> On drop
  Sub-event: System -> Is Fits true
    Action: Item -> Set position to Highlight
  Sub-event: System -> Else
    Action: Item -> Set position to where it was picked up
```

To turn the held item, rotate it by 90 degrees, then Drop (Cancel) and Start drag again with Center on point. The item then stays under the pointer.

Note: Make the highlight a few pixels smaller than the item. Construct counts objects that only touch as overlapping, so a full-size highlight would never fit next to another item. If every item takes one slot, use [Drop Slots](#11-drop-slots-and-the-magnet) instead.

### Other game use cases

- **Puzzle games:** Drag pieces into place, lock them to directions, and snap them home on drop.
- **Match-three games:** Drag tiles with 4 Directions and a short break distance Cancel so an over-pull snaps back instead of misfiring a swap.
- **Tower defense games:** Drag a placement preview around the map, snapping to valid build nodes and validating the spot in On drop.
- **Platformers:** Use Up & Down or Left & Right for moving platforms, grappling anchors, and levers that must move on a single rail.
- **Roguelikes:** Drag relic cards and ability tokens with custom grab offsets, routing the measured throw into flick-to-equip gestures.
- **Card games:** Build hand management and table dragging, using throw velocity for flick-to-discard and break distance for snap-back.
- **Point-and-click adventures:** Grab scene objects, carry them to a hotspot, and drop them into slots on valid targets.
- **Physics sandboxes:** Drag, swing, and fling objects into Physics with the auto-measured throw, no accumulator code anywhere.
- **HUD and menu design:** Move panels, windows, and toolbars with the same behaviour that powers gameplay objects, with follow speed for a soft feel.
- **Rhythm games:** Drag tempo sliders and note lanes with a single-axis direction lock so they only move along their intended direction.
- **Crafting games:** Drag ingredients into a recipe grid with drop slots, and confirm combinations in On drop in slot.
- **Management and strategy games:** Move units and build previews, snapping to grid cells and confirming the move in On drop.
- **VR-style and 3D-pointer interfaces:** Drive the drag point from a VR or ray pointer, with hold-to-grab gestures and no mouse coupling.
- **Board games:** Drag pieces with 8 Directions that go to the square under the pointer.
- **Tile and level editors:** Drag tiles that snap to a grid of positions for clean placement.
- **Tutorials and QA tools:** Replay recorded drags through the same actions so automated runs match real input exactly.
- **Accessibility-first games:** Start and stop drags from switch, dwell, or eye-gaze input without changing the object's drag logic.
- **Slingshot and launch games:** Pull back, release, and read ThrowSpeed and the throw components to launch a projectile.
- **Inventory-heavy RPGs:** Dozens of draggable items sharing one configuration, each magnetising to slots and respecting direction locks.
- **Sandbox toys and creativity apps:** Let players grab, arrange, and fling objects freely, with optional snapping to keep layouts tidy.
- **Juice-heavy mobile and casual games:** Use Spring Physics so every drag bounces and settles, the kind of tactile, satisfying feel that makes a casual UI feel premium.
- **Idle and clicker games:** Springy collectibles that overshoot and bounce into the bank, with the spring velocity feeding a little squash-and-stretch on arrival.
- **Sports and aiming games:** Spring-tension shot meters where a golf swing, billiards cue, or basketball flick is pulled against a spring and released, with the measured spring velocity setting the power.
- **Comedy and party games:** Deliberately loose, low-damping springs make objects hard to control for laughs, perfect for wobbly cooking, surgery, or "don't drop it" mini-games.
- **Horror and atmosphere games:** A soft, overshooting spring drag makes a cursed or possessed object feel like it resists the player, dragging back and lurching unsettlingly.
- **Character customisation:** Googly eyes, hats, and accessories that jiggle into place on a spring, reading SpringVelocityX/Y for a lively wobble as they settle.
- **Educational physics:** Demonstrate harmonic motion, damping, and resonance live by dragging a mass on a spring and tuning stiffness and damping in front of students.
- **Fighting and action games:** Spring-loaded charge moves where pulling back further and releasing at the right moment delivers a stronger, momentum-carried launch.
- **City and base builders:** Set the follow mode to Grid so dragged buildings snap to the construction grid, then confirm the cell in On drop. (Orthodox)
- **Music and rhythm creation tools:** Use Grid mode with the axes mapped to time and pitch, turning grid snapping into a step sequencer where notes land on valid beats and lanes. (Unorthodox)
- **Pixel-art and mosaic toys:** A stamp set to a coarse Grid so every dab lands on blocky cell boundaries for a chunky, retro look. (Unorthodox)

## 18. C3 Debugger

Drag N Drop exposes its live state in the Construct 3 debugger under a section named after the behaviour. Open the debugger from the Construct 3 menu (or run the preview with the debugger view) while a layout is active, then select an instance carrying the behaviour and read the values in real time as you drag. All fields are prefixed with `$` per convention. Inspection lives here, there is no debug-overlay property on the placed instance.

| Field | What it means |
| --- | --- |
| `$enabled` | Current enabled state of the behaviour. |
| `$dragWith` | `"events"` or `"pointer"` (Mouse or Touch). |
| `$dragging` | Whether a drag is in progress. |
| `$dragPointX` | Current drag point X. |
| `$dragPointY` | Current drag point Y. |
| `$distanceFromPoint` | Live gap in pixels between the object and the drag point. |
| `$directions` | Current direction lock mode. |
| `$collisions` | Current collision mode: `"none"`, `"slide"`, `"stop"`, or `"push_out"`. |
| `$followSpeed` | Current follow speed cap in pixels per second (used in Constant Speed mode). |
| `$followMode` | Current follow mode: `"instant"`, `"speed"`, `"spring"`, or `"grid"`. |
| `$springStiffness` | Current spring stiffness (used in Spring Physics mode). |
| `$springDamping` | Current spring damping (used in Spring Physics mode). |
| `$springVelX` | Live spring velocity X in pixels per second (Spring Physics mode). |
| `$springVelY` | Live spring velocity Y in pixels per second (Spring Physics mode). |
| `$breakDistance` | Current break distance (0 means disabled). |
| `$slotRange` | Current slot and magnet range. |
| `$snapMode` | Only for the deprecated snapping actions: `"radius"` or `"overlap"`. |
| `$magnetStrength` | Current live homing pull (0 to 1). |
| `$isSnapping` | Only for the deprecated snapping actions: whether a snap target is in range. |
| `$slotUID` | The slot the object is in or would go into, or -1. |
| `$slotTags` | The tags of that slot. |
| `$throwVelocityX` | Measured throw velocity X (meaningful at drop time). |
| `$throwVelocityY` | Measured throw velocity Y (meaningful at drop time). |

The enabled, drag point, follow speed, follow mode, spring stiffness, spring damping, break distance, slot range, and magnet strength fields are editable in the debugger, so you can tune the feel of a drag while it is live without changing your events. The spring velocity fields are read-only live state. Editing `$followMode` away from `spring` clears the spring velocity, the same as switching mode with an action.

## 19. Scripting

Drag N Drop's actions are exposed to the Construct 3 scripting interface, and its triggers can be listened to from JavaScript. This lets you drive a drag entirely from script, which is handy for custom tools, AI agents, or integration code.

### Accessing the behaviour

Reach the behaviour through the object instance. The accessor name comes from the behaviour's name **in your project**, not the addon ID. If you keep the default name "Drag N Drop", use bracket notation because of the spaces, or rename the behaviour in the editor to a single word such as `DragNDrop` to allow dot notation.

```javascript
const inst = runtime.objects.Sprite.getFirstInstance();
const drag = inst.behaviors["Drag N Drop"]; // or inst.behaviors.DragNDrop if renamed
```

### Calling actions from script

Exposed actions are copied directly onto the behaviour instance, so calling one from script produces the same result as the event-sheet action. Method names are **PascalCase**. The older methods, such as `SetFollowMode` and `AddSnapObject`, still work. **Combo parameters arrive as 0-based indices.**

```javascript
// grabMode: 0 = keep_offset, 1 = center_on_point
drag.StartDrag(inst.x, inst.y, 0);

// steer the object each tick
drag.SetDragPoint(pointerX, pointerY);

// options
drag.FollowAtSpeed(600);           // pixels per second, 0 = instant
drag.FollowWithSpring(200, 10);    // stiffness, damping
drag.FollowOnGrid(32, 32, 0, 0);   // cell width, cell height, origin x, origin y
drag.SetDirections(2);        // 0 = free, 1 = up_down, 2 = left_right, 3 = four_dir, 4 = eight_dir
drag.SetCollisions(1);        // 0 = none, 1 = slide, 2 = stop, 3 = push_out
drag.SetBreakDistance(80, 0); // action: 0 = drop, 1 = cancel

// drop slots
drag.AddDropSlot(slotInst);                       // the middle of an object instance, for one object
drag.AddDropSlot(shipInst, "LeftGun", 1, "gun");  // image point name or number, max objects, tags
drag.AddDropSlotAtPosition(320, 240, 0, "table"); // x, y, max objects (0 = no limit), tags
drag.SetSlotRange(48, 0.5);                       // range, magnet strength (0..1)
drag.SetDropSlotsEnabled("gun", false);           // every slot with the tag, "" for all
drag.RemoveDropSlots("");

// throw and state
drag.SetThrowVelocity(0, 0);  // suppress the next throw
drag.SetEnabled(true);

// how: 0 = release, 1 = cancel
drag.Drop(0);
```

Combo index maps for reference:

- StartDrag grab mode: `["keep_offset", "center_on_point"]`
- Drop how: `["release", "cancel"]`
- SetDirections directions: `["free", "up_down", "left_right", "four_dir", "eight_dir"]`
- SetCollisions mode: `["none", "slide", "stop", "push_out"]`
- SetBreakDistance action: `["drop", "cancel"]`

### Listening to events from script

Each trigger is dispatched by its condition name, so add a listener with that name.

```javascript
drag.on("OnDragStarted", () => console.log("drag started"));
drag.on("OnDropped", () => console.log("dropped"));
drag.on("OnDragCancelled", () => console.log("cancelled"));
drag.on("OnHitSolid", () => console.log("dragged into a solid"));
drag.on("OnDroppedInSlot", () => console.log("went into a drop slot"));
drag.on("OnDroppedInSlot", () => console.log("mounted a gun"), { params: ["gun"] }); // only with this tag
```

### A complete example

```javascript
function driveDrag(runtime) {
  const inst = runtime.objects.Sprite.getFirstInstance();
  const drag = inst.behaviors["Drag N Drop"];

  drag.FollowAtSpeed(800);
  drag.SetBreakDistance(120, 0); // auto-drop past 120px

  // add every Slot instance as a drop slot
  for (const slot of runtime.objects.Slot.instances()) {
    drag.AddDropSlot(slot);
  }
  drag.SetSlotRange(40, 0.5);

  drag.on("OnDroppedInSlot", () => console.log("placed in a slot"));

  // begin a drag centred on the object
  drag.StartDrag(inst.x, inst.y, 1);

  // in your own tick loop, steer it
  runtime.addEventListener("tick", () => {
    if (drag) drag.SetDragPoint(runtime.mouse.getMouseX(), runtime.mouse.getMouseY());
  });
}
```

Notes:

- Expressions (DragPointX, ThrowSpeed, SlotX, and so on) are **not** callable from script. They are event-sheet expressions only. Read live state from the debugger or maintain your own values in script.
- The behaviour reads the drag point from whatever you pass to SetDragPoint, so any input source works the same from script as it does from events.

## 20. Collisions with Solids

Dragged objects can respect walls with no other behaviour and no collision events.

1. Add Construct's **Solid** behaviour to the walls.
2. On the dragged object, set **Collisions** to anything except None.

| Collisions | What happens at a wall | Good for |
| --- | --- | --- |
| **None** | The object passes through. This is the default. | Cards, inventory items, UI |
| **Slide along solids** | The object stops at the wall and glides along it toward the drag point, around the end if it can. | Most games: mazes, moving furniture, physics-style props |
| **Stop at solids** | The object stops dead at the wall and stays until it is dragged away. | Precise placement, "don't touch the sides" games |
| **Push out of solids** | The object can be dragged across a wall, and is always moved to the nearest clear spot. | Build placement, level editors, tidying objects |

Slide and Stop check the whole path each tick, so a fast flick cannot carry the object through a thin wall.

```text
Event: Crate (DragNDrop) -> On hit solid
  Action: Audio -> Play "Thud"
  // once per hit, not every tick while the crate is held against the wall

Event: On ghost potion collected
  Action: Crate (DragNDrop) -> Set collisions to None
  // the crate can now be dragged through walls
```

### Choosing what counts as a wall

Anything with an enabled **Solid** behaviour does. Collision polygons and rotated walls work.

- To open a door, disable its Solid behaviour.
- To let one object through certain walls, use Construct's own **Set solid collision filter** action with tags.
- Draggable objects can be Solid too, so that they block each other.

### With the other features

- **Follow modes.** Every mode works. Constant Speed keeps its speed while sliding, and a spring settles against the wall.
- **Grid.** The object rests on the last cell it could reach, never between cells.
- **Directions.** Sliding never leaves the allowed directions. With Up & Down or Left & Right the object simply stops at the wall.
- **Drop slots.** With Slide and Stop, the object only goes into slots it can reach in a straight line. With Push out, the slot only has to be clear.
- **Throwing.** An object held against a wall is not thrown into it. The behaviour measures the throw but does not move the object after the drop, so the behaviour you pass the throw to handles walls from there.
- **Break distance.** An object held at a wall falls behind the drag point, so it can reach the break distance and drop. Use that on purpose, or leave Break Distance at 0.

### Gotchas

- **Collisions only apply while dragging.** Nothing is corrected before the drag starts or after the drop.
- **Starting inside a wall.** The object is moved to the nearest clear spot, up to its own size away. If it is buried deeper than that, Slide and Stop let you drag it out freely.
- **It sees solids only.** For jump-thru platforms or floor and wall checks, use a platform behaviour.

### If you already use Push-Out and Slide

Projects that pair Drag N Drop with the Push-Out and Slide behaviour keep working, because Collisions is None until you change it. To switch over, set **Collisions** and remove Push-Out and Slide from the object. Do not run both on one object.

| Push-Out and Slide setting | Collisions |
| --- | --- |
| Swept (continuous), sliding on | Slide along solids |
| Swept (continuous), sliding off | Stop at solids |
| Minimum push, or Nearest open space | Push out of solids |
| Axis X only, or Axis Y only | Push out of solids, with Directions set to Left & Right or Up & Down |

Keep Push-Out and Slide if you need its extras: a custom list of obstacles, slide friction, jump-thrus, floor and wall checks, or collisions when the object is not being dragged.

## 21. Tips and Common Mistakes

- **Only use one method.** If Drag With is Mouse or Touch, remove your own Start drag and Drop events for the mouse or touch.
- **With Drag With set to Events, call Set drag point every tick while dragging.** If you only call Start Drag, the object grabs but never moves, because nothing updates the point it follows.
- **Start Drag is ignored while already dragging.** To switch objects, call Drop on the current one first. There is no force-grab action by design.
- **Drop is ignored when not dragging.** Guard your drop logic with Is dragging if you fire Drop from a broad event such as a global mouse-up.
- **Follow speed is a pixels-per-second cap, not a percentage.** A value like 0.2 makes the object crawl. Use 0 for instant, or a value in the hundreds-to-thousands range for a responsive feel.
- **Set the follow mode before relying on Follow Speed or Spring.** Follow Speed only acts in Constant Speed mode, and stiffness and damping only act in Spring Physics mode. The Set follow mode to... actions switch the mode and set its values together, so this only matters for the panel properties.
- **Spring damping controls the bounce, not the speed.** For a lively bounce keep damping low; to remove overshoot raise it toward about 2 × √stiffness. If a spring oscillates forever it almost always means damping is far too low for the stiffness.
- **Give break distance headroom in spring mode.** A bouncy spring overshoots, which momentarily spikes the gap to the drag point. A tight break distance can trip an auto-drop on the overshoot, so loosen it or raise damping when combining the two.
- **Spring mode throws the object's velocity, not your hand speed.** On release the throw is the spring's own velocity, so a lagging springy object leaves slower than the cursor was moving. Read ThrowVelocityX/Y in On drop as usual; they already reflect this.
- **Switching out of spring mode stops the coast.** Set follow mode to speed or grid clears the stored spring velocity, so the object will not keep drifting from a previous bounce.
- **Directions round the movement, not the grab offset.** 4 Directions and 8 Directions snap each tick's movement toward the cursor, so the object steps toward the pointer along clean axis or diagonal lines and still reaches it, rather than locking to a single ray.
- **Dragging through walls? Set Collisions.** It is None by default. The walls also need Construct's Solid behaviour, not just a wall-like name.
- **The magnet needs a range.** Set Slot Range above 0 and add at least one drop slot, or Magnet Strength does nothing.
- **Magnet strength is 0 to 1.** 0 gives no pull, 1 is a strong pull. Values outside that range are clamped.
- **An object that goes into a slot is not thrown.** The throw velocity is 0, so do not expect it to keep moving.
- **Break distance needs something to hold the object back.** It only fires once the object lags behind the drag point, because of a follow speed, a spring, or a wall when Collisions is on. Otherwise, with follow speed 0 the object snaps onto the cursor every tick, so the gap never grows.
- **Read throw values inside On drop.** ThrowVelocityX, ThrowVelocityY, and ThrowSpeed are meaningful at release time. A Cancel produces no throw.
- **Disabling the behaviour cancels the current drag.** Set enabled No ends an in-progress drag immediately, so re-enable and re-grab if you need to continue.
- **The dragging state is not saved.** If a save happens mid-drag, the object loads as not dragging, though your panel options and drop slots persist.
