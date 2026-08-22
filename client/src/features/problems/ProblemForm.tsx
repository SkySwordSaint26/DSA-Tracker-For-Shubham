import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { problemsApi } from '../../api/problems';
import { ChevronLeft } from 'lucide-react';

export const ProblemForm: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEdit = !!id;

  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [difficulty, setDifficulty] = useState<'EASY' | 'MEDIUM' | 'HARD'>('EASY');
  const [tagsInput, setTagsInput] = useState('');
  const [notes, setNotes] = useState('');
  const [timeTaken, setTimeTaken] = useState('');
  const [dateSolved, setDateSolved] = useState(new Date().toISOString().split('T')[0]);
  const [error, setError] = useState<string | null>(null);

  // Fetch problem details if in edit mode
  const { data: problem } = useQuery({
    queryKey: ['problem', id],
    queryFn: () => problemsApi.get(id!),
    enabled: isEdit,
  });

  useEffect(() => {
    if (problem) {
      setTitle(problem.title);
      setUrl(problem.url || '');
      setDifficulty(problem.difficulty);
      setTagsInput(problem.tags.join(', '));
      setNotes(problem.notes || '');
      setTimeTaken(problem.timeTaken?.toString() || '');
      setDateSolved(problem.dateSolved);
    }
  }, [problem]);

  const mutation = useMutation({
    mutationFn: (data: any) => isEdit ? problemsApi.update(id!, data) : problemsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['problems'] });
      if (isEdit) {
        queryClient.invalidateQueries({ queryKey: ['problem', id] });
      }
      navigate('/problems');
    },
    onError: (err: any) => {
      setError(err.message || 'Operation failed');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const tags = tagsInput
      .split(',')
      .map(t => t.trim().toLowerCase())
      .filter(t => t.length > 0);

    const payload = {
      title,
      url: url || undefined,
      difficulty,
      notes: notes || undefined,
      timeTaken: timeTaken ? parseInt(timeTaken, 10) : undefined,
      dateSolved,
      tags,
    };

    mutation.mutate(payload);
  };

  return (
    <div className="min-h-screen bg-bg-canvas pb-24 font-sans text-text-primary">
      <div className="sticky top-0 z-40 bg-bg-canvas/90 backdrop-blur-md border-b border-border px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="text-text-secondary hover:text-text-primary cursor-pointer border-none bg-transparent">
          <ChevronLeft className="w-6 h-6" />
        </button>
        <h1 className="text-lg font-semibold">{isEdit ? 'Edit Problem' : 'New Problem'}</h1>
      </div>

      <form onSubmit={handleSubmit} className="p-4 max-w-[480px] mx-auto space-y-5">
        {error && <div className="p-3 bg-danger/10 border border-danger/20 text-danger rounded-md text-xs">{error}</div>}

        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-md border border-border bg-bg-surface px-3 py-2 text-sm outline-none focus:border-accent text-text-primary"
            placeholder="e.g. Two Sum"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">LeetCode URL (Optional)</label>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="w-full rounded-md border border-border bg-bg-surface px-3 py-2 text-sm outline-none focus:border-accent text-text-primary"
            placeholder="https://leetcode.com/problems/..."
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-2">Difficulty</label>
          <div className="flex gap-2">
            {(['EASY', 'MEDIUM', 'HARD'] as const).map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => setDifficulty(diff)}
                className={`flex-1 rounded-md py-2 border text-xs font-semibold cursor-pointer transition-colors ${
                  difficulty === diff
                    ? diff === 'EASY' ? 'border-easy bg-easy/10 text-easy' : diff === 'MEDIUM' ? 'border-medium bg-medium/10 text-medium' : 'border-hard bg-hard/10 text-hard'
                    : 'border-border bg-bg-surface text-text-secondary hover:text-text-primary'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">Tags (comma-separated)</label>
          <input
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            className="w-full rounded-md border border-border bg-bg-surface px-3 py-2 text-sm outline-none focus:border-accent text-text-primary"
            placeholder="e.g. arrays, hash-table, two-pointers"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">Date Solved</label>
            <input
              type="date"
              required
              value={dateSolved}
              onChange={(e) => setDateSolved(e.target.value)}
              className="w-full rounded-md border border-border bg-bg-surface px-3 py-2 text-sm outline-none focus:border-accent font-mono text-text-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">Time Taken (minutes)</label>
            <input
              type="number"
              min={1}
              value={timeTaken}
              onChange={(e) => setTimeTaken(e.target.value)}
              className="w-full rounded-md border border-border bg-bg-surface px-3 py-2 text-sm outline-none focus:border-accent font-mono text-text-primary"
              placeholder="e.g. 15"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">Notes (Markdown Supported)</label>
          <textarea
            rows={6}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-md border border-border bg-bg-surface px-3 py-2 text-sm outline-none focus:border-accent font-mono text-text-primary"
            placeholder="Approach, complexity, pitfalls..."
          />
        </div>

        <button
          type="submit"
          disabled={mutation.isPending}
          className="w-full rounded-md bg-accent py-2.5 text-sm font-semibold text-bg-canvas hover:bg-accent-hover transition-colors cursor-pointer disabled:bg-text-muted"
        >
          {mutation.isPending ? 'Saving...' : 'Save Problem'}
        </button>
      </form>
    </div>
  );
};
