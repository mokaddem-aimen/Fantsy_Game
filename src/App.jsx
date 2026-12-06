
import { useEffect, useRef } from "react";
import Phaser from "phaser";
import JungleScene from "./game/scenes/JungleScene";
import "./App.css";

function App() {

    const gameRef = useRef(null);

    useEffect(() => {

        const config = {
            type: Phaser.AUTO,

            width: 1280,
            height: 720,

            parent: gameRef.current,

            pixelArt: true,
            roundPixels: true,

            physics: {
                default: "arcade",
                arcade: {
                    gravity: { y: 900 },
                    debug: false
                }
            },

            scene: [JungleScene]
        };

        const game = new Phaser.Game(config);

        return () => {
            game.destroy(true);
        };

    }, []);

    return (
        <div className="game-container">
            <div ref={gameRef}></div>
        </div>
    );

}

export default App;
