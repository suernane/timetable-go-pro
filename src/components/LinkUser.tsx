import React, { useState, useEffect } from 'react';
import { UserPlus, Users, Link as LinkIcon, Check, X, Loader2 } from 'lucide-react';
import { User } from '../types';

interface LinkUserProps {
  user: User;
}

export default function LinkUser({ user }: LinkUserProps) {
  const [targetUsername, setTargetUsername] = useState('');
  const [links, setLinks] = useState<{ id: number, username: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchLinks = async () => {
    try {
      const res = await fetch(`/api/links/${user.id}`);
      const data = await res.json();
      setLinks(data);
    } catch (e) {
      console.error("Failed to fetch links");
    }
  };

  useEffect(() => {
    fetchLinks();
  }, [user.id]);

  const handleLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const res = await fetch('/api/links', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user1Id: user.id, targetUsername })
      });
      
      if (res.ok) {
        setTargetUsername('');
        fetchLinks();
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to link');
      }
    } catch (e) {
      setError('Connection failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-lg">
          <Users size={20} />
        </div>
        <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">Linked Users</h3>
      </div>

      <form onSubmit={handleLink} className="flex gap-2 mb-6">
        <div className="relative flex-1">
          <UserPlus className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
          <input
            type="text"
            value={targetUsername}
            onChange={(e) => setTargetUsername(e.target.value)}
            placeholder="Username to link..."
            className="w-full pl-10 pr-4 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-purple-500 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !targetUsername}
          className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-sm font-medium disabled:opacity-50 transition-all flex items-center gap-2"
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <LinkIcon size={16} />}
          Link
        </button>
      </form>

      {error && <p className="text-red-500 text-xs mb-4 italic">{error}</p>}

      <div className="space-y-2">
        {links.length > 0 ? (
          links.map(link => (
            <div key={link.id} className="flex items-center justify-between p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center text-white text-xs font-bold">
                  {link.username[0].toUpperCase()}
                </div>
                <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">@{link.username}</span>
              </div>
              <span className="text-[10px] px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-full font-bold uppercase tracking-wider">Linked</span>
            </div>
          ))
        ) : (
          <p className="text-xs text-zinc-500 text-center italic py-4">No users linked yet.</p>
        )}
      </div>
    </div>
  );
}
