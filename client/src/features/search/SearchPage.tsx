import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { Search as SearchIcon, Calendar } from 'lucide-react';

export const SearchPage: React.FC = () => {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [difficulty, setDifficulty] = useState<string>('');
  const [tag, setTag] = useState('');

  // Debounce search query by 300ms
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQ(q);
    }, 300);
    return () => clearTimeout(handler);
  }, [q]);

  const { data, isLoading } = useQuery({
    queryKey: ['search', debouncedQ, tag, difficulty],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (debouncedQ) params.append('q', debouncedQ);
      if (tag) params.append('tag', tag);
      if (difficulty) params.append('difficulty', difficulty);

      const res = await apiClient.get(`/search?${params.toString()}`);
      return res.data.data;
    },
  });

  const getDifficultyColor = (diff: string) => {
    switch (diff) {
      case 'EASY': return 'bg-easy/10 text-easy border-easy/20';
      case 'MEDIUM': return 'bg-medium/10 text-medium border-medium/20';
      case 'HARD': return 'bg-hard/10 text-hard border-hard/20';
      default: return 'bg-bg-surface-2 text-text-secondary border-border';
    }
  };

  const results = data?.results || [];

  return (
    <div className="p-4 max-w-[480px] mx-auto pb-24 font-sans text-text-primary">
      <h1 className="text-xl font-semibold mb-4">Search</h1>

      <div className="space-y-3">
        {/* Text Search input */}
        <div className="relative">
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-full rounded-md border border-border bg-bg-surface pl-10 pr-4 py-2 text-sm outline-none focus:border-accent text-text-primary"
            placeholder="Search problems by title..."
          />
          <SearchIcon className="absolute left-3 top-2.5 w-4 h-4 text-text-muted" />
        </div>

        {/* Filter inputs */}
        <div className="grid grid-cols-2 gap-3">
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="rounded-md border border-border bg-bg-surface px-3 py-2 text-xs outline-none focus:border-accent text-text-secondary"
          >
            <option value="">All Difficulties</option>
            <option value="EASY">Easy</option>
            <option value="MEDIUM">Medium</option>
            <option value="HARD">Hard</option>
          </select>

          <input
            type="text"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            className="rounded-md border border-border bg-bg-surface px-3 py-2 text-xs outline-none focus:border-accent text-text-primary"
            placeholder="Filter by tag..."
          />
        </div>
      </div>

      <div className="mt-6 space-y-3">
        {isLoading ? (
          [...Array(3)].map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl border border-border bg-bg-surface-2" />
          ))
        ) : results.length === 0 ? (
          <div className="text-center py-10 text-text-secondary text-sm">
            No problems match your query.
          </div>
        ) : (
          <>
            {data?.cached && (
              <div className="text-[10px] text-accent/80 font-mono text-right">
                Served from Redis Cache ({data.responseTimeMs}ms)
              </div>
            )}
            {!data?.cached && (
              <div className="text-[10px] text-text-muted font-mono text-right">
                DB Query ({data.responseTimeMs}ms)
              </div>
            )}

            {results.map((prob: any) => (
              <div
                key={prob.id}
                onClick={() => navigate(`/problems/${prob.id}`)}
                className="flex flex-col rounded-xl border border-border bg-bg-surface p-3 hover:border-border-strong cursor-pointer transition-colors"
              >
                <h3 className="font-semibold text-text-primary text-sm leading-snug">{prob.title}</h3>
                
                <div className="flex items-center gap-2 mt-2">
                  <span className={`text-[9px] font-semibold border px-2 py-0.5 rounded-full ${getDifficultyColor(prob.difficulty)}`}>
                    {prob.difficulty}
                  </span>
                  <span className="flex items-center gap-1 text-[10px] text-text-secondary font-mono ml-auto">
                    <Calendar className="w-3 h-3 text-text-muted" /> {prob.dateSolved}
                  </span>
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
};
