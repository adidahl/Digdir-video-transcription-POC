
import React, { useEffect, useRef } from 'react';
import { type Timestamp } from '../types';

interface TranscriptDisplayProps {
  timestamps: Timestamp[];
  videoName: string;
  onTimestampClick: (time: number) => void;
  activeTimestamp: Timestamp | null;
}

const formatTime = (seconds: number) => {
    const date = new Date(0);
    date.setSeconds(seconds);
    return date.toISOString().substr(14, 5); // MM:SS
};

export const TranscriptDisplay: React.FC<TranscriptDisplayProps> = ({ timestamps, videoName, onTimestampClick, activeTimestamp }) => {
    const activeRef = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (activeRef.current && containerRef.current) {
            const container = containerRef.current;
            const activeEl = activeRef.current;
            
            // Calculate position to scroll to center the active element
            const topPos = activeEl.offsetTop - container.offsetTop;
            const centerPos = topPos - (container.clientHeight / 2) + (activeEl.clientHeight / 2);
            
            container.scrollTo({
                top: centerPos,
                behavior: 'smooth',
            });
        }
    }, [activeTimestamp]);

    const handleDownload = () => {
        if (timestamps.length === 0) return;

        const formatTimeForDownload = (seconds: number) => {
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

  return (
    <div className="bg-gray-800 rounded-lg shadow-2xl h-full flex flex-col">
      <div className="flex items-center justify-between p-4 border-b border-gray-700 flex-shrink-0">
        <h2 className="text-lg font-bold">Transcript</h2>
        <button 
            onClick={handleDownload}
            disabled={timestamps.length === 0}
            className="flex items-center space-x-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-700/50 disabled:cursor-not-allowed disabled:text-gray-500 text-gray-300 font-semibold py-2 px-3 rounded-lg text-sm transition-colors"
            title="Download transcript as .txt"
        >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
            <span>Download</span>
        </button>
      </div>
      <div ref={containerRef} className="flex-grow overflow-y-auto p-4 space-y-2">
        {timestamps.length > 0 ? (
            timestamps.map((ts, index) => (
                <div
                    key={index}
                    ref={activeTimestamp?.start === ts.start && activeTimestamp.end === ts.end ? activeRef : null}
                    onClick={() => onTimestampClick(ts.start)}
                    className={`p-3 rounded-lg cursor-pointer transition-all duration-300 ${
                        activeTimestamp?.start === ts.start && activeTimestamp.end === ts.end
                        ? 'bg-cyan-600/50 ring-2 ring-cyan-400'
                        : 'bg-gray-700/50 hover:bg-gray-600/50'
                    }`}
                >
                    <p className="font-mono text-xs text-cyan-300 mb-1">{formatTime(ts.start)}</p>
                    <p className="text-gray-200 leading-relaxed">{ts.text}</p>
                </div>
            ))
        ) : (
          <div className="flex items-center justify-center h-full text-gray-500">
            <p>Transcript will appear here...</p>
          </div>
        )}
      </div>
    </div>
  );
};