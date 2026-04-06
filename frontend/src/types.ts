export interface Source {
  filename: string;
  excerpt: string;
  similarity: number;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
}

export interface QueryResponse {
  answer: string;
  sources: Source[];
}
