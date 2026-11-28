const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtemp, writeFile, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { solveBoard } = require('../electron/solver.cjs');
const exec = promisify(execFile);
const goal = [1, 2, 3, 4, 5, 6, 7, 8, 0];
const initial = [1, 3, 6, 5, 0, 2, 4, 7, 8];

// A breadth-first oracle independent of the Python search implementation.
function distances(maxDepth) {
  const adjacency = [[1,3],[0,2,4],[1,5],[0,4,6],[1,3,5,7],[2,4,8],[3,7],[4,6,8],[5,7]];
  const queue = [[goal, 0]];
  const seen = new Set([goal.join(',')]);
  for (let i = 0; i < queue.length; i++) {
    const [board, depth] = queue[i];
    if (depth === maxDepth) continue;
    const blank = board.indexOf(0);
    for (const target of adjacency[blank]) {
      const next = [...board];
      [next[blank], next[target]] = [next[target], next[blank]];
      if (!seen.has(next.join(','))) {
        seen.add(next.join(','));
        queue.push([next, depth + 1]);
      }
    }
  }
  return queue;
}

test('real Python adapter returns optimal paths for all boards within six moves', async () => {
  for (const [board, depth] of distances(6)) {
    const result = await solveBoard(board);
    assert.equal(result.ok, true, result.error);
    assert.equal(result.path.length - 1, depth);
    assert.deepEqual(result.path[0], board);
    assert.deepEqual(result.path.at(-1), goal);
  }
});

test('initial board, hardest case, and unsolvable board', async () => {
  assert.equal((await solveBoard(initial)).path.length - 1, 8);
  assert.equal((await solveBoard([8,6,7,2,5,4,3,0,1])).path.length - 1, 31);
  assert.deepEqual(await solveBoard([2,1,3,4,5,6,7,8,0]), { ok: true, path: null });
});

test('invalid input is rejected before spawning Python', async () => {
  const sparse = [...goal];
  delete sparse[0];
  for (const board of [sparse, null, [], [0,0,0,0,0,0,0,0,0], [true,2,3,4,5,6,7,8,0], [1,2,3,4,5,6,7,8,0.5]]) {
    const result = await solveBoard(board, { python: '/missing/python' });
    assert.equal(result.ok, false);
    assert.match(result.error, /board/);
  }
});

test('adapter validates direct calls as well as Electron input', async () => {
  const adapter = path.resolve(__dirname, '../solver_adapter.py');
  for (const data of ['null', '[]', '[true,2,3,4,5,6,7,8,0]', 'not json']) {
    const { stdout } = await exec(process.env.PYTHON_PATH || 'python3', [adapter, data], { env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } });
    assert.equal(JSON.parse(stdout).ok, false);
  }
});

test('missing Python gives an actionable message', async () => {
  const result = await solveBoard(goal, { python: '/missing/python' });
  assert.equal(result.ok, false);
  assert.match(result.error, /Python 3 was not found/);
});

test('process failures, bad responses, timeout, cancellation, and subsequent recovery', async t => {
  const directory = await mkdtemp(path.join(tmpdir(), 'puzzle-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const scriptPath = path.join(directory, 'response.cjs');
  const options = { python: process.execPath, scriptPath };
  for (const [body, expected] of [
    ['process.exit(1)', /could not finish/],
    ["console.log('not JSON')", /unreadable/],
    ['console.log(JSON.stringify({ok:true,path:[]}))', /invalid solution/],
    [`console.log(JSON.stringify({ok:true,path:[${JSON.stringify(initial)},${JSON.stringify(goal)}]}))`, /invalid solution/],
    ['console.log(JSON.stringify({ok:false,error:"failed"}))', /could not finish/],
    ['console.log("x".repeat(2 * 1024 * 1024))', /too much data/],
    ['console.log(JSON.stringify({ok:true,path:[[1,2,3,4,5,6,7,8,0]]}))', /invalid solution/],
    ['console.log(JSON.stringify({ok:true,path:null}))', null],
  ]) {
    await writeFile(scriptPath, body);
    const result = await solveBoard(initial, options);
    if (expected === null) {
      assert.deepEqual(result, { ok: true, path: null });
    } else {
      assert.equal(result.ok, false);
      assert.match(result.error, expected);
    }
  }
  await writeFile(scriptPath, 'setInterval(() => {}, 1000)');
  assert.match((await solveBoard(goal, { ...options, timeout: 100 })).error, /too long/);
  const controller = new AbortController();
  const pending = solveBoard(goal, { ...options, signal: controller.signal });
  controller.abort();
  assert.match((await pending).error, /cancelled/);
  assert.equal((await solveBoard(goal)).ok, true);
});
