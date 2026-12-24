"use client";

import { useEffect, useState } from "react";
import styles from "./main-menu.module.css";

export function MenuScene() {
  const [animate, setAnimate] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setAnimate(!preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);
  return (
    <div className={styles.scene} aria-hidden="true">
      {animate && !failed && (
        <video autoPlay muted loop playsInline poster="/assets/main-menu/bartender-still.webp"
          src="/assets/main-menu/Bartender_polishing_glass_in_saloon_20261015192207.mp4"
          onError={() => setFailed(true)} />
      )}
    </div>
  );
}
