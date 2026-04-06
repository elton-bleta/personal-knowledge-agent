import axios from 'axios';
import type { QueryResponse } from './types';

const api = axios.create({ baseURL: 'http://localhost:3000' });

export async function askQuestion(question: string): Promise<QueryResponse> {
  const { data } = await api.post<QueryResponse>('/query/ask', { question });
  return data;
}

export async function ingestAll(): Promise<{ files: number; chunks: number }> {
  const { data } = await api.post('/ingestion/ingest-all');
  return data;
}