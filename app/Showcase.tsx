"use client";

import { useEffect, useRef, useState } from "react";

const IMAGES = [1, 2, 3, 4, 5, 6].map((n) => `/images/${n}.jpg`);
const FADE = 1200; // ms, must match the CSS transition
const HOLD = 3500; // mobile: ms an image stays fully visible
const DESKTOP_HOLD = 2200; // desktop: ms an image stays fully visible
const SPAWN_MIN = 600; // desktop: ms between new images (random in this range)
const SPAWN_MAX = 1300;
const MAX_TILES = 4; // desktop: images on screen at once
const LOGO_HOLD = 1600; // mobile: how long the logo shows between images
const BUTTON_ZONE = 90; // px kept clear at the bottom for the contact button

type Mode = "desktop" | "mobile" | null;
type Tile = { id: number; src: string; x: number; y: number; w: number; visible: boolean };

const rand = (min: number, max: number) => min + Math.random() * (max - min);

function useMode(): Mode {
  const [mode, setMode] = useState<Mode>(null);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setMode(mq.matches ? "mobile" : "desktop");
    update();
    mq.addEventListener("change", update);
    // warm the cache so fades never show a half-loaded image
    IMAGES.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
    return () => mq.removeEventListener("change", update);
  }, []);
  return mode;
}

/** Pick a random spot that doesn't overlap other tiles or the button zone. */
function place(current: Tile[], lastSrc: string | null, id: number): Tile | null {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const margin = 24;
  // bias toward smaller sizes with the occasional big one
  const scale = 0.08 + Math.pow(Math.random(), 1.6) * 0.2; // 8%–28% of viewport width
  let w = Math.min(Math.max(vw * scale, 110), 460);
  if ((w * 4) / 3 > vh * 0.62) w = (vh * 0.62 * 3) / 4;
  const h = (w * 4) / 3;

  const used = new Set(current.map((t) => t.src));
  const choices = IMAGES.filter((s) => !used.has(s) && s !== lastSrc);
  if (!choices.length) return null;
  const src = choices[Math.floor(Math.random() * choices.length)];

  for (let attempt = 0; attempt < 40; attempt++) {
    const x = rand(margin, vw - w - margin);
    const y = rand(margin, vh - h - BUTTON_ZONE);
    const clash = current.some((t) => {
      const th = (t.w * 4) / 3;
      const gap = 16;
      return x < t.x + t.w + gap && x + w + gap > t.x && y < t.y + th + gap && y + h + gap > t.y;
    });
    if (!clash) return { id, src, x, y, w, visible: false };
  }
  return null;
}

function useDesktopTiles(active: boolean) {
  const [tiles, setTiles] = useState<Tile[]>([]);
  const ref = useRef<Tile[]>([]);

  useEffect(() => {
    if (!active) return;
    const timers = new Set<number>();
    const later = (fn: () => void, ms: number) => {
      const t = window.setTimeout(() => {
        timers.delete(t);
        fn();
      }, ms);
      timers.add(t);
    };
    const update = (fn: (t: Tile[]) => Tile[]) => {
      ref.current = fn(ref.current);
      setTiles(ref.current);
    };
    const setVisible = (id: number, visible: boolean) =>
      update((ts) => ts.map((t) => (t.id === id ? { ...t, visible } : t)));

    let nextId = 0;
    let lastSrc: string | null = null;
    const spawn = () => {
      if (ref.current.length < MAX_TILES) {
        const tile = place(ref.current, lastSrc, nextId++);
        if (tile) {
          lastSrc = tile.src;
          update((ts) => [...ts, tile]);
          later(() => setVisible(tile.id, true), 50);
          later(() => setVisible(tile.id, false), 50 + FADE + DESKTOP_HOLD);
          later(() => update((ts) => ts.filter((t) => t.id !== tile.id)), 50 + FADE * 2 + DESKTOP_HOLD);
        }
      }
      later(spawn, rand(SPAWN_MIN, SPAWN_MAX));
    };
    later(spawn, 500);

    return () => {
      timers.forEach(clearTimeout);
      update(() => []);
    };
  }, [active]);

  return tiles;
}

/** Mobile: logo → image → logo → next image … */
function useMobileCycle(active: boolean) {
  const [index, setIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!active) return;
    let n = Math.floor(Math.random() * IMAGES.length);
    let timer = 0;
    const showImage = () => {
      setIndex(n++ % IMAGES.length);
      timer = window.setTimeout(showLogo, FADE + HOLD);
    };
    const showLogo = () => {
      setIndex(null);
      timer = window.setTimeout(showImage, FADE + LOGO_HOLD);
    };
    timer = window.setTimeout(showImage, 2200);
    return () => {
      clearTimeout(timer);
      setIndex(null);
    };
  }, [active]);

  return index;
}

export default function Showcase() {
  const mode = useMode();
  const tiles = useDesktopTiles(mode === "desktop");
  const mobileIndex = useMobileCycle(mode === "mobile");
  const logoHidden = mode === "mobile" && mobileIndex !== null;

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/letty-logo.svg"
        alt="Letty"
        className={`logo fade ${logoHidden ? "" : "on"}`}
      />

      {tiles.map((t) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={t.id}
          src={t.src}
          alt="Letty ceramics"
          className={`tile fade ${t.visible ? "on" : ""}`}
          style={{ left: t.x, top: t.y, width: t.w }}
        />
      ))}

      {mode === "mobile" &&
        IMAGES.map((src, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={src}
            src={src}
            alt="Letty ceramics"
            className={`stage fade ${mobileIndex === i ? "on" : ""}`}
          />
        ))}
    </>
  );
}
