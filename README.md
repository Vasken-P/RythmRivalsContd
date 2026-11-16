# Final Project

- [ ] Read the [project requirements](http://game.singh.gg/docs/project/requirements).
- [ ] Replace the sample proposal below with the one for your game idea.
- [ ] Submit your proposal by November 17 @ 23:59 and get it greenlit by Vik.
- [ ] Place any assets in `assets/` and add them to `src/assets.js`.
- [ ] Decide on a width and height inside `src/config.js`. They will most likely be determined by the size of the assets you find. Pixel-art game? Set `PIXEL_ART` to `true`.
- [ ] Build one feature per branch, constantly referring to your contract to keep yourself on track.
- [ ] Keep the **Checks** workflow green: write JSDoc as you go, and put shared typedefs in `src/globals.d.ts`.
- [ ] Push the `slice` tag before class on December 8.
- [ ] Amend your contract and add the Playtest section by December 11.
- [ ] Record your video in Teams and share it with Vik, fill in the Final evidence tab of the Contract Builder, download the itch.io build (see below), and upload to the game jam by December 17.
- [ ] Good luck, you got this!

## 🕹️ itch.io Build

Every push to `main` runs the **Build for itch.io** workflow, which bundles and minifies your game. To get the build:

1. Open the **Actions** tab of your repo on GitHub and click the latest **Build for itch.io** run.
2. Under **Artifacts**, download **itch-build**. It's a zip with `index.html` at its root.
3. On your itch.io game page, set **Kind of project** to **HTML** and upload the zip.

Using Matter.js? Uncomment its `<script>` tag in `index.html` and the build will include it.

---

# Sample Proposal - Breakout

> [!note]
> This is the proposal for the Breakout you built this semester, written as if it didn't exist yet. It's a solo contract. A duo or trio contract looks the same, just with more features and techniques.

## ✒️ Pitch

_Breakout_ is an arcade game. The player moves a paddle along the bottom of the screen with `a` and `d` and bounces a ball into a wall of bricks, pressing `Enter` to serve. Breaking bricks earns points and sometimes drops a power-up to catch. The player wins a level by breaking every brick and loses a heart each time the ball falls past the paddle. The best scores are saved.

## 📜 Contract

> [!note]
> Build your contract with the [Contract Builder](http://game.singh.gg/docs/project/contract) and replace this section with the Markdown it gives you. It includes the link to your contract.

| Type      | Item                 | Pts     | Owner | Where                                | Done when                                                                                                                                                        | Partial                                                                       |
| --------- | -------------------- | ------- | ----- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Core      | Global state machine | 10      |       | `src/states/`                        | Every transition in the game state diagram can be triggered in the game                                                                                          | One transition is missing                                                     |
| Core      | Instructions         | 5       |       | `src/states/InstructionsState.js`    | The title screen opens a page showing the controls, the goal, and what each power-up does                                                                        | Controls only                                                                 |
| Core      | Git usage            | 5       |       |                                      | One branch per feature merged into `main`, with commits on at least 10 different days                                                                            | Branches are used, but most commits are in the last week                      |
| Core      | Inheritance          | 10      |       | `src/objects/PowerUp.js`             | `PowerUp` has 6 subclasses that share falling, the sprite, and collision, and each one overrides `activate()`                                                    | Only 2 subclasses                                                             |
| Core      | Types & JSDoc        | 10      |       |                                      | The Checks workflow passes on the final commit, every function and class has a JSDoc block, and typedefs shared by more than one file live in `src/globals.d.ts` | The Checks workflow passes, but some functions or classes have no JSDoc block |
| Feature   | Power-ups            | 10      | Alex  | `src/objects/powerUps.js`            | Breaking a brick sometimes drops a power-up. Catching it with the paddle triggers multi-ball, shooting, speed up, speed down, or through-ball                    | Power-ups drop and can be caught, but only multi-ball works                   |
| Feature   | Locked brick         | 10      | Alex  | `src/objects/Brick.js`, `KeyPowerUp` | From level 2, a locked brick bounces the ball off. A key power-up drops while it's left, and catching the key lets the next hit break it                         | The locked brick blocks the ball, but no key drops                            |
| Technique | Collision            | 10      |       | `lib/Collision.js`, `PlayState`      | The ball bounces off the paddle, the walls, and the side of each brick it hits                                                                                   | The ball always bounces vertically, even off a brick's side                   |
| Technique | Goal structure       | 5       |       | `PlayState`                          | Breaking every brick wins the level and starts the next. Losing all 3 hearts ends the game                                                                       | Losing works, but there's only one level                                      |
| Technique | Scoring / rewards    | 5       |       | `PlayState`, `src/objects/Brick.js`  | Each brick is worth more the higher its tier, and the score shows in the HUD                                                                                     | Every brick is worth the same                                                 |
| Technique | Persistence, minimal | 5       |       | `src/scores.js`                      | The top 10 scores and names survive a page reload and show on the high score screen                                                                              | Scores are saved but names aren't                                             |
| Technique | Pause                | 5       |       | `PlayState`                          | Pressing `p` freezes the ball, paddle, and power-ups and pauses the music, and pressing it again resumes                                                         | The ball freezes but power-ups keep falling                                   |
| Technique | Juice                | 10      |       | `src/objects/Particle.js`            | Bricks burst into particles in their own colour, and the paddle flashes when it catches a power-up                                                               | Particles only                                                                |
| Technique | Sprites              | 5       |       | `src/sprites.js`                     | The paddle, ball, bricks, hearts, and power-ups all come from the sprite sheet                                                                                   | One placeholder rectangle is left                                             |
|           | **Total**            | **105** |       |                                      |                                                                                                                                                                  |                                                                               |

## 🤖 State Diagram

This contract doesn't include **Entity state machine**, so only the game states need a diagram.

```mermaid
stateDiagram-v2
    [*] --> Title
    Title --> PaddleSelect: Enter on Start
    Title --> HighScores: Enter on High Scores
    Title --> Instructions: Enter on Instructions
    Instructions --> Title: Escape
    HighScores --> Title: Escape
    PaddleSelect --> Title: Escape
    PaddleSelect --> Serve: Enter
    Serve --> Play: Enter
    Play --> Serve: ball falls, hearts left
    Play --> GameOver: ball falls, no hearts left
    Play --> Victory: every brick broken
    Victory --> Serve: Enter for the next level
    GameOver --> EnterHighScore: score is in the top 10
    GameOver --> Title: Enter, score isn't in the top 10
    EnterHighScore --> HighScores: Enter
```

## 🗺️ Types Table

| Thing with types | Base class | Subclasses                                                                                                      | What the base class shares                        |
| ---------------- | ---------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Power-up         | `PowerUp`  | `MultiBallPowerUp`, `KeyPowerUp`, `ShootingPowerUp`, `SpeedUpPowerUp`, `SpeedDownPowerUp`, `ThroughBallPowerUp` | Position, sprite, falling, collision, `collect()` |
| Brick            | —          | — (tier, colour, and being locked are just data)                                                                | —                                                 |

## 🧵 Wireframes

> [!note]
> These are screenshots because Breakout already exists. **Yours won't look like this**: your game doesn't exist yet, so a rough sketch on paper or in [Excalidraw](https://excalidraw.com/) is exactly what I expect. Boxes and labels are fine.

![Title screen](./docs/wireframes/title.png)

The title screen spells the name out in bricks, so the player sees the game's main object before they start. `w` and `s` move between the options, and `Enter` picks one.

![Gameplay](./docs/wireframes/play.png)

The level and score sit in the top corners, with the hearts next to the score, so the middle of the screen stays clear for the ball and the falling power-ups.

## 🎨 Assets

### 🖼️ Images

- The sprite sheet, hearts, and arrows come from [CS50's Breakout](https://github.com/games50/breakout) by Colton Ogden.

### ✏️ Fonts

- [Joystix](https://www.dafont.com/joystix.font) by Typodermic Fonts for all the text.

### 🔊 Sounds

- The sound effects and music come from [CS50's Breakout](https://github.com/games50/breakout) by Colton Ogden.

## 📦 Code Packages

None. Everything outside `lib/` is our own code.

---

## 🎬 Final Submission

> [!note]
> For the final, fill in the **Final evidence** tab of the Contract Builder (video timestamp, code link, and self-assessment for each row), then replace your contract section with the updated Markdown.

Video shared with Vik in Teams on _date_. Our itch.io page is _link_.

## 🧪 Playtest

> [!note]
> Fill this in with your contract amendment by December 11.

What our playtesters told us:

-

What we're changing because of it:

-
