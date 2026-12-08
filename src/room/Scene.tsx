import { CameraRig } from "./CameraRig";
import { Lighting } from "./Lighting";
import { Hotspots } from "./Hotspots";
import { Shell } from "./structure/Shell";
import { Door } from "./structure/Door";
import { Hallway } from "./structure/Hallway";
import { Window } from "./structure/Window";
import { CeilingLight } from "./structure/CeilingLight";
import { FairyLights } from "./furniture/FairyLights";
import { LightSwitch } from "./furniture/LightSwitch";
import { Bed } from "./furniture/Bed";
import { Nightstand } from "./furniture/Nightstand";
import { Gallery } from "./furniture/Gallery";
import { DeskSetup } from "./furniture/DeskSetup";
import { Monitor } from "./furniture/Monitor";
import { Bookshelf } from "./furniture/Bookshelf";
import { Wardrobe } from "./furniture/Wardrobe";
import { Decor } from "./furniture/Decor";

/** Everything inside the canvas. Coordinates come from ./layout.ts. */
export function Scene() {
  return (
    <>
      <CameraRig />
      <Lighting />

      <Shell />
      <Hallway />
      <Door />
      <Window />
      <CeilingLight />
      <LightSwitch />
      <FairyLights />

      <Bed />
      <Nightstand />
      <Gallery />
      <DeskSetup />
      <Monitor />
      <Bookshelf />
      <Wardrobe />
      <Decor />

      <Hotspots />
    </>
  );
}
