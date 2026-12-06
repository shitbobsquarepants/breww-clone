import "./styles/globals.css";
import { ReactNode } from "react";
import type { AppTypebox } from "@/types";

function MyApp({ Component, pageProps }: { Component: React.ComponentType<box>; pageProps: any }) {
  return <Component {...pageProps} />;
}

export default MyApp;
export type { RootState } from "./types";