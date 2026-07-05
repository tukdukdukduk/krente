import "./styles.css";
import { createScene } from "./scene/app.js";

const root = document.querySelector("#canvas-root");

if (!root) {
  throw new Error("Missing #canvas-root");
}

createScene(root).catch((error) => {
  console.error(error);
  const message = error instanceof Error ? error.message : String(error);
  root.textContent = `Scene failed to load: ${message}`;
});
