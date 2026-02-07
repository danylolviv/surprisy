import greetingRaw from '../../Greeting.md?raw';

/** Full greeting text as a single string (whitespace-trimmed). */
export const GREETING_TEXT: string = greetingRaw.trim();

/** Greeting split into paragraphs (non-empty lines). */
export const GREETING_PARAGRAPHS: string[] = GREETING_TEXT
  .split('\n')
  .map(line => line.trim())
  .filter(line => line.length > 0);
