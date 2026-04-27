const NOTES_SHARP = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const NOTES_FLAT = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];

const ROOT_INDEX: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

const CHORD_RE = /^([A-G])([#b]?)([^/\s]*)((?:\/[A-G][#b]?)?)$/;
const SUFFIX_RE = /^(?:(?:maj|min|m|M|sus|dim|aug|add|°|ø|Δ|\+|-)*[0-9]*)*$/;

export function noteIndex(note: string): number {
  if (!note) return 0;
  const root = note[0].toUpperCase();
  let idx = ROOT_INDEX[root];
  if (idx === undefined) return 0;
  if (note[1] === "#") idx = (idx + 1) % 12;
  else if (note[1] === "b") idx = (idx + 11) % 12;
  return idx;
}

export function transposeNote(note: string, semitones: number, useFlats: boolean): string {
  const idx = ((noteIndex(note) + semitones) % 12 + 12) % 12;
  return useFlats ? NOTES_FLAT[idx] : NOTES_SHARP[idx];
}

export function isChordToken(token: string): boolean {
  if (!token) return false;
  if (token.length > 12) return false;
  const m = token.match(CHORD_RE);
  if (!m) return false;
  const suffix = m[3] ?? "";
  if (!SUFFIX_RE.test(suffix)) return false;
  return true;
}

export function transposeChord(chord: string, semitones: number, useFlats: boolean): string {
  const m = chord.match(CHORD_RE);
  if (!m) return chord;
  const root = m[1] + (m[2] ?? "");
  const suffix = m[3] ?? "";
  const bass = m[4] ?? "";
  const newRoot = transposeNote(root, semitones, useFlats);
  const newBass = bass ? "/" + transposeNote(bass.slice(1), semitones, useFlats) : "";
  return newRoot + suffix + newBass;
}

export interface LineSegment {
  type: "chord" | "text";
  value: string;
}

export interface ParsedLine {
  isChordLine: boolean;
  segments: LineSegment[];
}

export function parseLine(rawLine: string): ParsedLine {
  const segments: LineSegment[] = [];
  const re = /(\s+)|(\S+)/g;
  let m: RegExpExecArray | null;
  let chordCount = 0;
  let nonSpaceTokenCount = 0;
  let hasSentencePunct = false;

  while ((m = re.exec(rawLine)) !== null) {
    if (m[1]) {
      segments.push({ type: "text", value: m[1] });
    } else if (m[2]) {
      const tok = m[2];
      nonSpaceTokenCount += 1;
      if (/[.!?,:;]/.test(tok)) hasSentencePunct = true;
      if (isChordToken(tok)) {
        segments.push({ type: "chord", value: tok });
        chordCount += 1;
      } else {
        segments.push({ type: "text", value: tok });
      }
    }
  }

  const isChordLine =
    !hasSentencePunct &&
    nonSpaceTokenCount > 0 &&
    chordCount >= 1 &&
    chordCount / nonSpaceTokenCount >= 0.7;

  if (!isChordLine) {
    return {
      isChordLine: false,
      segments: [{ type: "text", value: rawLine }],
    };
  }

  return { isChordLine: true, segments };
}

export function htmlToLines(html: string): string[] {
  if (typeof document === "undefined") return [];
  const div = document.createElement("div");
  div.innerHTML = html;

  const lines: string[] = [];
  let current = "";
  const blockTags = new Set([
    "p",
    "div",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "li",
    "blockquote",
    "pre",
    "section",
    "article",
  ]);

  const flush = () => {
    lines.push(current);
    current = "";
  };

  function walk(node: Node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent ?? "";
      const parts = text.split(/\r?\n/);
      for (let i = 0; i < parts.length; i += 1) {
        if (i > 0) flush();
        current += parts[i];
      }
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as Element;
    const tag = el.tagName.toLowerCase();

    if (tag === "br") {
      flush();
      return;
    }

    const isBlock = blockTags.has(tag);
    if (isBlock && current.length > 0) flush();

    for (const child of Array.from(el.childNodes)) walk(child);

    if (isBlock) flush();
  }

  for (const child of Array.from(div.childNodes)) walk(child);
  if (current.length > 0) flush();

  return lines;
}

export function preferFlatsFromLines(lines: ParsedLine[]): boolean {
  let sharps = 0;
  let flats = 0;
  for (const line of lines) {
    if (!line.isChordLine) continue;
    for (const seg of line.segments) {
      if (seg.type === "chord") {
        if (seg.value.includes("b")) flats += 1;
        else if (seg.value.includes("#")) sharps += 1;
      }
    }
  }
  return flats > sharps;
}

export function formatSemitones(n: number): string {
  if (n === 0) return "Asli";
  return n > 0 ? `+${n}` : `${n}`;
}
