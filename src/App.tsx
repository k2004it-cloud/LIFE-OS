/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { HeroBanner } from './components/HeroBanner';
import { AIAssistantCard } from './components/AIAssistantCard';
import { MetricCards } from './components/MetricCards';
import { CalendarCard } from './components/CalendarCard';
import { TasksCard } from './components/TasksCard';
import { HabitTrackerCard } from './components/HabitTrackerCard';
import { FinancialOverviewCard } from './components/FinancialOverviewCard';
import { GoalsProgressCard } from './components/GoalsProgressCard';
import { PremiumPromoCard } from './components/PremiumPromoCard';
import { SearchModal } from './components/SearchModal';
import { NotificationsModal } from './components/NotificationsModal';
import { ExploreAIModal } from './components/ExploreAIModal';
import { PremiumModal } from './components/PremiumModal';
import { ViewAllModal, ModalType } from './components/ViewAllModal';
import {
  INITIAL_TASKS,
  INITIAL_EVENTS,
  INITIAL_HABITS,
  INITIAL_GOALS,
  INITIAL_FINANCE,
} from './data/mockData';
import { CalendarEvent, Habit, NavItem, Task } from './types';
import { Menu, X } from 'lucide-react';

export default function App() {
  // Navigation
  const [currentTab, setCurrentTab] = useState<NavItem>('Dashboard');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Application Data States
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
  const [events, setEvents] = useState<CalendarEvent[]>(INITIAL_EVENTS);
  const [habits, setHabits] = useState<Habit[]>(INITIAL_HABITS);
  const [goals, setGoals] = useState(INITIAL_GOALS);
  const [finance, setFinance] = useState(INITIAL_FINANCE);

  // Modals & Panels State
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isExploreAIOpen, setIsExploreAIOpen] = useState(false);
  const [isPremiumOpen, setIsPremiumOpen] = useState(false);
  const [viewAllModalType, setViewAllModalType] = useState<ModalType>(null);
  const [notificationCount, setNotificationCount] = useState(3);

  // Interactive Task Handlers
  const handleToggleTask = (taskId: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t))
    );
  };

  const handleAddTask = (newTask: Omit<Task, 'id'>) => {
    const task: Task = {
      ...newTask,
      id: `task-${Date.now()}`,
    };
    setTasks((prev) => [task, ...prev]);
  };

  const handleDeleteTask = (taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  };

  // Interactive Calendar Handlers
  const handleAddEvent = (newEvent: Omit<CalendarEvent, 'id'>) => {
    const event: CalendarEvent = {
      ...newEvent,
      id: `ev-${Date.now()}`,
    };
    setEvents((prev) => [...prev, event]);
  };

  const handleDeleteEvent = (eventId: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== eventId));
  };

  // Interactive Habit Handlers
  const handleUpdateHabitPercentage = (habitId: string, delta: number) => {
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id === habitId) {
          const newPct = Math.max(0, Math.min(100, h.percentage + delta));
          return { ...h, percentage: newPct };
        }
        return h;
      })
    );
  };

  // Handling navigation clicks to switch view or filter
  const handleSelectNavTab = (tab: NavItem) => {
    setCurrentTab(tab);
    setIsMobileSidebarOpen(false);

    // Contextual actions
    if (tab === 'Tasks') {
      setViewAllModalType('tasks');
    } else if (tab === 'Calendar') {
      setViewAllModalType('calendar');
    } else if (tab === 'Habits') {
      setViewAllModalType('habits');
    } else if (tab === 'Finance') {
      setViewAllModalType('finance');
    } else if (tab === 'AI Assistant') {
      setIsExploreAIOpen(true);
    }
  };

  return (
    <div className="min-h-screen bg-[#ebf3fc] flex font-sans antialiased text-slate-800 selection:bg-blue-500 selection:text-white">
      {/* Mobile Sidebar Overlay */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      {/* Sidebar: Fixed on desktop, drawer on mobile */}
      <div
        className={`fixed lg:sticky top-0 h-screen z-50 lg:z-30 transition-transform duration-300 ease-in-out ${
          isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <Sidebar
          currentTab={currentTab}
          onSelectTab={handleSelectNavTab}
          onOpenExploreAI={() => setIsExploreAIOpen(true)}
        />
      </div>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen overflow-x-hidden">
        {/* Mobile Header Bar with Hamburger */}
        <div className="lg:hidden flex items-center justify-between p-4 bg-white/90 border-b border-blue-100 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsMobileSidebarOpen(true)}
              className="p-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-extrabold text-xl text-[#0f1f45]">LifeOS</span>
          </div>
          <button
            onClick={() => setIsPremiumOpen(true)}
            className="text-xs px-3 py-1.5 rounded-full bg-blue-600 text-white font-bold"
          >
            Premium
          </button>
        </div>

        <div className="px-3 sm:px-6 lg:px-8 py-3 lg:py-4 max-w-[1600px] w-full mx-auto space-y-4 lg:space-y-5">
          {/* Top Header */}
          <Header
            userName="Vitalis"
            userRole="Premium User"
            notificationCount={notificationCount}
            onOpenSearch={() => setIsSearchOpen(true)}
            onOpenNotifications={() => setIsNotificationsOpen(true)}
            onOpenProfile={() => setIsPremiumOpen(true)}
          />

          {/* Row 1: Hero Banner + AI Assistant Card */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
            {/* Hero Banner (7 cols on lg, 8 cols on xl) */}
            <div className="lg:col-span-8 flex flex-col">
              <HeroBanner
                userName="Vitalis"
                quote="“A organised mind builds a successful life.”"
              />
            </div>

            {/* AI Life Assistant Card (4 cols) */}
            <div className="lg:col-span-4 flex flex-col">
              <AIAssistantCard
                userName="Vitalis"
                onActionClick={(action) => {
                  if (action === 'Plan my day') {
                    setViewAllModalType('calendar');
                  } else if (action === 'Track spending') {
                    setViewAllModalType('finance');
                  }
                }}
              />
            </div>
          </div>

          {/* Row 2: 4 Vibrant Gradient Metric Cards */}
          <MetricCards
            tasksTodayCount={tasks.length}
            upcomingEventsCount={events.length}
            goalProgressPercent={85}
            monthlySavingsAmount={`KSh ${finance.currentSavings}`}
          />

          {/* Row 3: Calendar, Tasks, Habit Tracker (3 Equal Columns) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5 items-stretch">
            {/* Calendar */}
            <div className="flex flex-col">
              <CalendarCard
                events={events.slice(0, 4)}
                onViewAll={() => setViewAllModalType('calendar')}
                onEventClick={() => setViewAllModalType('calendar')}
              />
            </div>

            {/* Tasks */}
            <div className="flex flex-col">
              <TasksCard
                tasks={tasks.slice(0, 5)}
                onToggleTask={handleToggleTask}
                onViewAll={() => setViewAllModalType('tasks')}
              />
            </div>

            {/* Habit Tracker */}
            <div className="flex flex-col md:col-span-2 lg:col-span-1">
              <HabitTrackerCard
                habits={habits}
                onViewStats={() => setViewAllModalType('habits')}
                onHabitClick={() => setViewAllModalType('habits')}
              />
            </div>
          </div>

          {/* Row 4: Financial Overview, Goals Progress, Upgrade to LifeOS Premium */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5 items-stretch pb-6">
            {/* Financial Overview */}
            <div className="flex flex-col">
              <FinancialOverviewCard
                data={finance}
                onViewDetails={() => setViewAllModalType('finance')}
              />
            </div>

            {/* Goals Progress */}
            <div className="flex flex-col">
              <GoalsProgressCard
                goals={goals}
                onGoalClick={() => setViewAllModalType('tasks')}
              />
            </div>

            {/* Upgrade to LifeOS Premium Banner */}
            <div className="flex flex-col md:col-span-2 lg:col-span-1">
              <PremiumPromoCard onGoPremium={() => setIsPremiumOpen(true)} />
            </div>
          </div>
        </div>
      </div>

      {/* Modals & Dialogs */}
      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        tasks={tasks}
        events={events}
        habits={habits}
        goals={goals}
        onSelectResult={(type) => {
          if (type === 'task') setViewAllModalType('tasks');
          if (type === 'event') setViewAllModalType('calendar');
          if (type === 'habit') setViewAllModalType('habits');
          if (type === 'goal') setViewAllModalType('tasks');
        }}
      />

      <NotificationsModal
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        onClearAll={() => setNotificationCount(0)}
      />

      <ExploreAIModal
        isOpen={isExploreAIOpen}
        onClose={() => setIsExploreAIOpen(false)}
      />

      <PremiumModal
        isOpen={isPremiumOpen}
        onClose={() => setIsPremiumOpen(false)}
      />

      <ViewAllModal
        type={viewAllModalType}
        onClose={() => setViewAllModalType(null)}
        tasks={tasks}
        onToggleTask={handleToggleTask}
        onAddTask={handleAddTask}
        onDeleteTask={handleDeleteTask}
        events={events}
        onAddEvent={handleAddEvent}
        onDeleteEvent={handleDeleteEvent}
        habits={habits}
        onUpdateHabitPercentage={handleUpdateHabitPercentage}
        finance={finance}
      />
    </div>
  );
}
