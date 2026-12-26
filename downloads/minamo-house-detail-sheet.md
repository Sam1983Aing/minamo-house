# Minamo House: the detail sheet

How a flat floor plan became a house you can walk through, all in code. Six steps in the same order as the video. For each technique: what it is, what to type to get it and where it sits in the code.

The lines under "Type this" are cleaned-up examples you can paste. They are not word for word what I typed that day. File names are the same in both copies unless it says Opus copy.

Astra 6.3 built this house in Codex and polished it first. Opus 5.6 started from that polished copy and worked on the details for about fourteen hours. Later eight newer Astra changes were moved over. It is not a race from zero and there is no winner.

## Step 1. Start with the floor plan

The plan decides everything after it. A weak plan gives you a weak house, and moving a wall later means redoing the rooms around it. I redrew mine a few times while it was still only lines.

### The plan is the model

The drawing you see first is not a picture. It is the real 3D house seen from straight above through a very long lens, so it looks flat. One piece of code draws the line on the sheet and builds the wall under it, so the two can never disagree.

**Type this**

> Do not draw the floor plan as a picture. Build the real 3D model, cut it near the floor and look at it from straight above through a very long lens, so it reads as a flat drawing.

**In the code:** `opening/draft.js`, `opening/lens.js`

### Raise the cut

The house starts sliced off about two centimetres above the floor. As you scroll the slice climbs, so the walls look like they grow out of the paper. Nothing gets stretched.

**Type this**

> Cut the whole house with a flat section plane just above the floor. As I scroll, raise the cut so the walls rise out of the drawing. Do not scale the walls.

**In the code:** `opening/lens.js`, `opening/architecture.js`

### One set of measurements

Most rooms keep their sizes in one small file, in metres. The drawing and the finished room both read from it. Move a kitchen stool there and it moves on the plan and in the room.

`shared/kitchen-plan.js`

```js
island:[14,4.15,5.04,1.54],
sink:[12.805,3.972,.882,.51],
stools:[[12.609,5.361,.056],[14.076,5.341,.091],[15.551,5.35,.139]]
```

**Type this**

> Keep the measurements of each room in one file, in metres. The floor plan and the 3D room must both read from that file.

**In the code:** `shared/kitchen-plan.js`, `shared/guest-plan.js`

## Step 2. Set the camera before the furniture

For every room, decide where you stand, how high your eyes are and what you look at. You design the room from that exact view and you check your progress from it later.

### One route with stops

The whole walk is a list of stops. Each one says where the camera looks, from how far and for how long it rests. The scroll moves you along the list at eye height.

`shared/route.js`

```js
{ id: 'living', t: [-17.5, 1.25, -13], yaw: 414.3, pitch: 2.3,
  fov: 58, dist: 8.75, hold: 48, go: 78 }
```

**Type this**

> Before any furniture, propose the camera route stop by stop. For each room tell me where I stand, how high my eyes are and what I look at. One route, at eye height, through the doors and never through a wall. Wait for my OK.

**In the code:** `shared/route.js`

### The survey wave

Every room stays an ink drawing until you get there. Then a scanning wave leaves the doorway, lays a fine grid over the walls and furniture and leaves the real materials behind it. It is measured in metres, so it wraps around things and does not slide over the screen like a wipe.

**Type this**

> Keep each room as a line drawing until the camera reaches it. Then send a scanning wave from the doorway through the room that turns the ink into the real materials. Measure it in metres in the 3D space, so it wraps around the walls and the furniture.

**In the code:** `shared/survey.js`, `shared/fx-ink.js`

### Three versions before you choose

I was not sure what that wave should look like, so I asked for three: a seam of gold, a brush of black ink and a scanning wave. I took the wave and swapped its blue for champagne and charcoal. You judge much better when it moves in front of you.

**Type this**

> Make three different versions of this transition in the real room. Record each one so I can watch them side by side, then wait for my pick.

**In the code:** `shared/survey.js` (the one I kept)

## Step 3. Furnish one room at a time, from a picture

