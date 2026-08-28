import { getAssetPath } from "../components/paths";
import Book from "3d-book";

export default function Beginning() {
  return (
    <div className="wrap">
      <p className="eyebrow">Hello</p>
      <h1 className="page-title">
        Hi! I'm Noah Aguillon — I build the occasional project, and like to experiment with new technologies.
      </h1>
      <Book
        style={{ width: 500, height: 600, background: "white" }}
        bookCovers={{
          front: "/images/front.jpeg",
          back: "/images/back.jpeg",
          spine: "/images/spine.jpeg",
        }}
      />
      <h2>
        <a href="https://github.com/zoomKoding/3d-book">3d book</a> by{" "}
        <a href="https://threejs.org/">three.js</a>
      </h2>
      <strong>Hover your mouse to rotate the book.</strong>
    </div>
  );
}
