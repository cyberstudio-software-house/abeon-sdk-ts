type Problem = { problem?: { title?: string; detail?: string } };

export const problemOf = (err: unknown) => (err as Problem | null | undefined)?.problem;
