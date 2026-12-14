import { useEffect, useState } from "react";
import Phaser from "phaser";
import GreenPlainsScene from "./game/scenes/GreenPlainsScene.js";
import VillageScene from "./game/scenes/VillageScene.js";
import DungeonGateScene from "./game/scenes/DungeonGateScene.js";
import CastlePlatformScene from "./game/scenes/CastlePlatformScene.js";
import DarkCastleScene from "./game/scenes/DarkCastleScene.js";
import OrangeGrove from "./OrangeGrove.jsx";

export default function App() {
  const [showPlains, setShowPlains] = useState(true);

  useEffect(() => {
    if (!showPlains) return undefined;
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      width: 1280,
      height: 720,
      parent: document.getElementById("phaser-game"),
      pixelArt: true,
      roundPixels: true,
      backgroundColor: "#94c8df",
      physics: {
        default: "arcade",
        arcade: { gravity: { y: 900 }, debug: false },
      },
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: [
        GreenPlainsScene,
        VillageScene,
        DungeonGateScene,
        CastlePlatformScene,
        DarkCastleScene,
      ],
    });
    return () => game.destroy(true);
  }, [showPlains]);

  return (
    <main className="page">
      <header className="topbar">
        <a className="brand" href="#home">
          <span>✦</span> JUNGLE QUEST
        </a>
        <span className="chapter">
          AREA 01 <i>•</i> {showPlains ? "GREEN PLAINS" : "THE GREENWOOD"}
        </span>
        <span className="status">
          <span className="dot" /> PROTOTYPE
        </span>
      </header>
      <section className="intro">
        <p className="eyebrow">A NEW ADVENTURE BEGINS</p>
        <h1>
          {showPlains ? (
            <>
              Green <em>Plains</em>
            </>
          ) : (
            <>
              Orange <em>Grove</em>
            </>
          )}
        </h1>
        <p className="subtitle">
          {showPlains
            ? "The old kingdom road — watched by a dark mage."
            : "Return to the original little grid adventure."}
        </p>
        <button
          className="area-toggle"
          onClick={() => setShowPlains((value) => !value)}
        >
          {showPlains ? "OPEN ORANGE GROVE" : "OPEN GREEN PLAINS"}
        </button>
      </section>
      {showPlains ? (
        <>
          <section className="phaser-card" aria-label="Green Plains game area">
            <div id="phaser-game" />
          </section>
          <p className="scene-note">
            Environment and enemy patrols are in place. Player controls will
            connect through Member 1’s shared Player class.
          </p>
        </>
      ) : (
        <OrangeGrove />
      )}
    </main>
  );
}
