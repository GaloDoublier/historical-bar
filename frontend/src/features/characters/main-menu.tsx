import { version } from "../../../package.json";
import { LoadCharacterButton } from "./load-character-button";
import { MenuScene } from "./menu-scene";
import "./saloon.css";
import styles from "./main-menu.module.css";

export function MainMenu() {
  return (
    <main className={`saloon ${styles.menu}`} id="main-content">
      <MenuScene />
      <h1 className={styles.title}>Historical Bar</h1>
      <nav className={styles.actions} aria-label="Menú principal">
        <LoadCharacterButton />
      </nav>
      <small className={styles.version} aria-label={`Versión ${version}`}>v{version}</small>
    </main>
  );
}
