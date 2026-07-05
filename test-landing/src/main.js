import "./styles.css";

const root = document.querySelector("#canvas-root");

if (!root) {
  throw new Error("Missing #canvas-root");
}

root.innerHTML = '<div style="color:white;padding:24px">Anime scenery shell ready.</div>';
