export function buildContext(chunks: Array<{ content: string }>): string {
  return chunks.map(({ content }) => content).join('\n\n');
}

export function hasContext(chunks: Array<{ content: string }>): boolean {
  return chunks.length > 0;
}
