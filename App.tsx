
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { FileUpload } from './components/FileUpload';
import { VideoPlayer } from './components/VideoPlayer';
import { TranscriptDisplay } from './components/TranscriptDisplay';
import { Loader } from './components/Loader';
import { ErrorMessage } from './components/ErrorMessage';
import { transcribeAudioChunk, answerFromContext } from './services/geminiService';
import { type Timestamp, type ProcessedVideo, type ChatMessage, type Source } from './types';
import { blobToBase64 } from './utils/fileUtils';
import { chunkVideo } from './utils/audioUtils';
import { VideoGallery } from './components/VideoGallery';
import { ChatInterface } from './components/ChatInterface';

const App: React.FC = () => {
  const [processedVideos, setProcessedVideos] = useState<ProcessedVideo[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { role: 'model', content: "Welcome! Upload some videos, and then ask me anything about their content. For example: 'What was mentioned about project alpha?'" }
  ]);
  
  const [viewState, setViewState] = useState<{ mode: 'chat'; } | { mode: 'player'; video: ProcessedVideo; startTime: number; } >({ mode: 'chat' });

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string>('');
  const [isAnswering, setIsAnswering] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  
  const [activeTimestamp, setActiveTimestamp] = useState<Timestamp | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (viewState.mode === 'player' && videoRef.current) {
      videoRef.current.currentTime = viewState.startTime;
      videoRef.current.play().catch(console.error);
    }
  }, [viewState]);

  const handleFileUpload = async (file: File) => {
    if (!file.type.startsWith('video/')) {
      setError('Invalid file type. Please upload a video file.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      setLoadingMessage("Extracting and chunking audio...");
      const audioChunks = await chunkVideo(file, 120, 5); // 2-min chunks, 5s overlap
      
      let finalTranscript: Timestamp[] = [];

      for (let i = 0; i < audioChunks.length; i++) {
        const chunk = audioChunks[i];
        setLoadingMessage(`Transcribing chunk ${i + 1} of ${audioChunks.length}...`);

        const audioBase64 = await blobToBase64(chunk.blob);
        const chunkTranscript = await transcribeAudioChunk(audioBase64, chunk.blob.type);

        // Offset the timestamps of the current chunk
        const offsetTranscript = chunkTranscript.map(ts => ({
            ...ts,
            start: ts.start + chunk.startTime,
            end: ts.end + chunk.startTime,
        }));

        if (finalTranscript.length === 0) {
            finalTranscript.push(...offsetTranscript);
        } else {
            // Stitching logic to avoid duplicates from overlap
            const lastFinalTimestamp = finalTranscript[finalTranscript.length - 1];
            
            const firstNewIndex = offsetTranscript.findIndex(ts => ts.start >= lastFinalTimestamp.end);

            if (firstNewIndex !== -1) {
                finalTranscript.push(...offsetTranscript.slice(firstNewIndex));
            }
        }
      }
      
      const newVideo: ProcessedVideo = {
        id: crypto.randomUUID(),
        name: file.name,
        src: URL.createObjectURL(file),
        transcript: finalTranscript,
      };

      setProcessedVideos(prev => [...prev, newVideo]);
    } catch (err) {
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
      setError(`Failed to process video. ${errorMessage}`);
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  const handleSendMessage = async (message: string) => {
    if (processedVideos.length === 0) {
        setError("Please upload at least one video before asking questions.");
        return;
    }

    const newUserMessage: ChatMessage = { role: 'user', content: message };
    setChatMessages(prev => [...prev, newUserMessage]);
    setIsAnswering(true);
    setError(null);

    try {
        const response = await answerFromContext(message, processedVideos);
        const newModelMessage: ChatMessage = { 
            role: 'model', 
            content: response.answer, 
            sources: response.sources 
        };
        setChatMessages(prev => [...prev, newModelMessage]);
    } catch (err) {
        console.error(err);
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
        setError(`Failed to get an answer. ${errorMessage}`);
        // Remove the user message if the API call fails
        setChatMessages(prev => prev.slice(0, -1));
    } finally {
        setIsAnswering(false);
    }
  };

  const handleSourceClick = (source: Source) => {
    const video = processedVideos.find(v => v.id === source.videoId);
    if (video) {
        const targetTimestamp = video.transcript.find(
            ts => ts.start === source.start && ts.end === source.end && ts.text === source.text
        );
        setActiveTimestamp(targetTimestamp || null);
        setViewState({ mode: 'player', video, startTime: source.start });
    }
  };

  const handleTimeUpdate = useCallback(() => {
    if (viewState.mode !== 'player' || !videoRef.current) return;
    const currentTime = videoRef.current.currentTime;
    const currentTimestamp = viewState.video.transcript.find(
      (ts) => currentTime >= ts.start && currentTime < ts.end
    );
    if (currentTimestamp && currentTimestamp.text !== activeTimestamp?.text) {
      setActiveTimestamp(currentTimestamp);
    }
  }, [viewState, activeTimestamp]);


  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 flex flex-col font-sans">
      <header className="bg-gray-800/50 backdrop-blur-sm p-4 shadow-lg flex items-center border-b border-gray-700 z-20">
        <svg className="w-8 h-8 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
        <h1 className="text-xl font-bold text-white ml-3">Video RAG Chat</h1>
      </header>

      <main className="flex-grow flex overflow-hidden">
        <aside className="w-1/3 max-w-sm bg-gray-800/30 p-4 border-r border-gray-700 flex flex-col space-y-4 overflow-y-auto">
            <VideoGallery videos={processedVideos}>
                {isLoading ? <Loader message={loadingMessage} /> : <FileUpload onFileUpload={handleFileUpload} />}
            </VideoGallery>
        </aside>

        <div className="flex-1 flex flex-col p-4 md:p-6 bg-gray-900/50 relative">
            {error && <div className="absolute top-4 right-4 z-50"><ErrorMessage message={error} onClear={() => setError(null)} /></div>}
            
            {viewState.mode === 'chat' ? (
                <ChatInterface 
                    messages={chatMessages}
                    isAnswering={isAnswering}
                    onSendMessage={handleSendMessage}
                    onSourceClick={handleSourceClick}
                />
            ) : (
                <div className="w-full h-full flex flex-col gap-4">
                    <button 
                        onClick={() => setViewState({ mode: 'chat' })}
                        className="bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-2 px-4 rounded-lg transition-colors duration-300 flex items-center space-x-2 self-start flex-shrink-0"
                    >
                       <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                       <span>Back to Chat</span>
                    </button>
                    <div className="flex-grow flex flex-col lg:flex-row gap-6 overflow-hidden">
                        <div className="w-full lg:w-3/5 lg:flex-none">
                           <VideoPlayer src={viewState.video.src} videoRef={videoRef} onTimeUpdate={handleTimeUpdate} />
                        </div>
                        <div className="flex-1 overflow-hidden">
                            <TranscriptDisplay 
                                timestamps={viewState.video.transcript}
                                videoName={viewState.video.name}
                                onTimestampClick={(time) => videoRef.current && (videoRef.current.currentTime = time)}
                                activeTimestamp={activeTimestamp}
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
      </main>
    </div>
  );
};

export default App;
