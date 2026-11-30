export function isGeneratedSermonAsset(name: string, extension: 'txt' | 'json', ids: Set<string>): boolean {
  const match = name.match(new RegExp(`^(\\d+)\\.${extension}$`));
  return Boolean(match && ids.has(match[1]));
}
