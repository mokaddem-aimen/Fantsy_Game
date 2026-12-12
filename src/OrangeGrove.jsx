import { useEffect, useState } from 'react';

const START = { x: 5, y: 6 };
const TREES = [[1,1],[2,1],[8,1],[12,2],[2,9],[9,9],[13,8],[6,3],[11,5]];
const FRUIT = [[3,2],[10,2],[11,7],[4,8],[7,5]];
const WIDTH = 15;
const HEIGHT = 11;

export default function OrangeGrove() {
  const [player, setPlayer] = useState(START);
  const [collected, setCollected] = useState([]);

  useEffect(() => {
    function onKeyDown(event) {
      const directions = {
        ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
        ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
        ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
        ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
      };
      const direction = directions[event.key];
      if (!direction) return;
      event.preventDefault();
      setPlayer(current => {
        const next = { x: current.x + direction[0], y: current.y + direction[1] };
        if (next.x < 0 || next.x >= WIDTH || next.y < 0 || next.y >= HEIGHT ||
          TREES.some(([x, y]) => x === next.x && y === next.y)) return current;
        const fruitIndex = FRUIT.findIndex(([x, y]) => x === next.x && y === next.y);
        if (fruitIndex >= 0) setCollected(items => items.includes(fruitIndex) ? items : [...items, fruitIndex]);
        return next;
      });
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const won = collected.length === FRUIT.length;
  const cells = Array.from({ length: WIDTH * HEIGHT }, (_, index) => {
    const x = index % WIDTH;
    const y = Math.floor(index / WIDTH);
    const isTree = TREES.some(([tx, ty]) => tx === x && ty === y);
    const fruitIndex = FRUIT.findIndex(([fx, fy]) => fx === x && fy === y);
    return <div className={`tile ${isTree ? 'tree' : ''}`} key={`${x}-${y}`}>
      {isTree && <span className="tree-sprite" aria-label="tree">🌳</span>}
      {fruitIndex >= 0 && !collected.includes(fruitIndex) && <span className="fruit-sprite" aria-label="fruit">🍊</span>}
      {player.x === x && player.y === y && <span className="player-sprite" aria-label="explorer">🧑🏽‍🌾</span>}
    </div>;
  });

  return <section className="game-card" aria-label="Orange Grove game">
    <div className="game-head"><div><p className="eyebrow">YOUR FIRST LEVEL</p><h2>The orange grove</h2></div><div className="collect-count"><span>ORANGES</span><strong>{collected.length}<small> / {FRUIT.length}</small></strong></div></div>
    <div className="game-frame"><div className="scene-label"><span className="sun">☀</span> GREENWOOD CLEARING <span>DAY 01</span></div><div className="world" role="grid" aria-label="Game world, use arrow keys or WASD to move">{cells}</div>{won && <div className="win-note">GROVE CLEARED! NICE WORK.</div>}</div>
    <div className="game-foot"><div className="key-guide"><span className="key">↑</span><span className="key">←</span><span className="key">↓</span><span className="key">→</span><span className="guide-copy">MOVE <small>ARROWS OR WASD</small></span></div><p>Gather every orange <span>✳</span></p><button onClick={() => { setPlayer(START); setCollected([]); }}>↻ <span>RESET</span></button></div>
  </section>;
}
