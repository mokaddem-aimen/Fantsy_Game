import { useEffect, useRef } from "react";
import Phaser from "phaser";
import PlayerTestScene from "./game/scenes/PlayerTestScene";
function App() {
  const gameRef = useRef(null);

  useEffect(() => {
    const config = {
      type: Phaser.AUTO,

      width: 800,
      height: 600,

      parent: gameRef.current,

      backgroundColor: "#87CEEB",

      physics: {
        default: "arcade",

        arcade: {
          gravity: {
            y: 1200,
          },

          debug: false,
        },
      },

      scene: [PlayerTestScene],
    };

    const game = new Phaser.Game(config);

    return () => {
      game.destroy(true);
    };
  }, []);

  return <div ref={gameRef}></div>;
}

export default App;
