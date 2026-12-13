import ReactMarkdown from "react-markdown";

const components = {
  h1: (props) => <h1 className="mt-10 font-pixel text-2xl tracking-wide text-[#f4f1e6]" {...props} />,
  h2: (props) => (
    <h2 className="mt-10 font-pixel text-lg tracking-wide text-[#f4f1e6]" {...props} />
  ),
  h3: (props) => (
    <h3 className="mt-8 font-pixel text-sm tracking-wide text-[#f4f1e6]" {...props} />
  ),
  p: (props) => <p className="mt-4 text-sm leading-relaxed text-white/65 sm:text-base" {...props} />,
  ul: (props) => <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-white/65 sm:text-base" {...props} />,
  ol: (props) => (
    <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-white/65 sm:text-base" {...props} />
  ),
  li: (props) => <li className="leading-relaxed" {...props} />,
  a: (props) => (
    <a className="text-[#a8cf7a] underline decoration-[#8ec94a]/40 underline-offset-2" {...props} />
  ),
  strong: (props) => <strong className="font-semibold text-[#f4f1e6]" {...props} />,
  code: (props) => (
    <code
      className="rounded bg-white/[0.08] px-1.5 py-0.5 font-mono text-[0.85em] text-[#a8cf7a]"
      {...props}
    />
  ),
  pre: (props) => (
    <pre
      className="mt-4 overflow-x-auto rounded-lg border border-white/10 bg-black/40 p-4 font-mono text-xs text-white/75"
      {...props}
    />
  ),
  blockquote: (props) => (
    <blockquote className="mt-4 border-l-2 border-[#8ec94a]/50 pl-4 text-sm italic text-white/55" {...props} />
  ),
  hr: () => <hr className="mt-10 border-white/10" />,
};

export default function PageContent({ content }) {
  return (
    <div>
      <ReactMarkdown components={components}>{content || ""}</ReactMarkdown>
    </div>
  );
}