The AI does much better with one focused job than with a whole house in one go. If you give it no direction you get the most generic room it knows. So I pick a picture first and then ask for that room.

### A concept picture from the exact room camera

Take a screenshot of the empty room from its own camera stop and ask an image model for five furnished versions of it. The line that matters is the one that keeps the camera, the walls and the doors. That way every idea is your actual room.

**Type this**

> Here is my empty room. Give me five fully furnished Japanese versions of it, each with a different layout. Keep the exact same camera, walls, windows and doors. No new doors or windows. Leave a clear path to the door.

**In the code:** Nowhere, on purpose. The pictures are only something to aim at and they never go into the house.

### A finished room as the second picture

I sent the approved living room along with the empty one. The first picture is the room to furnish, the second is only there for the materials. That is why the bedrooms look like they belong to the same house.

**Type this**

> Image 1 is the room to furnish. Image 2 is a finished room from the same house. Use it only for the materials, the colours and the light. Do not copy its furniture.

**In the code:** Nowhere. It lives in your image prompt.

### Rebuild it in code to match

Pick one picture, say what you would change, then ask for the room. In guest room 1 I took a tree out, moved the dresser and asked for twelve drawers. Then the picture gets rebuilt as real 3D shapes the camera can move past.

**Type this**

> Rebuild this room to match the picture, with everything in code. Changes: no tree beside the seats, move the dresser to the side wall and give it twelve drawers. Show me the picture and the render from the same camera.

**In the code:** `guest-wing.js`, `guest-dresser.js`, `guest-finish.js`, `guest-reeds.js`

### Frozen copies

Before each change the whole project gets copied into a folder with a clear name. You can always compare with yesterday, and you can always go back.

**Type this**

> Before you touch anything, copy the whole project folder and name the copy after what we are about to change. Never edit that copy.

**In the code:** Not in the code. It is a habit you keep next to it.

## Step 4. Polish with skills and give it time

Furnished is not finished. This is where wood starts to look like wood. I let each furnished room polish for about ninety minutes, and the patio with the koi pond had four hours in one go.

### Let the AI pick the skills

A skill is a set of instructions for one technique, like wood, cloth or paper. You do not have to read three hundred of them. Ask the AI to look and to choose the ones this room needs.

**Type this**

> Look through the skills in https://github.com/MengTo/Skills and pick the ones that fit this room. Tell me which ones and why, then use them.

**In the code:** In your prompt. The skills I used are listed further down.

### Wood, cloth, stone and paper from maths

There is no photo of wood in this house. A bit of code works out the grain, the pores and the shade of each board from its position in metres. You can walk right up to it and it stays sharp, and it weighs almost nothing. The usual name for this is a procedural material.

**Type this**

> Write the wood as a procedural material in real metres: board width, grain, pores and a slightly different shade for each board. Do the same for the cloth, the stone and the paper. No image textures.

**In the code:** `living-finish.js`, `kitchen-finish.js`, `tailoring.js`, `office.js`, `shared/room-craft.js` (Opus copy), `shared/rock.js` (Opus copy), `shared/drape.js` (Opus copy)

### Water that mirrors the garden

A second camera under the surface looks back up at the garden. That picture goes on the water and small waves push it around. Look straight down and you see into the pond. Look across it and you see the trees. The seven koi are one fish drawn seven times on two paths.

**Type this**

> Make the pond a real mirror. Draw the garden from under the water, put that picture on the surface and move it with small waves. Show the bottom when I look down and the reflection when I look across. Add seven koi that swim on slow loops.

**In the code:** `court-water.js`, `court-koi.js`

### Plants and stone with real shapes

I asked for sharper plants and grass, and for rocks that do not look like polygons. So the leaves have a fold and a point, the pine has its needles and the boulders get their roughness from the same kind of maths as the wood.

**Type this**

> Make the plants and the grass sharper, with real leaf shapes up close. Make the rocks feel like weathered stone. I should not see polygons on any edge.

