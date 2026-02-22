import React, { useState, useRef } from 'react';
import { Upload, Image as ImageIcon, X, Check, Loader2 } from 'lucide-react';
import { extractTimetableFromImage, TimetableSlot } from '../lib/gemini';
import { motion, AnimatePresence } from 'motion/react';

interface ImageUploadProps {
  onProcessed: (slots: TimetableSlot[]) => void;
  userId: number;
}

export default function ImageUpload({ onProcessed, userId }: ImageUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  const handleUpload = async () => {
    if (!preview) return;
    setLoading(true);
    try {
      const slots = await extractTimetableFromImage(preview);
      onProcessed(slots.map(s => ({ ...s, userId })));
      setFile(null);
      setPreview(null);
    } catch (error) {
      console.error("Upload failed", error);
      alert("Failed to process image. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg">
          <Upload size={20} />
        </div>
        <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">Import Timetable</h3>
      </div>

      {!preview ? (
        <div 
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl p-8 flex flex-col items-center justify-center gap-3 cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
        >
          <ImageIcon size={32} className="text-zinc-400" />
          <p className="text-sm text-zinc-500 text-center">
            Click or drag & drop to upload <br />
            <span className="text-xs opacity-60">PNG, JPG, JPEG</span>
          </p>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            className="hidden" 
            accept="image/*" 
          />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 aspect-video bg-zinc-100 dark:bg-zinc-800">
            <img src={preview} alt="Preview" className="w-full h-full object-contain" />
            <button 
              onClick={() => { setFile(null); setPreview(null); }}
              className="absolute top-2 right-2 p-1 bg-black/50 text-white rounded-full hover:bg-black/70"
            >
              <X size={16} />
            </button>
          </div>
          
          <button
            onClick={handleUpload}
            disabled={loading}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl flex items-center justify-center gap-2 disabled:opacity-50 transition-all"
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                AI is analyzing...
              </>
            ) : (
              <>
                <Check size={18} />
                Process with AI
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
