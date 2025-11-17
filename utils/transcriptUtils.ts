
import { type Timestamp } from '../types';

/**
 * Generates and triggers a download for a video transcript.
 * @param timestamps - The array of timestamp objects for the transcript.
 * @param videoName - The name of the video file, used for the downloaded filename.
 */
export const downloadTranscript = (timestamps: Timestamp[], videoName: string): void => {
  if (timestamps.length === 0) return;

  const formatTimeForDownload = (seconds: number): string => {
    const date = new Date(0);
    date.setSeconds(seconds);
    return date.toISOString().substr(11, 8); // HH:MM:SS
  };

  const transcriptText = timestamps
    .map(ts => `[${formatTimeForDownload(ts.start)}] ${ts.text}`)
    .join('\n');

  const blob = new Blob([transcriptText], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;

  // Sanitize filename and remove extension
  const safeFileName = videoName.replace(/\.[^/.]+$/, "").replace(/[^a-z0-9_.-]/gi, '_');
  a.download = `${safeFileName}_transcript.txt`;

  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
