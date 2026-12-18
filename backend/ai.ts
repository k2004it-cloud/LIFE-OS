import { LifeState } from './supabase';

export function getLifeOsAnswer(state: LifeState, message: string): string {
  const tasks = state.tasks as Array<{ title: string; completed: boolean; priority?: string }>;
  const incomplete = tasks.filter((task) => !task.completed);
  const highPriority = incomplete.filter((task) => task.priority === 'High');
  const habits = state.habits as Array<{ name: string; percentage: number }>;
  const weakest = [...habits].sort((a, b) => a.percentage - b.percentage)[0];
  const profile = state.profile;
  const personalGoal = typeof profile?.primaryGoal === 'string' ? profile.primaryGoal.trim() : '';
  const lowerMessage = message.toLowerCase();

  if (lowerMessage.includes('task') || lowerMessage.includes('plan') || lowerMessage.includes('today')) {
    return highPriority.length
      ? `Start with "${highPriority[0].title}". Then complete one of the ${incomplete.length} remaining tasks. Keep the first focus block to 45 minutes and leave 10 minutes for review.`
      : `You have ${incomplete.length} incomplete tasks. Choose the smallest next step, complete it, and use the momentum to continue.`;
  }
  if (lowerMessage.includes('habit') || lowerMessage.includes('streak')) {
    return weakest
      ? `Your lowest-progress habit is ${weakest.name} at ${weakest.percentage}%. Make it smaller today: set a 5-minute minimum and track it immediately after your strongest existing routine.`
      : 'Add a habit with a small, repeatable daily target so you can build consistency.';
  }
  if (lowerMessage.includes('finance') || lowerMessage.includes('budget') || lowerMessage.includes('saving')) {
    const finance = state.finance as { currency: string; income: string; expenses: string; savings: string };
    return `Your recorded income is ${finance.currency} ${finance.income}, expenses are ${finance.currency} ${finance.expenses}, and savings are ${finance.currency} ${finance.savings}. Review one discretionary expense today and assign it to a savings goal.`;
  }
  const goalContext = personalGoal ? ` Your stated main goal is "${personalGoal}".` : '';
  return `Here is a useful LifeOS check-in: ${highPriority.length} high-priority tasks remain, ${incomplete.length} tasks are incomplete, and ${habits.length} habits are being tracked.${goalContext} Ask me for a task plan, habit recommendation, or finance review.`;
}
