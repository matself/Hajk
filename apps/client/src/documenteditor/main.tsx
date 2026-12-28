import { createRoot } from "react-dom/client";
import CssBaseline from "@mui/material/CssBaseline";
import App from "./App";

createRoot(document.getElementById("root") as HTMLElement).render(
  <>
    <CssBaseline />
    <App />
  </>
);
