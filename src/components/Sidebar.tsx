import React from 'react';
import { User, TimetableSlot, AppSettings } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Sparkles, Settings, LogOut, User as UserIcon, BarChart3, Moon, Sun, Layout } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface SidebarProps {
  user: User | null;
  slots: TimetableSlot[];
  settings: AppSettings;
  suggestions: string;
  onLogout: () => void;
  onUpdateSettings: (settings: Partial<AppSettings>) => void;
  onGetSuggestions: () => void;
  loadingSuggestions: boolean;
}

export default function Sidebar({
  user,
  slots,
  settings,
  suggestions,
  onLogout,
  onUpdateSettings,
  onGetSuggestions,
  loadingSuggestions
}: SidebarProps) {
  
  const categoryData = React.useMemo(() => {
    const data: Record<string, { name: string, value: number, color: string }> = {};
    slots.forEach(slot => {
      const [sh, sm] = slot.startTime.split(':').map(Number);
      const [eh, em] = slot.endTime.split(':').map(Number);
      const duration = (eh * 60 + em) - (sh * 60 + sm);
      
      if (!data[slot.category]) {
        data[slot.category] = { name: slot.category, value: 0, color: slot.color };
      }
      data[slot.category].value += duration / 60; // hours
    });
    return Object.values(data);
  }, [slots]);

  return (
    <div className="w-80 flex flex-col h-full border-l border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 overflow-y-auto custom-scrollbar">
      {/* User Profile */}
      <div className="p-6 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold">
              {user?.username[0].toUpperCase() || '?'}
            </div>
            <div>
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">{user?.username || 'Guest'}</h3>
              <p className="text-xs text-zinc-500">Free Account</p>
            </div>
          </div>
          <button onClick={onLogout} className="p-2 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded-lg text-zinc-500">
            <LogOut size={18} />
          </button>
        </div>
      </div>

      {/* AI Suggestions */}
      <div className="p-6 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center justify-between mb-4">
          <h3 className="flex items-center gap-2 font-semibold text-zinc-900 dark:text-zinc-100">
            <Sparkles size={18} className="text-amber-500" />
            AI Suggestions
          </h3>
          <button 
            onClick={onGetSuggestions}
            disabled={loadingSuggestions}
            className="text-xs text-blue-500 hover:underline disabled:opacity-50"
          >
            {loadingSuggestions ? 'Thinking...' : 'Refresh'}
          </button>
        </div>
        <div className="prose prose-sm dark:prose-invert max-w-none text-zinc-600 dark:text-zinc-400">
          {suggestions ? (
            <ReactMarkdown>{suggestions}</ReactMarkdown>
          ) : (
            <p className="italic text-xs">Click refresh to get AI-powered scheduling tips.</p>
          )}
        </div>
      </div>

      {/* Analytics */}
      <div className="p-6 border-b border-zinc-200 dark:border-zinc-800">
        <h3 className="flex items-center gap-2 font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
          <BarChart3 size={18} className="text-blue-500" />
          Time Distribution
        </h3>
        <div className="h-48 w-full">
          {categoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  innerRadius={40}
                  outerRadius={60}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend verticalAlign="bottom" height={36}/>
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-zinc-500 italic">
              No data to display
            </div>
          )}
        </div>
      </div>

      {/* Settings */}
      <div className="p-6">
        <h3 className="flex items-center gap-2 font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
          <Settings size={18} className="text-zinc-500" />
          Interface
        </h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-zinc-600 dark:text-zinc-400">Appearance</span>
            <button 
              onClick={() => onUpdateSettings({ darkMode: !settings.darkMode })}
              className="p-2 bg-zinc-200 dark:bg-zinc-800 rounded-lg"
            >
              {settings.darkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
          
          <div className="space-y-2">
            <span className="text-sm text-zinc-600 dark:text-zinc-400 block">Block Size</span>
            <div className="flex gap-2">
              {(['small', 'medium', 'large'] as const).map(size => (
                <button
                  key={size}
                  onClick={() => onUpdateSettings({ blockSize: size })}
                  className={cn(
                    "flex-1 py-1 px-2 text-xs rounded-md border transition-colors",
                    settings.blockSize === size 
                      ? "bg-blue-500 border-blue-500 text-white" 
                      : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400"
                  )}
                >
                  {size.charAt(0).toUpperCase() + size.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
