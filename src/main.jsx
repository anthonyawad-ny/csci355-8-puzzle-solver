import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const GOAL = [1, 2, 3, 4, 5, 6, 7, 8, 0];
const INITIAL = [1, 3, 6, 5, 0, 2, 4, 7, 8];

function randomBoard() {
  const board = [...GOAL];
  let previous = -1;
  // Legal moves from the goal keep every randomized puzzle solvable.
  for (let move = 0; move < 60; move++) {
    const blank = board.indexOf(0);
    const row = Math.floor(blank / 3);
    const col = blank % 3;
    const choices = [blank - 3, blank + 3, blank - 1, blank + 1].filter(index =>
      index >= 0 && index < 9 && index !== previous &&
      Math.abs(Math.floor(index / 3) - row) + Math.abs(index % 3 - col) === 1
    );
    const next = choices[Math.floor(Math.random() * choices.length)];
    [board[blank], board[next]] = [board[next], board[blank]];
    previous = blank;
  }
  return board;
}

function App() {
  const [initial, setInitial] = useState(INITIAL);
  const [path, setPath] = useState(null);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [solving, setSolving] = useState(false);
  const [unsolvable, setUnsolvable] = useState(false);
  const [error, setError] = useState('');
  const requestPending = useRef(false);
  const board = path?.[step] ?? initial;
  const total = path ? path.length - 1 : 0;

  useEffect(() => {
    if (!playing) return;
    if (step >= total) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setStep(value => value + 1), 650);
    return () => clearTimeout(timer);
  }, [playing, step, total]);

  async function solvePuzzle() {
    if (requestPending.current) return;
    requestPending.current = true;
    setPlaying(false);
    setSolving(true);
    setUnsolvable(false);
    setError('');
    setPath(null);
    setStep(0);
    try {
      if (!window.puzzle?.solve) throw new Error('Open the desktop app to use the solver.');
      const response = await window.puzzle.solve(initial);
      if (!response?.ok) throw new Error(response?.error || 'The solver could not finish. Please try again.');
      setPath(response.path);
      setUnsolvable(response.path === null);
      setPlaying(response.path !== null && response.path.length > 1);
    } catch (error) {
      setError(error?.message || 'The solver could not finish. Please try again.');
    } finally {
      requestPending.current = false;
      setSolving(false);
    }
  }

  function randomize() {
    setError('');
    setInitial(randomBoard());
    setUnsolvable(false);
    setPath(null);
    setStep(0);
    setPlaying(false);
  }

  function seek(next) {
    setPlaying(false);
    setStep(next);
  }

  function togglePlayback() {
    if (step === total) setStep(0);
    setPlaying(value => !value);
  }

  return (
    <main>
      <header>
        <h1>8 Puzzle</h1>
      </header>
      <div className="board" role="img" aria-label={`Puzzle board: ${board.map(tile => tile || 'blank').join(', ')}`}>
        {[1, 2, 3, 4, 5, 6, 7, 8].map(tile => {
          const index = board.indexOf(tile);
          return <div key={tile} className="tile" style={{ '--x': index % 3, '--y': Math.floor(index / 3) }}>{tile}</div>;
        })}
      </div>
      <div className="actions">
        <button disabled={solving} onClick={randomize}>Randomize</button>
        <button disabled={solving} onClick={solvePuzzle}>{solving ? 'Solving…' : 'Solve'}</button>
      </div>
      <div className="playback">
        <button aria-label="Previous move" disabled={solving || !path || step === 0} onClick={() => seek(step - 1)}>←</button>
        <button className="primary" disabled={solving || !path || total === 0} onClick={togglePlayback}>{playing ? 'Pause' : step === total && path ? 'Replay' : 'Play'}</button>
        <button aria-label="Next move" disabled={solving || !path || step >= total} onClick={() => seek(step + 1)}>→</button>
      </div>
      <p className="counter" aria-live="polite">{solving ? 'Finding a solution…' : unsolvable ? 'This puzzle is unsolvable.' : path ? (total === 0 ? 'Already solved · 0 moves' : `Move ${step} of ${total}`) : error ? '' : 'Press Solve to begin.'}</p>
      {error && <p className="error" role="alert">{error}</p>}
    </main>
  );
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
