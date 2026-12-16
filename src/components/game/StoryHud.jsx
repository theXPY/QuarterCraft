import { ArrowUp, Compass, MessageCircle } from "lucide-react";
import { getStoryObjective, STORY_TITLE } from "./story";

export default function StoryHud({ status, notice }) {
  if (!status) return null;
  const { stage, choice, distance, bearing, interaction } = status;
  return (
    <div className="pointer-events-none absolute left-2 top-[76px] z-10 w-[min(22rem,calc(100%-1rem))] sm:left-4 sm:top-[82px]">
      <div className="rounded-xl border border-[#8ed0ba]/20 bg-[#081310]/80 p-3 text-white shadow-xl backdrop-blur-md sm:p-4">
        <div className="flex items-start gap-3">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-[#70c9b0]/25 bg-[#63c6a2]/10 text-[#9ce7c9]">
            {stage === "complete" ? <Compass className="h-4 w-4" /> : <MessageCircle className="h-4 w-4" />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-pixel text-[8px] uppercase tracking-[0.16em] text-[#9ce7c9]">
              Chapter 1 · {STORY_TITLE}
            </p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-white/85 sm:text-xs">
              {getStoryObjective(stage, choice)}
            </p>
          </div>
          {stage !== "complete" && Number.isFinite(distance) && (
            <div className="flex shrink-0 flex-col items-center text-[9px] text-white/50">
              <ArrowUp
                className="h-4 w-4 text-[#b8e3cc]"
                style={{ transform: `rotate(${bearing}rad)` }}
              />
              <span>{Math.round(distance)}m</span>
            </div>
          )}
        </div>
        {(interaction || notice) && (
          <div className="mt-2 border-t border-white/10 pt-2">
            {interaction && (
              <p className="font-pixel text-[8px] text-[#e7ca84]">{interaction}</p>
            )}
            {notice && <p className="mt-1 text-[10px] leading-relaxed text-white/75">{notice}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
