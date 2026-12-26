import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "./styles.css";
import App from "./App";
import { listenForTouch } from "./glass";

// Ask the browser to keep the data for good. The app also works when it says no.
void navigator.storage?.persist?.().catch(() => false);
listenForTouch();
createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
