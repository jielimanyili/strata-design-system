import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@jieli/strata-ui/styles.css";
import "@jieli/strata-ui/theme.css";
import "./demo.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
