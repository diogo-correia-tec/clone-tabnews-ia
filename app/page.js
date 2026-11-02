"use client";

import { useEffect, useRef } from "react";
import { createGame } from "./game";

export default function Home() {
  const rootRef = useRef(null);

  useEffect(() => createGame(rootRef.current), []);

  return (
    <div ref={rootRef} className="app">
      <div className="hud">
        <div className="hud-left">
          <div className="stat">
            <span className="label">Pontos</span>
            <span id="score" className="num">0</span>
          </div>
          <div className="stat">
            <span className="label">Recorde</span>
            <span id="hiscore" className="num hi">0</span>
          </div>
        </div>
        <div className="hud-right">
          <div id="lives" className="lives" aria-label="Vidas"></div>
          <button id="pause-btn" aria-label="Pausar">❚❚</button>
          <button id="mute-btn" aria-label="Som">🔊</button>
        </div>
      </div>

      <div className="stage">
        <div className="frame">
          <canvas id="game"></canvas>
          <div id="overlay" className="overlay"></div>
        </div>
      </div>
    </div>
  );
}
