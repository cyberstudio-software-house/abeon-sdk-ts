type Problem = {
    problem?: { title?: string; detail?: string | null; errors?: Record<string, string[]> };
};

export const problemOf = (err: unknown) => (err as Problem | null | undefined)?.problem;

export const fieldErrorsOf = (err: unknown): Record<string, string> =>
    Object.fromEntries(
        Object.entries(problemOf(err)?.errors ?? {})
            .filter(([, messages]) => messages.length > 0)
            .map(([field, messages]) => [field, messages[0] as string]),
    );
