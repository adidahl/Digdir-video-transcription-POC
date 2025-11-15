
export interface Timestamp {
  text: string;
  start: number;
  end: number;
}

export interface ProcessedVideo {
    id: string;
    name: string;
    src: string;
    transcript: Timestamp[];
}

export interface Source {
    videoId: string;
    text: string;
    start: number;
    end: number;
}

export interface ChatMessage {
    role: 'user' | 'model';
    content: string;
    sources?: Source[];
}
