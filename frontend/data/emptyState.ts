import type { FinancialData, LifeProfile } from '../types';

export function createEmptyProfile(): LifeProfile {
  return {
    ageRange: '',
    role: '',
    primaryGoal: '',
    biggestChallenge: '',
    dailyRhythm: '',
    supportAreas: [],
    preferredCheckIn: '',
    onboardingComplete: false,
  };
}

export function createEmptyFinance(): FinancialData {
  return {
    currency: 'KSh',
    currentSavings: '0',
    monthGrowth: '',
    income: '0',
    expenses: '0',
    savings: '0',
    chartPoints: [],
    transactions: [],
    budgets: [],
    contributions: [],
  };
}

export function createEmptyWorkspaceState(profile: LifeProfile = createEmptyProfile()) {
  return {
    tasks: [],
    events: [],
    habits: [],
    goals: [],
    finance: createEmptyFinance(),
    profile,
  };
}
