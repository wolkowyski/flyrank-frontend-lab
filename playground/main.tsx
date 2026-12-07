import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "../src/tokens.css";
import "./shadcn/shadcn.css";
import "./playground.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