**In the code:** `arrival-garden.js`, `garden-stock.js`, `shared/rock.js` (Opus copy), `shared/moss-pile.js` (Opus copy), `shared/sway.js` (Opus copy)

### A “done when” list

Say how long the room gets and how you will both know it is finished. Without that the AI stops as soon as it looks okay.

**Type this**

> Work only on the living room for ninety minutes. You are done when the render and the picture match side by side from the same camera, the walk through the room plays without a glitch, no two objects cut into each other and the frame rate is the same as before.

**In the code:** In your prompt, at the end.

## Step 5. Walk it like a client and fix what looks off

Once every room is done, walk the whole house and write down what bothers you. My second pass on a room was usually another ninety minutes. That is when the small things stop catching your eye.

### One plain sentence per problem

Room, spot and what is wrong. You do not need the technical word for it. These were real ones: a fern growing through a tree trunk, cushions sinking into each other, a white strip beside a door.

**Type this**

> Guest room 1, as I turn in from the door: a fern grows through the tree trunk. Fix that one thing, change nothing else and show me the same view before and after.

**In the code:** All over the house. Each fix lands in the file of its room.

### Look between the stops

The stops always look good because that is where everybody checks. The strange things show up while the camera is moving.

**Type this**

> Play the walk from the foyer to the living room and save a frame every few steps, not only at the stops. Look at each frame and list what looks off, with the room and the spot.

**In the code:** `shared/route.js` (the stops and the way between them)

### Switch things off one by one

Some problems have no obvious cause, like a strip of light where there should be none. Do not let the AI guess. Have it turn parts off until the problem goes away.

**Type this**

> Do not guess. From the same camera, turn the parts of this room off one at a time until the white strip disappears. Tell me which part caused it, then fix only that.

**In the code:** It is a way of working, there is no file for it.

### The time log

I asked for a log and I am glad I did, because I would have guessed about thirty hours. The log added up to more than eighty. The table below comes from it.

**Type this**

> Keep a time log while you work. One line per pass with the room, the start, the end and what changed.

**In the code:** In a plain text file next to the project.

## Step 6. Make it light without losing the look

The files are tiny, but your computer still has to build the whole house from them. So the last pass is always about speed. Test it on a slower laptop and a phone before you send it to anyone.

### Only draw what this spot can see

The camera follows a fixed route, so you can know in advance what is visible from each step. In the Astra copy, whole rooms switch off when you are far from them. The Opus copy keeps a list of which big pieces show at each stretch of the walk. Developers call this culling.

**Type this**

> The camera path is fixed. Work out which objects can be seen from each part of the walk and do not draw the rest. The picture must stay exactly the same.

**In the code:** `scene.js`, `arrival.js`, `shared/sight.js` (Opus copy), `shared/in-frame.js` (Opus copy)

### Build the walk while the opening plays

The floor plan shows up first because it is small. While you look at it, a second thread builds the rest of the house in the background, so the page does not freeze. That second thread is a web worker.

**Type this**

> Show the floor plan first. Build the heavy part of the house in a web worker on its own canvas while the opening plays, and give way when I scroll. Add a fallback for browsers that cannot do it.

**In the code:** `walk-worker.js`, `opening/main.js`

### A pixel budget

A big sharp screen has a lot of pixels and each one costs time. The walk draws about 3.4 million of them at most. If the machine is still slow, it lowers that once.

**Type this**

> Set a limit on how many pixels the walk draws, whatever the screen size. If it stays slow for two seconds, lower the limit once. Do not keep switching.

**In the code:** `scene.js`

### Measure before and after

Ask for numbers and pictures together. Faster is no use if the kitchen looks worse.

**Type this**

> Optimize without changing the look. Measure the load time and the frame rate before and after, and show me the same five views next to each other.

**In the code:** In your prompt.

## The starter prompt

Adapted for this video. The line about making everything in code is new, the rest is the prompt I shared in October. Swap the parts in brackets.

