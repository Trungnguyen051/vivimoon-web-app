import { describe, it, expect } from 'vitest';
import QuizPage from './page';

describe('Quiz page', () => {
  it('reads a repeated answers param as its first value', async () => {
    const page = await QuizPage({
      params: Promise.resolve({ locale: 'vi' }),
      searchParams: Promise.resolve({ answers: ['a,b', 'c'] }),
    });
    // PageTransition › PageContainer › QuizFlow (#338).
    expect(page.props.children.props.children.props.initialAnswers).toEqual(['a', 'b']);
  });
});
