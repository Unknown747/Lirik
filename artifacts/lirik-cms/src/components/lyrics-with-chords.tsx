import { useMemo, useState, Fragment } from "react";
import { Minus, Plus, RotateCcw, Music2 } from "lucide-react";
import {
  htmlToLines,
  parseLine,
  preferFlatsFromLines,
  transposeChord,
  formatSemitones,
  type ParsedLine,
} from "@/lib/chords";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface LyricsWithChordsProps {
  html: string;
}

export function LyricsWithChords({ html }: LyricsWithChordsProps) {
  const parsed = useMemo<ParsedLine[]>(() => {
    const lines = htmlToLines(html);
    return lines.map(parseLine);
  }, [html]);

  const hasChords = useMemo(() => parsed.some((l) => l.isChordLine), [parsed]);
  const defaultFlats = useMemo(() => preferFlatsFromLines(parsed), [parsed]);

  const [semitones, setSemitones] = useState(0);
  const [useFlats, setUseFlats] = useState<boolean | null>(null);

  if (!hasChords) {
    return (
      <div
        className="lyrics-body prose dark:prose-invert max-w-none
          prose-headings:font-serif prose-headings:italic
          prose-a:text-primary hover:prose-a:text-primary/80
          prose-p:leading-[2.15] prose-p:mb-[1.6em]
          prose-strong:text-foreground prose-strong:font-semibold"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  const flats = useFlats ?? defaultFlats;

  const clamp = (v: number) => Math.max(-11, Math.min(11, v));
  const capoFret = ((12 - (semitones % 12)) % 12 + 12) % 12;

  return (
    <div className="space-y-4">
      <div className="chord-toolbar">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Music2 className="h-4 w-4 text-primary" />
          <span>Nada</span>
        </div>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={() => setSemitones((v) => clamp(v - 1))}
            aria-label="Turunkan setengah nada"
            data-testid="button-transpose-down"
          >
            <Minus className="h-4 w-4" />
          </Button>
          <span
            className="min-w-12 text-center text-sm font-semibold tabular-nums"
            data-testid="text-transpose-value"
          >
            {formatSemitones(semitones)}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={() => setSemitones((v) => clamp(v + 1))}
            aria-label="Naikkan setengah nada"
            data-testid="button-transpose-up"
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <div className="hidden h-6 w-px bg-border sm:block" />
        <div className="inline-flex overflow-hidden rounded-md border">
          <button
            type="button"
            onClick={() => setUseFlats(false)}
            className={cn(
              "px-2.5 py-1 text-xs font-semibold transition-colors",
              !flats ? "bg-primary text-primary-foreground" : "bg-background hover:bg-muted",
            )}
            aria-pressed={!flats}
            data-testid="button-prefer-sharps"
          >
            ♯
          </button>
          <button
            type="button"
            onClick={() => setUseFlats(true)}
            className={cn(
              "border-l px-2.5 py-1 text-xs font-semibold transition-colors",
              flats ? "bg-primary text-primary-foreground" : "bg-background hover:bg-muted",
            )}
            aria-pressed={flats}
            data-testid="button-prefer-flats"
          >
            ♭
          </button>
        </div>
        <div className="hidden h-6 w-px bg-border sm:block" />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setSemitones(0);
            setUseFlats(null);
          }}
          className="h-8 gap-1.5"
          data-testid="button-transpose-reset"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </Button>
        {capoFret > 0 && capoFret <= 7 && semitones !== 0 && (
          <span className="ml-auto text-xs text-muted-foreground">
            Saran capo: fret {capoFret}
          </span>
        )}
      </div>

      <pre
        className="whitespace-pre-wrap break-words font-mono text-[16px] leading-[2.1] tracking-wide"
        data-testid="lyrics-content"
      >
        {parsed.map((line, idx) => {
          if (!line.isChordLine) {
            const text = line.segments.map((s) => s.value).join("");
            if (text.trim().length === 0) return <Fragment key={idx}>{"\n"}</Fragment>;
            return (
              <Fragment key={idx}>
                <span className="font-lyric text-[17px]">{text}</span>
                {"\n"}
              </Fragment>
            );
          }
          return (
            <Fragment key={idx}>
              {line.segments.map((seg, i) => {
                if (seg.type === "chord") {
                  return (
                    <span
                      key={i}
                      className="font-semibold text-primary"
                      data-testid="chord"
                    >
                      {transposeChord(seg.value, semitones, flats)}
                    </span>
                  );
                }
                return <Fragment key={i}>{seg.value}</Fragment>;
              })}
              {"\n"}
            </Fragment>
          );
        })}
      </pre>
    </div>
  );
}
