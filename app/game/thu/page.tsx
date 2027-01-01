"use client";
import { useEffect } from "react";
import { mountXimendingGame } from "../../../src/index";

export default function Page() {
  useEffect(() => { (window as unknown as { start: () => unknown }).start = () => mountXimendingGame(document.getElementById("khung")!, { layout: "fill" }); }, []);
  return <div id="khung" style={{ width: 800, height: 560 }} />;
}
