
import React from 'react';
import { type ProcessedVideo } from '../types';
import { downloadTranscript } from '../utils/transcriptUtils';

interface VideoGalleryProps {
  videos: ProcessedVideo[];
  children: React.ReactNode;
}

export const VideoGallery: React.FC<VideoGalleryProps> = ({ videos, children }) => {
  return (
    <>
      <h2 className="text-lg font-bold text-white flex-shrink-0">Video Library</h2>
      <div className="space-y-3 flex-shrink-0">
        {videos.map((video) => (
          <div key={video.id} className="bg-gray-700/50 p-3 rounded-lg flex items-center justify-between space-x-3">
            <div className="flex items-center space-x-3 min-w-0">
              <div className="bg-cyan-500/20 p-2 rounded flex-shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-cyan-400" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 001.553.832l3-2a1 1 0 000-1.664l-3-2z" />
                </svg>
              </div>
              <p className="text-sm text-gray-300 truncate font-medium" title={video.name}>
                {video.name}
              </p>
            </div>
            <button
              onClick={() => downloadTranscript(video.transcript, video.name)}
              className="flex-shrink-0 p-2 rounded-full text-gray-400 hover:bg-gray-600 hover:text-cyan-300 transition-colors"
              title="Download transcript"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
            </button>
          </div>
        ))}
      </div>
      <div className="mt-4 pt-4 border-t border-gray-700/50">
        {children}
      </div>
      <div className="mt-auto pt-4 text-xs text-gray-500">
        Your videos are processed locally and are not stored after you close this window.
      </div>
    </>
  );
};
