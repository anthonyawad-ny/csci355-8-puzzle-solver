const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const path = require('node:path');
const runFile = promisify(execFile);
const GOAL = [1, 2, 3, 4, 5, 6, 7, 8, 0];

function validBoard(board) {
  return Array.isArray(board) && board.length === 9 &&
    board.every(tile => Number.isInteger(tile) && tile >= 0 && tile <= 8) &&
    GOAL.every(tile => board.includes(tile));
}

function validPath(solution, start) {
  if (!Array.isArray(solution) || solution.length < 1 || solution.length > 32 ||
      !solution.every(validBoard)) return false;
  const same = (a, b) => a.every((tile, i) => tile === b[i]);
  if (!same(solution[0], start) || !same(solution.at(-1), GOAL)) return false;
  return solution.slice(1).every((board, i) => {
    const previous = solution[i];
    const from = previous.indexOf(0);
    const to = board.indexOf(0);
    if (Math.abs(from % 3 - to % 3) + Math.abs(Math.floor(from / 3) - Math.floor(to / 3)) !== 1) return false;
    const expected = [...previous];
    [expected[from], expected[to]] = [expected[to], expected[from]];
    return same(board, expected);
  });
}

async function solveBoard(board, options = {}) {
  const failure = error => ({ ok: false, error });
  if (!validBoard(board)) return failure('The board must contain each number 0–8 exactly once.');
  const configured = options.python || process.env.PYTHON_PATH;
  // Finder launches may not inherit the PATH used in a terminal.
  const interpreters = configured ? [configured] :
    ['python3', '/opt/homebrew/bin/python3', '/usr/local/bin/python3', '/usr/bin/python3'];
  const appRoot = path.resolve(__dirname, '..');
  const pythonRoot = appRoot.endsWith('.asar') ? `${appRoot}.unpacked` : appRoot;
  const script = options.scriptPath || path.join(pythonRoot, 'solver_adapter.py');
  for (const python of interpreters) {
    let stdout;
    try {
      ({ stdout } = await runFile(python, [script, JSON.stringify(board)], {
        timeout: options.timeout ?? 30000,
        killSignal: 'SIGKILL',
        maxBuffer: 1024 * 1024,
        signal: options.signal,
        env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' },
      }));
    } catch (error) {
      if (error.code === 'ENOENT') continue;
      if (error.name === 'AbortError') return failure('Search cancelled.');
      if (error.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') {
        return failure('The solver returned too much data. Please check the solver files.');
      }
      if (error.killed) return failure('The search took too long. Please try again.');
      return failure('The Python solver could not finish. Check your Python installation and solver files, then try again.');
    }
    let response;
    try {
      response = JSON.parse(stdout);
    } catch {
      return failure('The solver returned an unreadable response. Please try again.');
    }
    if (response?.ok === false) {
      return failure('The Python solver could not finish. Check the solver files, then try again.');
    }
    if (response?.ok !== true || !(response.path === null || validPath(response.path, board))) {
      return failure('The solver returned an invalid solution. Please try again.');
    }
    return { ok: true, path: response.path };
  }
  return failure('Python 3 was not found. Install Python 3 or set PYTHON_PATH to its executable, then restart the app.');
}

module.exports = { solveBoard };
