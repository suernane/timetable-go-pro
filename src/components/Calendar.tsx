import React, { useMemo } from 'react';
import { TimetableSlot } from '../types';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface CalendarProps {
  slots: TimetableSlot[];
  onSlotClick: (slot: TimetableSlot) => void;
  selectedDate: Date;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function Calendar({ slots, onSlotClick, selectedDate }: CalendarProps) {
  // Calculate the start of the week (Sunday)
  const weekStart = useMemo(() => {
    const d = new Date(selectedDate);
    const day = d.getDay();
    const diff = d.getDate() - day;
    return new Date(d.setDate(diff));
  }, [selectedDate]);

  // Generate dates for the 7 days of the week
  const weekDates = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      return d;
    });
  }, [weekStart]);

  // Helper to convert HH:mm to minutes from midnight
  const timeToMinutes = (time: string) => {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
  };

  // Process slots for a specific day to handle overlaps
  const getDaySlots = (dayIndex: number, date: Date) => {
    const dateString = date.toISOString().split('T')[0];
    
    const daySlots = slots.filter(s => {
      // If slot has a specific date, it must match exactly
      if (s.date) {
        return s.date === dateString;
      }
      // Otherwise, it's a recurring slot that matches the day of week
      return s.dayOfWeek === dayIndex;
    });
    
    // Sort by start time
    daySlots.sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

    // Simple overlap detection and column assignment
    const columns: TimetableSlot[][] = [];
    
    daySlots.forEach(slot => {
      let placed = false;
      for (let i = 0; i < columns.length; i++) {
        const lastInCol = columns[i][columns[i].length - 1];
        if (timeToMinutes(slot.startTime) >= timeToMinutes(lastInCol.endTime)) {
          columns[i].push(slot);
          placed = true;
          break;
        }
      }
      if (!placed) {
        columns.push([slot]);
      }
    });

    return columns.flatMap((col, colIndex) => 
      col.map(slot => ({
        ...slot,
        colIndex,
        totalCols: columns.length
      }))
    );
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-zinc-900 overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
      {/* Header */}
      <div className="grid grid-cols-[60px_1fr] border-b border-zinc-200 dark:border-zinc-800">
        <div className="p-4 border-r border-zinc-200 dark:border-zinc-800"></div>
        <div className="grid grid-cols-7">
          {weekDates.map((date, i) => (
            <div key={i} className="p-4 text-center border-r border-zinc-200 dark:border-zinc-800 last:border-r-0">
              <div className="flex flex-col items-center">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                  {DAYS[i]}
                </span>
                <span className={cn(
                  "text-lg font-semibold mt-1 w-8 h-8 flex items-center justify-center rounded-full",
                  date.toDateString() === new Date().toDateString() 
                    ? "bg-blue-600 text-white" 
                    : "text-zinc-900 dark:text-zinc-100"
                )}>
                  {date.getDate()}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Grid */}
      <div className="flex-1 overflow-y-auto relative custom-scrollbar">
        <div className="grid grid-cols-[60px_1fr] min-h-[1440px]">
          {/* Time labels */}
          <div className="border-r border-zinc-200 dark:border-zinc-800 relative">
            {HOURS.map(hour => (
              <div key={hour} className="h-[60px] text-[10px] text-zinc-400 dark:text-zinc-500 text-right pr-2 pt-1 font-mono">
                {hour.toString().padStart(2, '0')}:00
              </div>
            ))}
          </div>

          {/* Days columns */}
          <div className="grid grid-cols-7 relative">
            {DAYS.map((_, dayIdx) => (
              <div key={dayIdx} className="relative border-r border-zinc-100 dark:border-zinc-800 last:border-r-0">
                {/* Hour lines */}
                {HOURS.map(hour => (
                  <div key={hour} className="h-[60px] border-b border-zinc-50 dark:border-zinc-800/50" />
                ))}

                {/* Slots */}
                {getDaySlots(dayIdx, weekDates[dayIdx]).map(slot => {
                  const start = timeToMinutes(slot.startTime);
                  const end = timeToMinutes(slot.endTime);
                  const duration = end - start;
                  const top = start; // 1px per minute
                  const height = duration;

                  return (
                    <div
                      key={slot.id || `${slot.title}-${slot.startTime}`}
                      onClick={() => onSlotClick(slot)}
                      className={cn(
                        "absolute rounded-md p-2 text-xs font-medium cursor-pointer transition-all hover:brightness-95 hover:scale-[1.01] shadow-sm border overflow-hidden",
                        slot.type === 'immovable' ? "border-zinc-200 dark:border-zinc-700" : "border-dashed border-zinc-400 dark:border-zinc-500"
                      )}
                      style={{
                        top: `${top}px`,
                        height: `${height}px`,
                        left: `${(slot.colIndex! / slot.totalCols!) * 100}%`,
                        width: `${(1 / slot.totalCols!) * 100}%`,
                        backgroundColor: slot.color + '20', // 12% opacity
                        borderColor: slot.color,
                        color: slot.color,
                        zIndex: 10
                      }}
                    >
                      <div className="flex flex-col h-full">
                        <span className="font-bold truncate">{slot.title}</span>
                        <span className="text-[10px] opacity-80">{slot.startTime} - {slot.endTime}</span>
                        {slot.username && (
                          <span className="mt-auto text-[9px] italic opacity-60">@{slot.username}</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
