import { useEffect, useMemo, useState } from 'react';
import type { CSSProperties, ChangeEvent, FormEvent, ReactNode } from 'react';
import { ArrowDown, ArrowUp, Check, ChevronDown, Eye, EyeOff, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react';
import type { DashboardWidgetId, LifeMode, NavItem, PersonalizationSettings, PersonalWorkflow, QuickActionId, WorkflowStep } from '../types';
import { getKenyaDateKey } from '../kenyaTime';
import { createDefaultPersonalization } from '../data/emptyState';

const widgetLabels: Record<DashboardWidgetId, string> = {
  intelligence: 'AI recommendations', overview: 'Daily overview', progress: 'Productivity statistics', tasks: 'Daily tasks', calendar: 'Upcoming calendar', habits: 'Habit tracking', goals: 'Goal progress', finance: 'Financial overview',
  notifications: 'Important reminders', notes: 'Personal notes', deadlines: 'Upcoming deadlines', 'weekly-performance': 'Weekly performance', 'quick-actions': 'Quick actions', 'daily-briefing': 'Daily briefing', recommendations: 'Adaptive suggestions',
};
const actionLabels: Record<QuickActionId, string> = { 'create-task': 'Create task', 'add-event': 'Add event', 'record-expense': 'Record expense', 'create-goal': 'Create goal', 'record-habit': 'Record habit', assistant: 'Open assistant', 'add-note': 'Create a note' };
const moduleOptions: NavItem[] = ['Tasks', 'Calendar', 'Habits', 'Finance', 'Goals', 'AI Assistant', 'Reports', 'Help & Support'];
const stepOptions: Array<{ title: string; destination: NavItem }> = [
  { title: 'Review today’s tasks', destination: 'Tasks' }, { title: 'Review calendar', destination: 'Calendar' },
  { title: 'Check habits', destination: 'Habits' }, { title: 'Review finances', destination: 'Finance' },
  { title: 'Review goals', destination: 'Goals' }, { title: 'Review weekly progress', destination: 'Reports' },
  { title: 'Ask LifeOS Assistant', destination: 'AI Assistant' },
];

interface PersonalizationCenterProps {
  value: PersonalizationSettings;
  onSave: (value: PersonalizationSettings) => void | Promise<void>;
  onExport: () => void;
  onClearOfflineCopy: () => void;
  onDeleteAccount: () => Promise<void>;
  onAiToggle: (enabled: boolean) => void;
  aiEnabled: boolean;
  searchQuery?: string;
  settingsCategory?: string;
  onDirtyChange?: (dirty: boolean) => void;
}

function makeId(prefix: string) { return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`; }

export function PersonalizationCenter({ value, onSave, onExport, onClearOfflineCopy, onDeleteAccount, onAiToggle, aiEnabled, searchQuery = '', settingsCategory, onDirtyChange }: PersonalizationCenterProps) {
  const [draft, setDraft] = useState(value);
  const [layoutName, setLayoutName] = useState('');
  const [modeName, setModeName] = useState('');
  const [workflowName, setWorkflowName] = useState('');
  const [workflowTemplate, setWorkflowTemplate] = useState('morning');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [savedMessage, setSavedMessage] = useState('');
  const [saveBusy, setSaveBusy] = useState(false);
  const [draggedWidget, setDraggedWidget] = useState<DashboardWidgetId | null>(null);
  const isDirty = JSON.stringify(draft) !== JSON.stringify(value);

  useEffect(() => setDraft(value), [value]);
  useEffect(() => onDirtyChange?.(isDirty), [isDirty, onDirtyChange]);

  const activeMode = draft.modes.find((mode) => mode.id === draft.activeModeId) ?? draft.modes[0];
  const activeLayout = draft.layouts.find((layout) => layout.id === (activeMode?.layoutId ?? draft.activeLayoutId)) ?? draft.layouts[0];
  const widgetPreferences = activeLayout?.widgets ?? [];
  const orderedWidgets = [...widgetPreferences].sort((a, b) => Number(b.visible) - Number(a.visible) || widgetPreferences.indexOf(a) - widgetPreferences.indexOf(b));

  const updateLayout = (transform: (widgets: typeof widgetPreferences) => typeof widgetPreferences) => {
    if (!activeLayout) return;
    setDraft((previous) => ({
      ...previous,
      layouts: previous.layouts.map((layout) => layout.id === activeLayout.id ? { ...layout, widgets: transform(layout.widgets) } : layout),
    }));
  };

  const updateActiveMode = (transform: (mode: LifeMode) => LifeMode) => {
    if (!activeMode) return;
    setDraft((previous) => ({ ...previous, modes: previous.modes.map((mode) => mode.id === activeMode.id ? transform(mode) : mode) }));
  };

  const selectMode = (id: string) => {
    const mode = draft.modes.find((item) => item.id === id);
    if (!mode) return;
    setDraft((previous) => ({ ...previous, activeModeId: id, activeLayoutId: mode.layoutId }));
  };

  const createLayout = (event: FormEvent) => {
    event.preventDefault();
    const name = layoutName.trim();
    if (!name || !activeLayout || draft.layouts.length >= 30) return;
    const id = makeId('layout');
    setDraft((previous) => ({
      ...previous,
      layouts: [...previous.layouts, { ...activeLayout, id, name, widgets: activeLayout.widgets.map((widget) => ({ ...widget })) }],
      activeLayoutId: id,
      modes: previous.modes.map((mode) => mode.id === previous.activeModeId ? { ...mode, layoutId: id } : mode),
    }));
    setLayoutName('');
  };

  const createMode = (event: FormEvent) => {
    event.preventDefault();
    const name = modeName.trim();
    if (!name || !activeLayout || draft.modes.length >= 20) return;
    const id = makeId('mode');
    const layoutId = makeId('layout');
    setDraft((previous) => ({
      ...previous,
      layouts: [...previous.layouts, { ...activeLayout, id: layoutId, name: `${name} dashboard`, widgets: activeLayout.widgets.map((widget) => ({ ...widget })) }],
      modes: [...previous.modes, { ...activeMode, id, name, layoutId, visibleModules: [...activeMode.visibleModules], quickActions: [...activeMode.quickActions] }],
      activeModeId: id,
      activeLayoutId: layoutId,
    }));
    setModeName('');
  };

  const addWorkflow = (event: FormEvent) => {
    event.preventDefault();
    const name = workflowName.trim();
    if (!name || draft.workflows.length >= 30) return;
    const templateSteps = workflowTemplate === 'weekly'
      ? [stepOptions[0], stepOptions[5], stepOptions[3], stepOptions[4]]
      : workflowTemplate === 'finance'
        ? [stepOptions[3], stepOptions[4]]
        : workflowTemplate === 'study'
          ? [stepOptions[0], stepOptions[1], stepOptions[2]]
          : [stepOptions[1], stepOptions[0], stepOptions[4], stepOptions[6]];
    const workflow: PersonalWorkflow = {
      id: makeId('workflow'), name, description: '', schedule: 'manual', scheduledTime: '08:00', scheduledDay: 1,
      enabled: false, completedDates: [], completedStepIds: [], steps: templateSteps.map((step) => ({ ...step, id: makeId('step') })),
    };
    setDraft((previous) => ({ ...previous, workflows: [...previous.workflows, workflow] }));
    setWorkflowName('');
  };

  const updateWorkflow = (workflowId: string, transform: (workflow: PersonalWorkflow) => PersonalWorkflow) => {
    setDraft((previous) => ({ ...previous, workflows: previous.workflows.map((workflow) => workflow.id === workflowId ? transform(workflow) : workflow) }));
  };

  const acceptSuggestion = (widgetId: DashboardWidgetId) => updateLayout((widgets) => widgets.map((widget) => widget.id === widgetId ? { ...widget, visible: true } : widget));
  const financeSuggestion = (draft.interactionCounts.Finance ?? 0) >= 5 && !widgetPreferences.find((widget) => widget.id === 'finance')?.visible;
  const habitSuggestion = (draft.interactionCounts.Habits ?? 0) >= 5 && !widgetPreferences.find((widget) => widget.id === 'habits')?.visible;
  const suggestions = useMemo(() => [
    ...(financeSuggestion ? [{ id: 'finance-widget', widget: 'finance' as const, title: 'You often visit Finance. Add the money overview to this dashboard?' }] : []),
    ...(habitSuggestion ? [{ id: 'habits-widget', widget: 'habits' as const, title: 'You regularly check Habits. Keep habit tracking on this dashboard?' }] : []),
  ].filter((item) => !draft.dismissedSuggestions.includes(item.id)), [draft.dismissedSuggestions, financeSuggestion, habitSuggestion]);

  const save = async () => {
    if (!isDirty) { setSavedMessage('There are no changes to save.'); return; }
    setSaveBusy(true);
    setSavedMessage('Saving changes…');
    try { await onSave(draft); setSavedMessage('Changes saved to your LifeOS workspace.'); }
    catch (error) { setSavedMessage(error instanceof Error ? error.message : 'LifeOS could not save these changes. Try again.'); }
    finally { setSaveBusy(false); }
  };
  const restoreDefaults = () => {
    if (window.confirm('Restore the default dashboard layouts, life modes, themes, and preferences? Your tasks, events, habits, goals, notes, and workflows will remain.')) {
      const defaults = createDefaultPersonalization();
      setDraft({ ...defaults, workflows: draft.workflows, notes: draft.notes, interactionCounts: draft.interactionCounts });
      setSavedMessage('Defaults restored. Click Save Changes to apply them.');
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmation !== 'DELETE') return;
    setDeleteBusy(true);
    setDeleteError('');
    try { await onDeleteAccount(); }
    catch (error) { setDeleteError(error instanceof Error ? error.message : 'Account deletion failed.'); setDeleteBusy(false); }
  };

  if (!activeLayout || !activeMode) return null;

  return (
    <div className="personalization-center">
      <PanelSection settingsCategory={settingsCategory} title="Life modes" description={`Active: ${activeMode.name}. Modes change your dashboard and navigation; your records stay shared.`} searchQuery={searchQuery} keywords="mode navigation">
        <p className="settings-inline-help">Choose a ready-made mode to start. Make a custom one only if you want a different set of pages.</p>
        <div className="mode-selector" role="group" aria-label="Choose a life mode">
          {draft.modes.map((mode) => <button type="button" key={mode.id} className={mode.id === activeMode.id ? 'selected' : ''} onClick={() => selectMode(mode.id)} aria-pressed={mode.id === activeMode.id}>{mode.name}</button>)}
        </div>
        <form className="inline-create-row" onSubmit={createMode}><label className="sr-only" htmlFor="new-mode-name">New custom mode name</label><input id="new-mode-name" value={modeName} maxLength={50} onChange={(event) => setModeName(event.target.value)} placeholder="Optional: e.g. Work week" /><button type="submit" disabled={!modeName.trim()}><Plus size={15} /> Add mode</button></form>
        <div className="preference-check-grid">
          {moduleOptions.map((module) => <label key={module}><input type="checkbox" checked={activeMode.visibleModules.includes(module)} onChange={(event) => updateActiveMode((mode) => { const visibleModules: NavItem[] = event.target.checked ? [...new Set<NavItem>([...mode.visibleModules, module, 'Dashboard'])] : mode.visibleModules.filter((item) => item !== module); return { ...mode, visibleModules }; })} />{module}</label>)}
        </div>
      </PanelSection>

      <PanelSection settingsCategory={settingsCategory} title="Dashboard layouts" description={`Active: ${activeLayout.name}. Reorder widgets or change their size and visibility.`} searchQuery={searchQuery} keywords="widget dashboard layout">
        <p className="settings-inline-help">Your current layout is ready to use. Hide a card with the eye button, or use the arrows to change its order. Save when you are done.</p>
        <div className="layout-toolbar"><label>Active layout<select value={activeLayout.id} onChange={(event) => {
          const layout = draft.layouts.find((item) => item.id === event.target.value);
          if (layout) setDraft((previous) => ({ ...previous, activeLayoutId: layout.id, modes: previous.modes.map((mode) => mode.id === activeMode.id ? { ...mode, layoutId: layout.id } : mode) }));
        }}>{draft.layouts.map((layout) => <option value={layout.id} key={layout.id}>{layout.name}</option>)}</select></label><label>Layout name<input value={activeLayout.name} maxLength={50} onChange={(event) => setDraft((previous) => ({ ...previous, layouts: previous.layouts.map((layout) => layout.id === activeLayout.id ? { ...layout, name: event.target.value } : layout) }))} /></label></div>
        <form className="inline-create-row" onSubmit={createLayout}><label className="sr-only" htmlFor="new-layout-name">New layout name</label><input id="new-layout-name" value={layoutName} maxLength={50} onChange={(event) => setLayoutName(event.target.value)} placeholder="Optional: e.g. Study dashboard" /><button type="submit" disabled={!layoutName.trim() || draft.layouts.length >= 30}><Plus size={15} /> Duplicate current layout</button></form>
        <div className="layout-widget-list" onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
          event.preventDefault();
          const destination = event.target instanceof HTMLElement ? event.target.closest<HTMLElement>('[data-widget-id]')?.dataset.widgetId as DashboardWidgetId | undefined : undefined;
          if (draggedWidget && destination && draggedWidget !== destination) updateLayout((widgets) => { const items = [...widgets]; const from = items.findIndex((item) => item.id === draggedWidget); const to = items.findIndex((item) => item.id === destination); const [moved] = items.splice(from, 1); items.splice(to, 0, moved); return items; });
          setDraggedWidget(null);
        }}>
          {orderedWidgets.map((widget) => {
            const originalIndex = widgetPreferences.findIndex((item) => item.id === widget.id);
            return <div className="layout-widget-row" data-widget-id={widget.id} key={widget.id} draggable onDragStart={() => setDraggedWidget(widget.id)} onDragEnd={() => setDraggedWidget(null)}>
              <span className="widget-drag-grip" aria-hidden="true">⠿</span><strong>{widgetLabels[widget.id]}</strong>
              <label className="widget-size-label">Size<select aria-label={`${widgetLabels[widget.id]} size`} value={widget.size} onChange={(event) => updateLayout((items) => items.map((item) => item.id === widget.id ? { ...item, size: event.target.value as typeof widget.size } : item))}><option value="small">Small</option><option value="medium">Medium</option><option value="large">Large</option><option value="wide">Full width</option></select></label>
              <button type="button" className="widget-visibility-button" aria-label={`${widget.visible ? 'Hide' : 'Show'} ${widgetLabels[widget.id]}`} onClick={() => updateLayout((items) => items.map((item) => item.id === widget.id ? { ...item, visible: !item.visible } : item))}>{widget.visible ? <Eye size={17} /> : <EyeOff size={17} />}</button>
              <button type="button" aria-label={`Move ${widgetLabels[widget.id]} up`} disabled={originalIndex === 0} onClick={() => updateLayout((items) => { const next = [...items]; [next[originalIndex - 1], next[originalIndex]] = [next[originalIndex], next[originalIndex - 1]]; return next; })}><ArrowUp size={16} /></button>
              <button type="button" aria-label={`Move ${widgetLabels[widget.id]} down`} disabled={originalIndex === widgetPreferences.length - 1} onClick={() => updateLayout((items) => { const next = [...items]; [next[originalIndex + 1], next[originalIndex]] = [next[originalIndex], next[originalIndex + 1]]; return next; })}><ArrowDown size={16} /></button>
            </div>;
          })}
        </div>
      </PanelSection>

      <PanelSection settingsCategory={settingsCategory} title="Quick actions" description={`Active: ${activeMode.quickActions.map((id) => actionLabels[id]).slice(0, 3).join(', ') || 'none'}. Choose and order dashboard shortcuts.`} searchQuery={searchQuery} keywords="shortcut actions">
        <p className="settings-inline-help">Keep the actions you use often. Add or remove shortcuts here; they appear on your dashboard.</p>
        <div className="layout-widget-list">{activeMode.quickActions.map((id, index) => <div className="layout-widget-row" key={id}><span className="widget-drag-grip">{index + 1}</span><strong>{actionLabels[id]}</strong><button type="button" aria-label={`Remove ${actionLabels[id]}`} onClick={() => updateActiveMode((mode) => ({ ...mode, quickActions: mode.quickActions.filter((action) => action !== id) }))}><EyeOff size={16} /></button><button type="button" aria-label={`Move ${actionLabels[id]} up`} disabled={index === 0} onClick={() => updateActiveMode((mode) => { const next = [...mode.quickActions]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; return { ...mode, quickActions: next }; })}><ArrowUp size={16} /></button><button type="button" aria-label={`Move ${actionLabels[id]} down`} disabled={index === activeMode.quickActions.length - 1} onClick={() => updateActiveMode((mode) => { const next = [...mode.quickActions]; [next[index + 1], next[index]] = [next[index], next[index + 1]]; return { ...mode, quickActions: next }; })}><ArrowDown size={16} /></button></div>)}</div>
        <div className="preference-check-grid">{(Object.keys(actionLabels) as QuickActionId[]).filter((id) => !activeMode.quickActions.includes(id)).map((id) => <button type="button" className="add-preference-chip" key={id} onClick={() => updateActiveMode((mode) => ({ ...mode, quickActions: [...mode.quickActions, id] }))}><Plus size={13} />{actionLabels[id]}</button>)}</div>
      </PanelSection>

      <PanelSection settingsCategory={settingsCategory} title="Theme and display" description={`${draft.theme.mode === 'system' ? 'System default' : draft.theme.mode === 'dark' ? 'Dark theme' : 'Light theme'} · ${draft.theme.density} density · ${draft.theme.textSize} text.`} searchQuery={searchQuery} keywords="appearance theme colour color animation density text size background accessibility contrast reduced motion">
        <p className="settings-inline-help">Try a choice and check the preview below. You can change it back any time.</p>
        <div className="theme-controls-grid">
          <label>Appearance<select value={draft.theme.mode} onChange={(event) => setDraft((previous) => ({ ...previous, theme: { ...previous.theme, mode: event.target.value as typeof previous.theme.mode } }))}><option value="dark">Dark</option><option value="light">Light</option><option value="system">System default</option></select></label>
          <label>Accent colour<input type="color" value={draft.theme.accentColor} onChange={(event) => setDraft((previous) => ({ ...previous, theme: { ...previous.theme, accentColor: event.target.value } }))} /></label>
          <label>Background<select value={draft.theme.background} onChange={(event) => setDraft((previous) => ({ ...previous, theme: { ...previous.theme, background: event.target.value as typeof previous.theme.background } }))}><option value="image">LifeOS artwork</option><option value="gradient">Gradient</option><option value="plain">Plain colour</option></select></label>
          <label>Interface density<select value={draft.theme.density} onChange={(event) => setDraft((previous) => ({ ...previous, theme: { ...previous.theme, density: event.target.value as typeof previous.theme.density } }))}><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></label>
          <label>Text size<select value={draft.theme.textSize} onChange={(event) => setDraft((previous) => ({ ...previous, theme: { ...previous.theme, textSize: event.target.value as typeof previous.theme.textSize } }))}><option value="normal">Normal</option><option value="large">Large</option></select></label>
          <label className="toggle-preference"><span>Interface animations</span><input type="checkbox" checked={draft.theme.animations} onChange={(event) => setDraft((previous) => ({ ...previous, theme: { ...previous.theme, animations: event.target.checked } }))} /></label>
          <label className="toggle-preference"><span>High contrast</span><input type="checkbox" checked={draft.theme.highContrast} onChange={(event) => setDraft((previous) => ({ ...previous, theme: { ...previous.theme, highContrast: event.target.checked } }))} /></label>
        </div>
        <div className="theme-preview" data-preview-theme={draft.theme.mode} style={{ '--preview-accent': draft.theme.accentColor } as CSSProperties}><span>LifeOS preview</span><strong>Today, at your pace</strong><button type="button">Sample action</button></div>
      </PanelSection>

      <PanelSection settingsCategory={settingsCategory} title="General and planning preferences" description={`${draft.general.timeZone} · Dates, reminders, and calendar planning preferences.`} searchQuery={searchQuery} keywords="timezone time zone date format week start reminder calendar">
        <p className="settings-inline-help">These choices control how dates and times appear. The defaults are suitable for East Africa; change only what does not fit your day.</p>
        <div className="theme-controls-grid">
          <label>Workspace time zone<select value={draft.general.timeZone} onChange={(event) => setDraft((previous) => ({ ...previous, general: { ...previous.general, timeZone: event.target.value } }))}>{[['Africa/Nairobi', 'East Africa (Nairobi)'], ['UTC', 'UTC'], ['Europe/London', 'London'], ['America/New_York', 'New York'], ['Asia/Kolkata', 'Kolkata']].map(([zone, name]) => <option value={zone} key={zone}>{name}</option>)}</select></label>
          <label>Date format<select value={draft.general.dateFormat} onChange={(event) => setDraft((previous) => ({ ...previous, general: { ...previous.general, dateFormat: event.target.value as typeof previous.general.dateFormat } }))}><option value="en-KE">19 Dec 2026</option><option value="en-US">Dec 19, 2026</option><option value="iso">2026-12-19</option></select></label>
          <label>Time format<select value={draft.general.timeFormat} onChange={(event) => setDraft((previous) => ({ ...previous, general: { ...previous.general, timeFormat: event.target.value as typeof previous.general.timeFormat } }))}><option value="24h">24 hour</option><option value="12h">12 hour</option></select></label>
          <label>First day of week<select value={draft.general.firstDayOfWeek} onChange={(event) => setDraft((previous) => ({ ...previous, general: { ...previous.general, firstDayOfWeek: Number(event.target.value) } }))}><option value={1}>Monday</option><option value={0}>Sunday</option><option value={6}>Saturday</option></select></label>
          <label>Landing page<select value={draft.general.landingPage} onChange={(event) => setDraft((previous) => ({ ...previous, general: { ...previous.general, landingPage: event.target.value as NavItem } }))}>{['Dashboard', ...moduleOptions, 'Settings'].map((item) => <option value={item} key={item}>{item}</option>)}</select></label>
          <label>Navigation<select value={draft.general.navigationStyle} onChange={(event) => setDraft((previous) => ({ ...previous, general: { ...previous.general, navigationStyle: event.target.value as typeof previous.general.navigationStyle } }))}><option value="expanded">Expanded sidebar</option><option value="compact">Compact sidebar</option></select></label>
          <label>Default calendar view<select value={draft.general.defaultCalendarView} onChange={(event) => setDraft((previous) => ({ ...previous, general: { ...previous.general, defaultCalendarView: event.target.value as typeof previous.general.defaultCalendarView } }))}><option value="month">Month</option><option value="week">Week</option><option value="day">Day</option></select></label>
          <label>Default event length<select value={draft.general.defaultEventDuration} onChange={(event) => setDraft((previous) => ({ ...previous, general: { ...previous.general, defaultEventDuration: Number(event.target.value) } }))}><option value={30}>30 minutes</option><option value={45}>45 minutes</option><option value={60}>1 hour</option><option value={90}>1.5 hours</option><option value={120}>2 hours</option></select></label>
          <label>Working day starts<input type="time" value={draft.general.workingStart} onChange={(event) => setDraft((previous) => ({ ...previous, general: { ...previous.general, workingStart: event.target.value } }))} /></label>
          <label>Working day ends<input type="time" value={draft.general.workingEnd} onChange={(event) => setDraft((previous) => ({ ...previous, general: { ...previous.general, workingEnd: event.target.value } }))} /></label>
        </div>
        <div className="preference-check-grid">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, index) => <label key={day}><input type="checkbox" checked={draft.general.workingDays.includes((index + 1) % 7)} onChange={(event) => setDraft((previous) => ({ ...previous, general: { ...previous.general, workingDays: event.target.checked ? [...new Set([...previous.general.workingDays, (index + 1) % 7])] : previous.general.workingDays.filter((item) => item !== (index + 1) % 7) } }))} />{day}</label>)}</div>
      </PanelSection>

      <PanelSection settingsCategory={settingsCategory} title="Productivity preferences" description={`${draft.general.dailyTaskLimit} tasks per day · ${draft.general.focusMinutes} minute focus · ${draft.general.breakMinutes} minute break.`} searchQuery={searchQuery} keywords="focus planning limits workload breaks">
        <div className="theme-controls-grid">
          <label>Daily task target<input type="number" min={1} max={50} value={draft.general.dailyTaskLimit} onChange={(event) => setDraft((previous) => ({ ...previous, general: { ...previous.general, dailyTaskLimit: Math.min(50, Math.max(1, Number(event.target.value) || 1)) } }))} /></label>
          <label>Reminder interval<select value={draft.general.reminderIntervalMinutes} onChange={(event) => setDraft((previous) => ({ ...previous, general: { ...previous.general, reminderIntervalMinutes: Number(event.target.value) } }))}>{[5, 10, 15, 30, 60].map((minutes) => <option key={minutes} value={minutes}>{minutes} minutes</option>)}</select></label>
          <label>Focus period (minutes)<input type="number" min={10} max={120} value={draft.general.focusMinutes} onChange={(event) => setDraft((previous) => ({ ...previous, general: { ...previous.general, focusMinutes: Math.min(120, Math.max(10, Number(event.target.value) || 10)) } }))} /></label>
          <label>Break period (minutes)<input type="number" min={1} max={60} value={draft.general.breakMinutes} onChange={(event) => setDraft((previous) => ({ ...previous, general: { ...previous.general, breakMinutes: Math.min(60, Math.max(1, Number(event.target.value) || 1)) } }))} /></label>
          <label>Task ordering<select value={draft.general.priorityManagement} onChange={(event) => setDraft((previous) => ({ ...previous, general: { ...previous.general, priorityManagement: event.target.value as typeof previous.general.priorityManagement } }))}><option value="manual">My chosen order</option><option value="deadline-first">Deadlines first</option><option value="priority-first">Priority first</option></select></label>
          <label>Weekly planning day<select value={draft.general.weeklyPlanningDay} onChange={(event) => setDraft((previous) => ({ ...previous, general: { ...previous.general, weeklyPlanningDay: Number(event.target.value) } }))}>{['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((day, index) => <option value={index} key={day}>{day}</option>)}</select></label>
        </div>
      </PanelSection>

      <PanelSection settingsCategory={settingsCategory} title="Adaptive suggestions" description="Suggestions appear after repeated module use. LifeOS will not rearrange your dashboard without approval." searchQuery={searchQuery} keywords="ai recommendation intelligence">
        {suggestions.length ? suggestions.map((suggestion) => <div className="adaptive-suggestion" key={suggestion.id}><p>{suggestion.title}</p><button type="button" onClick={() => { acceptSuggestion(suggestion.widget); setDraft((previous) => ({ ...previous, dismissedSuggestions: [...previous.dismissedSuggestions, suggestion.id] })); }}>Add widget</button><button type="button" onClick={() => setDraft((previous) => ({ ...previous, dismissedSuggestions: [...previous.dismissedSuggestions, suggestion.id] }))}>Dismiss</button></div>) : <p className="personalization-empty">No suggestions yet. Use a module several times and LifeOS may suggest a matching dashboard widget.</p>}
        <p className="privacy-note">AI assistant: <strong>{aiEnabled ? 'enabled' : 'disabled'}</strong>. Relevant workspace context is used only when you start a conversation.</p><label className="toggle-preference"><span>Allow AI assistant personalisation</span><input type="checkbox" checked={aiEnabled} onChange={(event) => onAiToggle(event.target.checked)} /></label>
      </PanelSection>

      <PanelSection settingsCategory={settingsCategory} title="Personal workflows" description={`${draft.workflows.length} saved routine${draft.workflows.length === 1 ? '' : 's'}. Scheduled workflows create reminders; they never edit records automatically.`} searchQuery={searchQuery} keywords="routine schedule reminder workflow">
        <p className="settings-inline-help">Pick a template to get started, then give the routine a name such as “Before work”. You can leave the schedule off and run it manually.</p>
        <form className="inline-create-row workflow-create-form" onSubmit={addWorkflow}><label className="sr-only" htmlFor="workflow-template">Choose a workflow template</label><select id="workflow-template" value={workflowTemplate} onChange={(event) => setWorkflowTemplate(event.target.value)}><option value="morning">Morning routine</option><option value="weekly">Weekly planning</option><option value="finance">Finance review</option><option value="study">Study routine</option><option value="custom">Custom steps</option></select><label className="sr-only" htmlFor="workflow-name">Workflow name</label><input id="workflow-name" value={workflowName} maxLength={60} onChange={(event) => setWorkflowName(event.target.value)} placeholder="Optional: e.g. Before work" /><button type="submit" disabled={!workflowName.trim()}><Plus size={15} /> Create workflow</button></form>
        {draft.workflows.length ? <div className="workflow-list">{draft.workflows.map((workflow) => <WorkflowEditor key={workflow.id} workflow={workflow} update={(transform) => updateWorkflow(workflow.id, transform)} remove={() => setDraft((previous) => ({ ...previous, workflows: previous.workflows.filter((item) => item.id !== workflow.id) }))} onNavigate={(destination) => window.dispatchEvent(new CustomEvent('lifeos:navigate', { detail: destination }))} />)}</div> : <p className="personalization-empty">No workflows yet. Choose a template to create a routine.</p>}
      </PanelSection>

      <PanelSection settingsCategory={settingsCategory} id="privacy-settings" title="Privacy and your account" description="Export your records, manage this device’s offline copy, or review account actions." searchQuery={searchQuery} keywords="privacy account export offline copy delete data storage">
        <p className="privacy-note">LifeOS syncs workspace data to your signed-in account when online and keeps a local IndexedDB copy for offline use. No backup is reported as complete unless a backup service confirms it.</p>
        <div className="privacy-actions"><button type="button" onClick={onExport}>Download account data export</button><button type="button" onClick={onClearOfflineCopy}>Clear this device’s offline copy</button>{settingsCategory !== 'Data & Backup' && <button type="button" className="delete-account-button" onClick={() => { setDeleteOpen(true); setDeleteConfirmation(''); setDeleteError(''); }}>Delete account and data</button>}</div>
        {settingsCategory === 'Data & Backup' && <p className="privacy-note">Sync status appears in the LifeOS header. Your workspace changes sync to Supabase while online; offline edits remain on this device until the connection returns. Use the export to keep a downloadable copy.</p>}
      </PanelSection>

      <div className="personalization-savebar"><span role="status">{savedMessage || (isDirty ? 'Unsaved changes. Save to apply them to your workspace.' : 'All changes are saved.')}</span><button type="button" onClick={() => { setDraft(value); setSavedMessage('Unsaved changes discarded.'); }} disabled={!isDirty || saveBusy}><X size={15} /> Cancel</button><button type="button" onClick={restoreDefaults} disabled={saveBusy}> <RotateCcw size={15} /> Restore defaults</button><button type="button" className="primary-action" onClick={() => void save()} disabled={!isDirty || saveBusy}><Save size={15} />{saveBusy ? 'Saving…' : settingsCategory ? 'Save Changes' : 'Save personalisation'}</button></div>

      {deleteOpen && <div className="delete-confirm-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && !deleteBusy && setDeleteOpen(false)}><section role="dialog" aria-modal="true" aria-labelledby="delete-account-heading" className="delete-confirm-dialog"><h2 id="delete-account-heading">Delete your LifeOS account?</h2><p>This permanently deletes your account and its saved workspace. Export your data first if you need a copy. This cannot be undone.</p><label>Type DELETE to confirm<input autoFocus value={deleteConfirmation} onChange={(event) => setDeleteConfirmation(event.target.value)} /></label>{deleteError && <p role="alert" className="delete-error">{deleteError}</p>}<div><button type="button" onClick={() => setDeleteOpen(false)} disabled={deleteBusy}>Cancel</button><button type="button" className="delete-account-button" onClick={() => void handleDeleteAccount()} disabled={deleteConfirmation !== 'DELETE' || deleteBusy}>{deleteBusy ? 'Deleting…' : 'Delete account permanently'}</button></div></section></div>}
    </div>
  );
}

function PanelSection({ id, title, description, children, searchQuery = '', keywords = '', settingsCategory }: { id?: string; title: string; description: string; children: ReactNode; searchQuery?: string; keywords?: string; settingsCategory?: string }) {
  const query = searchQuery.trim().toLowerCase();
  const searchable = `${title} ${description} ${keywords}`.toLowerCase();
  const matches = !query || query.split(/\s+/).every((word) => searchable.includes(word));
  const [open, setOpen] = useState(Boolean(settingsCategory) || title === 'Life modes' || title === 'Dashboard layouts');
  const categoryTitles: Record<string, string[]> = {
    'Time & Scheduling': ['General and planning preferences'],
    'Appearance & Display': ['Theme and display'],
    Personalisation: ['Life modes', 'Dashboard layouts', 'Quick actions', 'Productivity preferences', 'Personal workflows'],
    'AI & Intelligence': ['Adaptive suggestions'],
    'Privacy & Security': ['Privacy and your account'],
    'Data & Backup': ['Privacy and your account'],
    Accessibility: ['Theme and display'],
  };
  const categoryVisible = !settingsCategory || Boolean(categoryTitles[settingsCategory]?.includes(title));
  useEffect(() => { if (query && matches) setOpen(true); }, [query, matches]);
  if (!matches || !categoryVisible) return null;
  return <details id={id} className="personalization-section" open={open} onToggle={(event) => setOpen(event.currentTarget.open)}><summary><span><strong>{title}</strong><small>{description}</small></span><ChevronDown size={18} aria-hidden="true" /></summary><div className="personalization-section-content">{children}</div></details>;
}

function WorkflowEditor({ workflow, update, remove, onNavigate }: { workflow: PersonalWorkflow; update: (transform: (workflow: PersonalWorkflow) => PersonalWorkflow) => void; remove: () => void; onNavigate: (destination: NavItem) => void }) {
  const today = getKenyaDateKey();
  const completed = workflow.progressDate === today ? workflow.completedStepIds : [];
  const done = workflow.completedDates.includes(today);
  const addStep = (event: ChangeEvent<HTMLSelectElement>) => {
    const option = stepOptions.find((item) => item.destination === event.target.value);
    if (option) update((value) => ({ ...value, steps: [...value.steps, { ...option, id: makeId('step') }].slice(0, 20) }));
    event.target.value = '';
  };
  const toggleStep = (step: WorkflowStep) => {
    const next = completed.includes(step.id) ? completed.filter((id) => id !== step.id) : [...completed, step.id];
    update((value) => ({ ...value, progressDate: today, completedStepIds: next, completedDates: next.length === value.steps.length ? [...new Set([...value.completedDates, today])].slice(-365) : value.completedDates.filter((date) => date !== today) }));
  };
  return <article className="workflow-card">
    <div className="workflow-card-heading"><label>Workflow name<input value={workflow.name} maxLength={60} onChange={(event) => update((value) => ({ ...value, name: event.target.value }))} /></label><button type="button" aria-label={`Delete ${workflow.name}`} onClick={remove}><Trash2 size={16} /></button></div>
    <label>Description<input value={workflow.description} maxLength={180} placeholder="What does this routine help you do?" onChange={(event) => update((value) => ({ ...value, description: event.target.value }))} /></label>
    <div className="workflow-schedule-row"><label>Schedule<select value={workflow.schedule} onChange={(event) => update((value) => ({ ...value, schedule: event.target.value as PersonalWorkflow['schedule'], enabled: event.target.value === 'manual' ? false : value.enabled }))}><option value="manual">Manual</option><option value="daily">Daily reminder</option><option value="weekly">Weekly reminder</option></select></label>{workflow.schedule !== 'manual' && <><label>Time<input type="time" value={workflow.scheduledTime} onChange={(event) => update((value) => ({ ...value, scheduledTime: event.target.value }))} /></label>{workflow.schedule === 'weekly' && <label>Day<select value={workflow.scheduledDay} onChange={(event) => update((value) => ({ ...value, scheduledDay: Number(event.target.value) }))}>{['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((day, index) => <option value={index} key={day}>{day}</option>)}</select></label>}<label className="toggle-preference"><span>Enabled</span><input type="checkbox" checked={workflow.enabled} onChange={(event) => update((value) => ({ ...value, enabled: event.target.checked }))} /></label></>}</div>
    <ol className="workflow-steps">{workflow.steps.map((step, index) => <li key={step.id}><label><input type="checkbox" checked={completed.includes(step.id) || done} onChange={() => toggleStep(step)} />{step.title}</label><button type="button" aria-label={`Move ${step.title} up`} disabled={index === 0} onClick={() => update((value) => { const steps = [...value.steps]; [steps[index - 1], steps[index]] = [steps[index], steps[index - 1]]; return { ...value, steps }; })}><ArrowUp size={14} /></button><button type="button" aria-label={`Move ${step.title} down`} disabled={index === workflow.steps.length - 1} onClick={() => update((value) => { const steps = [...value.steps]; [steps[index + 1], steps[index]] = [steps[index], steps[index + 1]]; return { ...value, steps }; })}><ArrowDown size={14} /></button><button type="button" onClick={() => onNavigate(step.destination)}>Open {step.destination}</button><button type="button" aria-label={`Remove step ${step.title}`} onClick={() => update((value) => ({ ...value, steps: value.steps.filter((item) => item.id !== step.id), completedStepIds: value.completedStepIds.filter((id) => id !== step.id) }))}><X size={14} /></button></li>)}</ol>
    <div className="workflow-add-step"><label className="sr-only" htmlFor={`add-step-${workflow.id}`}>Add workflow step</label><select id={`add-step-${workflow.id}`} defaultValue="" onChange={addStep}><option value="" disabled>Add a step…</option>{stepOptions.map((step) => <option key={step.destination} value={step.destination}>{step.title}</option>)}</select><span>{done ? 'Completed today' : `${completed.length} of ${workflow.steps.length} done today`}</span></div>
  </article>;
}
