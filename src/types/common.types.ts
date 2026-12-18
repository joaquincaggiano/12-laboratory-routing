export type Doc = {
  id: string;
  title: string;
  date: string; // AAAA-MM-DD
  text: string;
};

export type Hit = {
  id: string;
  title: string;
  text: string;
  score: number;
};

export type Searcher = (question: string, k: number) => Promise<Hit[]>;
