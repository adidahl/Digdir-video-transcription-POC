
import React, { useState, useRef, useEffect } from 'react';
import { type ChatMessage, type Source } from '../types';

interface ChatInterfaceProps {
  messages: ChatMessage[];
  isAnswering: boolean;
  onSendMessage: (message: string) => void;
  onSourceClick: (source: Source) => void;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({ messages, isAnswering, onSendMessage, onSourceClick }) => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isAnswering]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isAnswering) {
      onSendMessage(input);
      setInput('');
    }
  };

  return (
    <div className="flex flex-col h-full w-full max-w-4xl mx-auto">
      {/* Message Display Area */}
      <div className="flex-grow overflow-y-auto pr-4 -mr-4 space-y-6 pb-4">
        {messages.map((msg, index) => (
          <div key={index} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div className={`p-4 rounded-2xl max-w-xl ${msg.role === 'user' 
              ? 'bg-cyan-600 text-white rounded-br-none' 
              : 'bg-gray-700 text-gray-200 rounded-bl-none'}`
            }>
              <p className="whitespace-pre-wrap">{msg.content}</p>
              {msg.sources && msg.sources.length > 0 && (
                 <div className="mt-4 border-t border-gray-600 pt-3">
                    <h4 className="text-xs font-bold text-gray-400 mb-2">SOURCES:</h4>
                    <div className="flex flex-col space-y-2">
                        {msg.sources.map((source, sIndex) => (
                            <button 
                                key={sIndex}
                                onClick={() => onSourceClick(source)}
                                className="bg-gray-600/50 hover:bg-gray-500/50 text-left p-2 rounded-lg transition-colors"
                            >
                               <p className="text-xs text-cyan-300 truncate font-mono">
                                  "{source.text}"
                               </p>
                            </button>
                        ))}
                    </div>
                 </div>
              )}
            </div>
          </div>
        ))}
        {isAnswering && (
            <div className="flex items-start">
                <div className="p-4 rounded-2xl max-w-xl bg-gray-700 text-gray-200 rounded-bl-none">
                    <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse"></div>
                        <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
                        <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse" style={{animationDelay: '0.4s'}}></div>
                    </div>
                </div>
            </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <div className="flex-shrink-0 pt-4 border-t border-gray-700">
        <form onSubmit={handleSubmit} className="flex items-center space-x-4">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about the video content..."
            disabled={isAnswering}
            className="w-full bg-gray-700 text-gray-200 placeholder-gray-400 rounded-lg p-3 border border-transparent focus:outline-none focus:ring-2 focus:ring-cyan-500 transition"
          />
          <button
            type="submit"
            disabled={isAnswering || !input.trim()}
            className="bg-cyan-600 text-white rounded-lg p-3 disabled:bg-gray-600 disabled:cursor-not-allowed hover:bg-cyan-700 transition-colors"
            aria-label="Send message"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
              <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
            </svg>
          </button>
        </form>
      </div>
    </div>
  );
};
