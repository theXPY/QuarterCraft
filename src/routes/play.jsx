import { Suspense, lazy } from "react";
import { createFileRoute } from "@tanstack/react-router";

const Game = lazy(() => import("@/components/game/Game"));

export const Route = createFileRoute("/play")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "QuarterCraft — Play" },
      { name: "description", content: "Mine, build and explore a voxel world in your browser." },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Silkscreen:wght@400;700&family=Space+Grotesk:wght@300;400;500;600;700&display=swap",
      },
    ],
  }),
  component: PlayRoute,
});

function PlayRoute() {
  return (
    <Suspense
      fallback={
        <div className="flex h-[100dvh] w-full items-center justify-center bg-[#080a07]">
          <span className="font-pixel text-[11px] tracking-[0.25em] text-[#a8cf7a]">LOADING…</span>
        </div>
      }
    >
      <Game />
    </Suspense>
  );
}