import { RefreshCw } from "lucide-react";

export default function ErrorOverlay({ message, onRetry }) {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#080a07] px-6">
      <div className="max-w-md text-center">
        <p className="font-pixel text-sm text-[#e0a37a]">WORLD FAILED TO LOAD</p>
        <p className="mt-4 text-sm leading-relaxed text-white/55">{message}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-7 inline-flex items-center gap-2 rounded-md bg-[#8ec94a] px-5 py-3 font-pixel text-[11px] text-[#0b0d09]"
        >
          <RefreshCw className="h-4 w-4" /> TRY AGAIN
        </button>
      </div>
    </div>
  );
}