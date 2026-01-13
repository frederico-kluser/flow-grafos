
/**
 * Extracts the YouTube Video ID from various URL formats.
 * Supports: standard watch urls, short urls (youtu.be), and embeds.
 * 
 * @param url The full YouTube URL
 * @returns The video ID string or null if not found
 */
export const getYouTubeID = (url: string): string | null => {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
};
