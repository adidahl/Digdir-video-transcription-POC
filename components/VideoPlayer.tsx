
import React from 'react';

interface VideoPlayerProps {
  src: string;
  videoRef: React.RefObject<HTMLVideoElement>;
  onTimeUpdate: () => void;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({ src, videoRef, onTimeUpdate }) => {
  return (
    <div className="w-full bg-black rounded-lg shadow-2xl overflow-hidden">
      <video
        ref={videoRef}
        src={src}
        controls
        className="w-full aspect-video"
        onTimeUpdate={onTimeUpdate}
      />
    </div>
  );
};
