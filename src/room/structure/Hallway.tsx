/**
 * The dim hallway in front of the door — only seen during the intro and the walk-in.
 * Dark wood floor, a runner leading to the door, two brass wall sconces, a doormat and a small console.
 */
import { useMemo } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { DOOR, HALLWAY, ROOM } from "../layout";
import { palette } from "../palette";
import { canvasTexture, floorTexture, paintTexture, shade } from "../textures";
import { glowMaterial, mat } from "../materials";
import { Plant } from "../furniture/parts/Plant";

const X0 = 0.2;
const X1 = 4.2;
const Z0 = ROOM.maxZ + ROOM.wall;
const Z1 = HALLWAY.floor.maxZ;
const HALL_H = 2.8;

function runnerTexture() {
  return canvasTexture("hall-runner", 256, 1024, (ctx, w, h) => {
    ctx.fillStyle = "#2a3550";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = palette.cream;
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = 5;
    ctx.strokeRect(16, 16, w - 32, h - 32);
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 2;
    ctx.strokeRect(30, 30, w - 60, h - 60);
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = palette.mustard;
    for (let y = 80; y < h - 60; y += 64) {
      ctx.beginPath();
      ctx.moveTo(w / 2, y - 12);
      ctx.lineTo(w / 2 + 12, y);
      ctx.lineTo(w / 2, y + 12);
      ctx.lineTo(w / 2 - 12, y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
}

function matTexture() {
  return canvasTexture("doormat", 256, 160, (ctx, w, h) => {
    ctx.fillStyle = "#6b5236";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2200; i++) {
      ctx.fillStyle = shade("#6b5236", (Math.sin(i * 12.9898) * 0.5) * 0.3);
      ctx.fillRect((i * 37) % w, (i * 53) % h, 2, 2);
    }
    ctx.strokeStyle = "#2c2117";
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, w - 20, h - 20);
  });
}

function Sconce({ x }: { x: number }) {
  const glass = useMemo(() => glowMaterial(palette.sconce, 2.2), []);
  const brass = mat.brass();
  return (
    <group position={[x, HALLWAY.sconce[1], Z0 + 0.01]}>
      <RoundedBox args={[0.09, 0.2, 0.02]} radius={0.008} smoothness={2} material={brass} />
      <mesh position={[0, 0, 0.07]} rotation-x={Math.PI / 2} material={brass}>
        <cylinderGeometry args={[0.008, 0.008, 0.12, 8]} />
      </mesh>
      <mesh position={[0, 0.05, 0.13]} material={glass}>
        <cylinderGeometry args={[0.045, 0.055, 0.16, 20, 1, true]} />
      </mesh>
    </group>
  );
}

export function Hallway() {
  const m = useMemo(
    () => ({
      floor: new THREE.MeshStandardMaterial({ map: floorTexture(palette.hallwayFloor, [2, 3.4]), roughness: 0.5 }),
      wall: new THREE.MeshStandardMaterial({ map: paintTexture(palette.hallwayWall, [2, 1], 0.06), roughness: 0.92 }),
      ceiling: new THREE.MeshStandardMaterial({ color: "#141821", roughness: 1 }),
      runner: new THREE.MeshStandardMaterial({ map: runnerTexture(), roughness: 1 }),
      doormat: new THREE.MeshStandardMaterial({ map: matTexture(), roughness: 1 }),
    }),
    [],
  );
  const len = Z1 - Z0;
  const midZ = (Z0 + Z1) / 2;
  const trim = mat.trim();

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[(X0 + X1) / 2, 0, midZ]} material={m.floor} receiveShadow>
        <planeGeometry args={[X1 - X0, len]} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position={[(X0 + X1) / 2, HALL_H, midZ]} material={m.ceiling}>
        <planeGeometry args={[X1 - X0, len]} />
      </mesh>
      <mesh rotation-y={Math.PI / 2} position={[X0, HALL_H / 2, midZ]} material={m.wall} receiveShadow>
        <planeGeometry args={[len, HALL_H]} />
      </mesh>
      <mesh rotation-y={-Math.PI / 2} position={[X1, HALL_H / 2, midZ]} material={m.wall} receiveShadow>
        <planeGeometry args={[len, HALL_H]} />
      </mesh>
      {/* baseboards */}
      <mesh position={[X0 + 0.011, 0.06, midZ]} material={trim}>
        <boxGeometry args={[0.022, 0.12, len]} />
      </mesh>
      <mesh position={[X1 - 0.011, 0.06, midZ]} material={trim}>
        <boxGeometry args={[0.022, 0.12, len]} />
      </mesh>
      <mesh position={[(X0 + X1) / 2, 0.06, Z0 + 0.011]} material={trim}>
        <boxGeometry args={[X1 - X0, 0.12, 0.022]} />
      </mesh>

      {/* runner + doormat */}
      <mesh rotation-x={-Math.PI / 2} position={[DOOR.centerX, 0.004, Z0 + 0.9 + 2.4]} material={m.runner} receiveShadow>
        <planeGeometry args={[0.95, 4.6]} />
      </mesh>
      <RoundedBox args={[0.92, 0.014, 0.56]} radius={0.006} smoothness={2} position={[DOOR.centerX, 0.007, Z0 + 0.42]} material={m.doormat} receiveShadow />

      <Sconce x={HALLWAY.sconce[0]} />
      <Sconce x={2 * DOOR.centerX - HALLWAY.sconce[0]} />

      {/* slim console with a plant against the left hallway wall */}
      <group position={[X0 + 0.19, 0, Z0 + 1.6]}>
        <RoundedBox args={[0.34, 0.035, 0.95]} radius={0.008} smoothness={2} position={[0, 0.82, 0]} material={mat.walnutTop()} castShadow receiveShadow />
        {[-0.42, 0.42].map((z) => (
          <mesh key={z} position={[0, 0.4, z]} material={mat.blackMetal()} castShadow>
            <boxGeometry args={[0.024, 0.8, 0.024]} />
          </mesh>
        ))}
        <group position={[0, 0.837, -0.22]}>
          <Plant seed={3} scale={0.55} potMaterial="cream" />
        </group>
      </group>
    </group>
  );
}
