# 8-Puzzle Solver

**The A* solver is in `solver.py`.** React and Electron provide the desktop interface.

## Run

Install Node.js 22.12 or later and Python 3. In a terminal opened in this folder, run:

```sh
npm ci
npm start
```

Use `npm ci` after downloading the project or changing dependencies. Use `npm start` to launch the app afterward.

## Controls

1. **Randomize** creates a solvable starting board.
2. **Solve** finds a solution and starts playback.
3. **Play/Pause**, **Replay**, and the arrows control playback.

The counter shows the current move and total moves. The goal is tiles 1–8 in order, with the blank at the bottom right. Solve always uses the starting board; Randomize begins a new puzzle.

## Checks and packaging

- `npm test` runs integration and error-handling tests.
- `npm run package` creates a macOS app in `release/` for this Mac’s architecture. Python 3 is still required; the app is not notarized for public distribution.

The app looks for `python3` and common macOS Python locations. To select another installation, use `PYTHON_PATH="/absolute/path/to/python3" npm start`. Errors appear below the controls, and searches time out after 30 seconds.
