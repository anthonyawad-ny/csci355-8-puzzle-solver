# 8-Puzzle Solver

**The A* solver is in `solver.py`.** The desktop interface uses React and Electron.

## Run the app

Install Node.js 22.12 or later and Python 3. Python must be available as `python3`.

Open a terminal in the project folder and run:

```sh
npm ci
npm start
```

Run `npm ci` once to install dependencies. Use `npm start` to open the app afterward.

## Use the app

1. Click **Randomize** to create a solvable puzzle.
2. Click **Solve** to find a solution and start playback.
3. Use **Play/Pause**, **Replay**, or the arrow buttons to watch the moves.

The counter shows the current move and total moves. The goal is tiles 1–8 in order, with the blank at the bottom right.

## Current status

Integration testing and exception handling are still pending.
