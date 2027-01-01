// Ai đang ở đâu, và đang nói chuyện với ai.
export type Body = { id: string; x: number; z: number; h: number; room: string | null; keeper: boolean; shown: boolean };
export const crowd = new Map<string, Body>();
export const talk = { id: null as string | null, since: 0, line: 0 }; // line: lúc người đó vừa nói câu mới
