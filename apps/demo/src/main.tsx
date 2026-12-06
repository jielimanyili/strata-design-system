import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@jiel/strata-ui/styles.css";
import "@jiel/strata-ui/theme.css";
import "./demo.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
