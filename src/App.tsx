/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { User, TimetableSlot, AppSettings } from './types';
import Auth from './components/Auth';
import Calendar from './components/Calendar';
import Sidebar from './components/Sidebar';
import ImageUpload from './components/ImageUpload';
import SlotModal from './components/SlotModal';
import LinkUser from './components/LinkUser';
import { getSchedulingSuggestions } from './lib/gemini';
import { Plus, Calendar as CalendarIcon, Sparkles, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [slots, setSlots] = useState<TimetableSlot[]>([]);
  const [sharedSlots, setSharedSlots] = useState<(TimetableSlot & { username: string })[]>([]);
  const [settings, setSettings] = useState<AppSettings>({
    darkMode: false,
    themeColor: '#3b82f6',
    blockSize: 'medium'
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<Partial<TimetableSlot> | null>(null);
  const [suggestions, setSuggestions] = useState('');
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());

  const fetchSlots = useCallback(async () => {
    if (!user) return;
    try {
      const [userRes, sharedRes] = await Promise.all([
        fetch(`/api/slots/${user.id}`),
        fetch(`/api/shared-slots/${user.id}`)
      ]);
      const userData = await userRes.json();
      const sharedData = await sharedRes.json();
      setSlots(userData);
      setSharedSlots(sharedData);
    } catch (e) {
      console.error("Failed to fetch slots");
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchSlots();
      setSettings(prev => ({ ...prev, ...user.settings }));
    }
  }, [user, fetchSlots]);

  useEffect(() => {
    if (settings.darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [settings.darkMode]);

  const handleSaveSlot = async (slotData: TimetableSlot) => {
    const method = slotData.id ? 'PUT' : 'POST';
    const url = slotData.id ? `/api/slots/${slotData.id}` : '/api/slots';
    
    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...slotData, userId: user?.id })
      });
      if (res.ok) {
        setIsModalOpen(false);
        setEditingSlot(null);
        fetchSlots();
      }
    } catch (e) {
      console.error("Failed to save slot");
    }
  };

  const handleDeleteSlot = async (id: number) => {
    try {
      const res = await fetch(`/api/slots/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setIsModalOpen(false);
        setEditingSlot(null);
        fetchSlots();
      }
    } catch (e) {
      console.error("Failed to delete slot");
    }
  };

  const handleGetSuggestions = async () => {
    if (!user) return;
    setLoadingSuggestions(true);
    try {
      const text = await getSchedulingSuggestions(slots, sharedSlots, "Optimize my breaks and find common meeting times with linked users.");
      setSuggestions(text);
    } catch (e) {
      console.error("Failed to get suggestions");
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const getWeekRange = () => {
    const d = new Date(selectedDate);
    const day = d.getDay();
    const diff = d.getDate() - day;
    const sunday = new Date(d.setDate(diff));
    const saturday = new Date(sunday);
    saturday.setDate(sunday.getDate() + 6);

    const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
    const yearOptions: Intl.DateTimeFormatOptions = { year: 'numeric' };
    
    if (sunday.getMonth() === saturday.getMonth()) {
      return `${sunday.toLocaleDateString('en-US', { month: 'short' })} ${sunday.getDate()} - ${saturday.getDate()}, ${sunday.getFullYear()}`;
    } else {
      return `${sunday.toLocaleDateString('en-US', options)} - ${saturday.toLocaleDateString('en-US', options)}, ${saturday.getFullYear()}`;
    }
  };

  if (!user) {
    return <Auth onAuthSuccess={setUser} />;
  }

  const allVisibleSlots = [...slots, ...sharedSlots];

  return (
    <div className="flex h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 overflow-hidden font-sans">
      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-16 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex items-center justify-between px-6 shrink-0">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-zinc-100 dark:bg-zinc-800 p-1 rounded-xl">
              <button 
                onClick={() => setSelectedDate(new Date(selectedDate.getTime() - 7 * 24 * 60 * 60 * 1000))}
                className="p-1.5 hover:bg-white dark:hover:bg-zinc-700 rounded-lg transition-colors"
              >
                <ChevronLeft size={18} />
              </button>
              <span className="px-3 text-sm font-medium min-w-[180px] text-center">
                {getWeekRange()}
              </span>
              <button 
                onClick={() => setSelectedDate(new Date(selectedDate.getTime() + 7 * 24 * 60 * 60 * 1000))}
                className="p-1.5 hover:bg-white dark:hover:bg-zinc-700 rounded-lg transition-colors"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={handleGetSuggestions}
              className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-sm font-semibold shadow-lg shadow-amber-500/20 transition-all active:scale-95"
            >
              <Sparkles size={16} />
              AI Optimize
            </button>
            <button 
              onClick={() => { setEditingSlot(null); setIsModalOpen(true); }}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-lg shadow-blue-600/20 transition-all active:scale-95"
            >
              <Plus size={16} />
              New Slot
            </button>
          </div>
        </header>

        {/* Calendar Area */}
        <div className="flex-1 p-6 overflow-hidden flex gap-6">
          <div className="flex-1 flex flex-col gap-6 overflow-hidden">
            <Calendar 
              slots={allVisibleSlots} 
              onSlotClick={(slot) => {
                if (slot.userId === user.id) {
                  setEditingSlot(slot);
                  setIsModalOpen(true);
                }
              }}
              selectedDate={selectedDate}
            />
          </div>
          
          {/* Right Action Panel */}
          <div className="w-80 flex flex-col gap-6 overflow-y-auto custom-scrollbar pr-2">
            <ImageUpload userId={user.id} onProcessed={(newSlots) => {
              // Save all new slots
              Promise.all(newSlots.map(s => fetch('/api/slots', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(s)
              }))).then(fetchSlots);
            }} />
            <LinkUser user={user} />
          </div>
        </div>
      </main>

      {/* Sidebar */}
      <Sidebar 
        user={user}
        slots={slots}
        settings={settings}
        suggestions={suggestions}
        onLogout={() => setUser(null)}
        onUpdateSettings={(newSettings) => setSettings(prev => ({ ...prev, ...newSettings }))}
        onGetSuggestions={handleGetSuggestions}
        loadingSuggestions={loadingSuggestions}
      />

      {/* Modals */}
      <AnimatePresence>
        {isModalOpen && (
          <SlotModal 
            slot={editingSlot}
            onClose={() => { setIsModalOpen(false); setEditingSlot(null); }}
            onSave={handleSaveSlot}
            onDelete={handleDeleteSlot}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

