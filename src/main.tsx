import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./index.css";
import { useStore } from "./store/store";
import { applyAccent } from "./lib/theme";
import { configureSound, unlockAudio } from "./lib/sound";

const state = useStore.getState();
applyAccent(state.settings.accent);
configureSound({
  enabled: state.settings.soundEnabled,
  volume: state.settings.volume,
});
document.documentElement.dataset.motion = state.settings.reducedMotion
  ? "reduced"
  : "full";

// разблокировка WebAudio по первому жесту пользователя
const unlock = () => {
  unlockAudio();
  window.removeEventListener("pointerdown", unlock);
  window.removeEventListener("keydown", unlock);
};
window.addEventListener("pointerdown", unlock, { once: false });
window.addEventListener("keydown", unlock, { once: false });

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
);
