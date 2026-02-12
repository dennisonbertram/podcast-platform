import Markdown from "react-markdown";

interface TranscriptViewProps {
  transcript: string;
  accentColor: string;
}

function preprocessTranscript(raw: string): string {
  let text = raw;
  // Replace [pause] with extra spacing
  text = text.replace(/\[pause\]/gi, "\n\n&nbsp;\n\n");
  // Replace [beat] with smaller spacing
  text = text.replace(/\[beat\]/gi, "\n\n");
  return text;
}

export default function TranscriptView({ transcript, accentColor }: TranscriptViewProps) {
  const processed = preprocessTranscript(transcript);

  return (
    <div className="max-w-content mx-auto prose-transcript mt-8">
      <h2 className="text-[10px] font-bold uppercase tracking-[0.5px] text-muted mb-6">
        Transcript
      </h2>
      <Markdown
        components={{
          h1: ({ children }) => (
            <h1 className="font-serif text-3xl font-bold mt-10 mb-4">{children}</h1>
          ),
          h2: ({ children }) => (
            <h2 className="font-serif text-2xl font-bold mt-8 mb-3">{children}</h2>
          ),
          h3: ({ children }) => (
            <h3 className="font-serif text-xl font-bold mt-6 mb-2">{children}</h3>
          ),
          p: ({ children }) => (
            <p className="text-base leading-[1.8] mb-4 text-foreground/90">{children}</p>
          ),
          blockquote: ({ children }) => (
            <blockquote
              className="pl-4 my-4 italic text-foreground/80"
              style={{ borderLeft: `3px solid ${accentColor}` }}
            >
              {children}
            </blockquote>
          ),
          hr: () => (
            <hr className="my-8 border-0 border-t border-border max-w-[200px] mx-auto" />
          ),
          em: ({ children }) => (
            <em className="text-muted">{children}</em>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-foreground">{children}</strong>
          ),
          ul: ({ children }) => (
            <ul className="list-disc pl-5 mb-4 space-y-1">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-5 mb-4 space-y-1">{children}</ol>
          ),
          li: ({ children }) => (
            <li className="text-base leading-[1.8] text-foreground/90">{children}</li>
          ),
        }}
      >
        {processed}
      </Markdown>
    </div>
  );
}
