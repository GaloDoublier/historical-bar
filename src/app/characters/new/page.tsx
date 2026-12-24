import type { Metadata } from "next";
import { CharacterForm } from "@/features/characters/character-form";
import "@/features/characters/saloon.css";
import "@/features/characters/character-workshop.css";

export const metadata: Metadata = { title: "Taller de personajes" };

export default function NewCharacterPage() {
  return <div className="saloon character-workshop"><CharacterForm /></div>;
}
