import { ArrowRight, Droplets, Sprout, X } from "lucide-react";
import { STORY_TITLE } from "./story";

export function StoryDialogue({ dialogue, onContinue, onClose }) {
  if (!dialogue) return null;
  return (
    <div className="absolute inset-0 z-40 grid place-items-center bg-[#06100d]/65 px-4 py-6 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="story-dialogue-title"
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#9ce7c9]/25 bg-[#101813]/95 text-[#f4f1e6] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-7">
          <div>
            <p className="font-pixel text-[8px] uppercase tracking-[0.2em] text-[#9ce7c9]">
              {STORY_TITLE} · Tavi
            </p>
            <h2 id="story-dialogue-title" className="mt-1 text-lg font-semibold">
              {dialogue.title || "A valley out of tune"}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close dialogue"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 text-white/55 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-5 py-6 sm:px-7">
          <p className="text-sm leading-7 text-white/80">{dialogue.text}</p>
          <button
            type="button"
            onClick={onContinue}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-[#8ec94a] px-4 py-3 font-pixel text-[10px] tracking-wide text-[#0b0d09] shadow-[0_3px_0_#5e8f2c] transition hover:bg-[#a8dc65]"
          >
            CONTINUE <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  );
}

export function StoryChoice({ onChoose, onClose }) {
  return (
    <div className="absolute inset-0 z-40 grid place-items-center bg-[#06100d]/70 px-4 py-6 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="story-choice-title"
        className="w-full max-w-2xl rounded-2xl border border-[#9ce7c9]/25 bg-[#101813]/95 p-5 text-[#f4f1e6] shadow-2xl sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-pixel text-[8px] uppercase tracking-[0.2em] text-[#9ce7c9]">
              The Hollow Current · Chapter 1
            </p>
            <h2 id="story-choice-title" className="mt-2 text-xl font-semibold">
              What should the valley remember?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-white/55">
              The lantern has woken the cairn. This choice permanently reshapes the spring.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close choices"
            onClick={onClose}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/10 text-white/55 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onChoose("anchor")}
            className="group rounded-xl border border-[#87be70]/25 bg-[#87be70]/[0.07] p-4 text-left transition hover:border-[#9de085]/60 hover:bg-[#87be70]/[0.14]"
          >
            <Sprout className="h-5 w-5 text-[#a8dc87]" />
            <span className="mt-3 block font-semibold text-white">Anchor the echo</span>
            <span className="mt-1 block text-xs leading-relaxed text-white/55">
              Hold the current steady. A sheltered spring will return, giving the valley time to heal.
            </span>
            <span className="mt-3 block font-pixel text-[8px] text-[#b9e59a]">RESTORE A QUIET SPRING</span>
          </button>
          <button
            type="button"
            onClick={() => onChoose("release")}
            className="group rounded-xl border border-[#55b6cf]/25 bg-[#55b6cf]/[0.07] p-4 text-left transition hover:border-[#78d9e8]/60 hover:bg-[#55b6cf]/[0.14]"
          >
            <Droplets className="h-5 w-5 text-[#78d9e8]" />
            <span className="mt-3 block font-semibold text-white">Release the current</span>
            <span className="mt-1 block text-xs leading-relaxed text-white/55">
              Open the old channel. Water will take a new path through the stones.
            </span>
            <span className="mt-3 block font-pixel text-[8px] text-[#8edff0]">LET THE RIVER RUN WILD</span>
          </button>
        </div>
      </section>
    </div>
  );
}