```text
I want to build a scroll-driven landing page for [an architecture studio, a house, a hotel, your subject].

The idea: the page opens on a flat floor plan, like a sheet an architect prints. Black ink on paper, room names, dimensions. Nothing looks 3D. When the visitor scrolls, the walls rise out of the drawing, the camera comes down to the front door and walks through [the rooms you want, in order] at eye height. Each room stays a line drawing until the camera gets there, then the real materials sweep across it.

What I care about:
- The floor plan is not a picture. It is the real 3D model, cut at about 1.2 m and seen from straight above through a very long lens. The drawing and the building are the same thing.
- The camera travels deep into the space, room after room. It does not orbit the building from outside.
- It should feel like [a house that costs millions, your level of ambition]: big rooms, real furniture, late afternoon light.
- three.js, GSAP ScrollTrigger and Lenis, plain files, no build step. Make everything in code: walls, furniture, plants, wood, stone, cloth and water. No image textures and no downloaded 3D models.

Before you write any code, propose the layout of the building with sizes I can picture, and the camera path stop by stop. Give me two or three directions to choose from and wait for my answer. Then build in checkpoints. First checkpoint only: the plan sheet, the walls rising, and the walk to the first room. Record it and show me before you go further.
```

The October version ended that line with "Free CC0 materials for the textures." Minamo House does its own scrolling, so GSAP and Lenis are not in its code. They are still a good start for a new page.

## The hours, room by room

Time asked for in each pass, Astra 6.3 in Codex, 17 to 23 December 2026. It is the AI's time and a lot of it ran overnight.

| Area | Furnish | Polish | Review | Total |
| --- | --- | --- | --- | --- |
| Floor plan and opening | 1 h 30 |  |  | 1 h 30 |
| Driveway, garage and front door | 1 h 30 | 3 h | 3 h | 7 h 30 |
| Foyer | 1 h 30 | 1 h 30 |  | 3 h |
| Guest room 1 | 1 h 30 | 1 h 30 |  | 3 h |
| Shared bathroom | 1 h 30 | 1 h 30 | 10 min | 3 h 10 |
| Living room | 1 h 30 | 2 h | 1 h 30 | 5 h |
| Kitchen | 1 h 30 | 2 h |  | 3 h 30 |
| Dining room | 1 h 30 |  | 1 h 30 | 3 h |
| Wine cellar | 1 h 30 |  | 1 h 30 | 3 h |
| Art landing |  | 1 h |  | 1 h |
| Guest room 2 | 1 h 30 | 1 h 30 | 45 min | 3 h 45 |
| Media room | 1 h 30 |  | 1 h | 2 h 30 |
| Patio, koi pond and pool | 4 h |  | 5 h 15 | 9 h 15 |
| Office and its corridor | 1 h 30 |  | 2 h | 3 h 30 |
| Bedroom 3 | 2 h |  | 1 h 30 | 3 h 30 |
| Gallery | 1 h 30 |  | 1 h 40 | 3 h 10 |
| Master bedroom | 2 h |  | 2 h | 4 h |
| Walk-in wardrobe | 1 h 30 |  | 1 h 30 | 3 h |
| Master bathroom | 1 h 30 |  | 1 h 30 | 3 h |
| Private garden | 3 h |  | 4 h | 7 h |
| Dry garden | 3 h |  | 2 h | 5 h |
| Last fixes |  |  | 1 h 30 | 1 h 30 |
| **Whole house** | 36 h 30 | 14 h | 32 h 20 | **82 h 50** |

Not in the table: the rounds of concept pictures, small fixes without a timer, the walk that already existed before 17 December and the roughly fourteen hours Opus 5.6 spent on its copy.

## Words that help

### For the drawing and the camera

- **Section cut**: Slicing the building flat, like taking the lid off, to look inside.
- **Long lens**: A camera very far away with a very narrow view. It makes 3D look flat.
- **Field of view**: How wide the camera sees. Wide feels roomy, narrow feels calm.
- **Eye height**: The camera at the height of a person, so rooms feel their real size.
- **Keyframe**: One saved camera position. The walk moves from one to the next.
- **Easing**: How a movement starts and stops. It is what makes the scroll feel soft.

