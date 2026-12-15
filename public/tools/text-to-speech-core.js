import {segmentScript} from './speech-preview-core.js';

export const TEXT_LIMIT = 10000;

// Preserve the original text for editing. The speech engine gets only plain
// sentences, split further at grapheme boundaries to fit short utterances.
export function readingLines(text, language, Segmenter = globalThis.Intl?.Segmenter) {
  if (!text.trim()) return {error:'empty'};
  if (Array.from(text).length > TEXT_LIMIT) return {error:'tooLong'};
  if (/[<>]/.test(text)) return {error:'markup'};
  if (typeof Segmenter !== 'function') return {error:'unsupported'};
  const lines = [];
  const sentences = new Segmenter(language, {granularity:'sentence'});
  for (const {segment} of sentences.segment(text.replace(/\r\n?/g, '\n'))) {
    if (!segment.trim()) continue;
    const next = segmentScript(segment, Segmenter, {limit:TEXT_LIMIT,segmentLimit:180});
    if (next.error) return next;
    for (const part of next.segments) {
      if (!part.trim()) continue;
      lines.push({text:part.trim(), breakAfter:/\n\s*$/.test(part), spaced:/\s$/.test(part)});
    }
  }
  return lines.length ? {lines} : {error:'empty'};
}

export async function readTextFile(file) {
  if (!file || !/\.txt$/i.test(file.name) || file.size > 65536) return {error:'fileError'};
  try {
    const text = new TextDecoder('utf-8', {fatal:true}).decode(await file.arrayBuffer());
    if (text.includes('\0')) return {error:'fileError'};
    if (!text.trim()) return {error:'empty'};
    return Array.from(text).length > TEXT_LIMIT ? {error:'tooLong'} : {text};
  } catch { return {error:'fileError'}; }
}
