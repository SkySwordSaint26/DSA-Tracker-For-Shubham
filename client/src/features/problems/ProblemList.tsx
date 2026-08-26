import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { problemsApi } from '../../api/problems';
import { Plus, Trash2, Calendar, Clock, Upload } from 'lucide-react';

export const ProblemList: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [page, setPage] = React.useState(1);

  const { data, isLoading, error } = useQuery({
    queryKey: ['problems', page],
    queryFn: () => problemsApi.list(page, 20),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => problemsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['problems'] });
    },
  });

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this problem?')) {
      deleteMutation.mutate(id);
    }
  };

  const getDifficultyColor = (diff: string) => {
    switch (diff) {
      case 'EASY': return 'bg-easy/10 text-easy border-easy/20';
      case 'MEDIUM': return 'bg-medium/10 text-medium border-medium/20';
      case 'HARD': return 'bg-hard/10 text-hard border-hard/20';
      default: return 'bg-bg-surface-2 text-text-secondary border-border';
    }
  };

  if (isLoading) {
    return (
      <div className="p-4 space-y-3 max-w-[480px] mx-auto pb-24">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-xl border border-border bg-bg-surface" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 text-center text-danger max-w-[480px] mx-auto font-mono">
        Error loading problems.
      </div>
    );
  }

  const problems = data?.data || [];

  return (
    <div className="p-4 max-w-[480px] mx-auto pb-24 font-sans">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-text-primary">Problems Log</h1>
          <span className="text-[10px] text-text-secondary font-mono">Total: {data?.pagination.total || 0}</span>
        </div>
        <button
          onClick={() => navigate('/problems/import')}
          className="flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary hover:border-border-strong transition-colors cursor-pointer bg-bg-surface"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Import CSV</span>
        </button>
      </div>

      {problems.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-bg-surface p-8 text-center mt-12">
          <p className="text-text-secondary text-sm mb-4">No problems logged yet.</p>
          <div className="flex flex-col gap-2 w-full">
            <button
              onClick={() => navigate('/problems/new')}
              className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-bg-canvas hover:bg-accent-hover transition-colors cursor-pointer"
            >
              Add Your First Problem
            </button>
            <button
              onClick={() => navigate('/problems/import')}
              className="rounded-md border border-border px-4 py-2 text-sm font-semibold text-text-primary hover:border-border-strong transition-colors cursor-pointer bg-bg-surface"
            >
              Import LeetCode CSV
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {problems.map((prob) => (
            <div
              key={prob.id}
              onClick={() => navigate(`/problems/${prob.id}`)}
              className="flex flex-col rounded-xl border border-border bg-bg-surface p-4 hover:border-border-strong cursor-pointer transition-colors"
            >
              <div className="flex items-start justify-between">
                <h3 className="font-semibold text-text-primary text-sm flex-1 leading-snug">{prob.title}</h3>
                <button
                  onClick={(e) => handleDelete(prob.id, e)}
                  className="text-text-muted hover:text-danger ml-2 p-1 cursor-pointer border-none bg-transparent"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2 mt-3">
                <span className={`text-[10px] font-semibold border px-2 py-0.5 rounded-full ${getDifficultyColor(prob.difficulty)}`}>
                  {prob.difficulty}
                </span>
                {prob.timeTaken && (
                  <span className="flex items-center gap-1 text-[11px] text-text-secondary font-mono">
                    <Clock className="w-3 h-3 text-text-muted" /> {prob.timeTaken}m
                  </span>
                )}
                <span className="flex items-center gap-1 text-[11px] text-text-secondary font-mono ml-auto">
                  <Calendar className="w-3 h-3 text-text-muted" /> {prob.dateSolved}
                </span>
              </div>

              {prob.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-3">
                  {prob.tags.map((tag) => (
                    <span key={tag} className="text-[10px] bg-bg-surface-2 text-text-secondary px-2 py-0.5 rounded border border-border/50">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}

          {/* Simple Pagination */}
          {data && data.pagination.totalPages > 1 && (
            <div className="flex items-center justify-between mt-6 pt-4 border-t border-border">
              <button
                disabled={page === 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
                className="text-xs text-text-secondary hover:text-accent disabled:text-text-muted cursor-pointer"
              >
                Previous
              </button>
              <span className="text-xs font-mono text-text-secondary">
                Page {page} of {data.pagination.totalPages}
              </span>
              <button
                disabled={page === data.pagination.totalPages}
                onClick={() => setPage(p => p + 1)}
                className="text-xs text-text-secondary hover:text-accent disabled:text-text-muted cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* Floating Action Button */}
      <button
        onClick={() => navigate('/problems/new')}
        className="fixed bottom-20 right-4 z-40 rounded-full bg-accent p-4 text-bg-canvas hover:bg-accent-hover transition-transform active:scale-95 shadow-lg cursor-pointer"
      >
        <Plus className="w-6 h-6" />
      </button>
    </div>
  );
};