### For the materials and the light

- **Procedural**: Made by a rule in code, with no photo behind it.
- **Shader**: The small program that decides the colour of each pixel.
- **Roughness**: Low is glossy like polished stone, high is matte like plaster.
- **Normal**: Which way a surface faces. Change it a little and flat wood gets relief.
- **Bevel**: A tiny rounded edge. Without it furniture looks like cardboard.
- **Contact shadow**: The dark line where an object touches the floor. It stops things from floating.
- **Baked light**: Light worked out once at the start, then reused.
- **Clipping**: Two objects cutting into each other, like a cushion inside a sofa.

### For the speed

- **Culling**: Not drawing what the camera cannot see.
- **Instancing**: One leaf or one fish drawn many times in different places.
- **Frame rate**: How many pictures per second. Around 60 feels smooth.
- **Web worker**: A second thread that builds things while the page stays free.
- **Draw call**: One order to the graphics card. Fewer is faster.
- **Pixel budget**: A limit on how many pixels get drawn at once.

## The skills I used

All from [Meng To's free skills repo](https://github.com/MengTo/Skills). These are the main ones named in my build notes, with what they were for on this house.

- [3d-floorplan-intro](https://github.com/MengTo/Skills/tree/main/agent-skills/3d/3d-floorplan-intro): the plan sheet and the walls coming up
- [3d-virtual-tour](https://github.com/MengTo/Skills/tree/main/agent-skills/3d/3d-virtual-tour): the guided walk and the way through the doors
- [3d-survey-scan](https://github.com/MengTo/Skills/tree/main/agent-skills/3d/3d-survey-scan): the scanning wave
- [build-wireframe-scan-reveal](https://github.com/MengTo/Skills/tree/main/agent-skills/web-design/build-wireframe-scan-reveal): the grid that leads the wave
- [3d-wood-material](https://github.com/MengTo/Skills/tree/main/agent-skills/3d/3d-wood-material): ceilings, floors and joinery
- [3d-cloth-material](https://github.com/MengTo/Skills/tree/main/agent-skills/3d/3d-cloth-material): bedding, curtains and sofas
- [3d-paper-material](https://github.com/MengTo/Skills/tree/main/agent-skills/3d/3d-paper-material): the drawing sheet and the paper screens
- [3d-metal-material](https://github.com/MengTo/Skills/tree/main/agent-skills/3d/3d-metal-material): taps, handles and lamps
- [3d-ultra-realistic-water](https://github.com/MengTo/Skills/tree/main/agent-skills/3d/3d-ultra-realistic-water): ripples in the baths, the pond and the pool
- [forest-floor-specimen](https://github.com/MengTo/Skills/tree/main/agent-skills/3d/forest-floor-specimen): moss, ferns and stones
- [3d-falling-leaves](https://github.com/MengTo/Skills/tree/main/agent-skills/3d/3d-falling-leaves): loose leaves around the pond
- [texture-3d-game-landscapes](https://github.com/MengTo/Skills/tree/main/agent-skills/game-development/texture-3d-game-landscapes): where gravel, moss and rock meet
- [3d-high-poly-models](https://github.com/MengTo/Skills/tree/main/agent-skills/3d/3d-high-poly-models): rounder shapes up close
- [3d-high-resolution-textures](https://github.com/MengTo/Skills/tree/main/agent-skills/3d/3d-high-resolution-textures): keeping surfaces sharp up close
- [light-photorealistic-threejs-sets](https://github.com/MengTo/Skills/tree/main/agent-skills/procedural-film/light-photorealistic-threejs-sets): shadows and bounced light in the rooms
- [iterate-until-verified](https://github.com/MengTo/Skills/tree/main/agent-skills/codex/iterate-until-verified): checking the work before calling it done
- [optimize-web-animations](https://github.com/MengTo/Skills/tree/main/agent-skills/codex/optimize-web-animations): measuring the scroll and the frame rate
