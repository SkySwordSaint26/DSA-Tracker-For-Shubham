import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { ArrowLeft, Upload, AlertCircle } from 'lucide-react';

export const ImportCSV: React.FC = () => {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setResult(null);
      setError(null);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    setError(null);
    setResult(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await apiClient.post('/import/csv', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      setResult(res.data.data);
    } catch (err: any) {
      setError(err.message || 'Failed to import CSV');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-canvas pb-24 font-sans text-text-primary">
      <div className="sticky top-0 z-40 bg-bg-canvas/90 backdrop-blur-md border-b border-border px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate('/problems')} className="text-text-secondary hover:text-text-primary cursor-pointer border-none bg-transparent">
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h1 className="text-lg font-semibold">Import LeetCode CSV</h1>
      </div>

      <div className="p-4 max-w-[480px] mx-auto space-y-6">
        <form onSubmit={handleUpload} className="space-y-4">
          <div className="border border-dashed border-border rounded-xl p-8 text-center bg-bg-surface flex flex-col items-center justify-center cursor-pointer relative hover:border-border-strong">
            <input
              type="file"
              accept=".csv"
              required
              onChange={handleFileChange}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
            <Upload className="w-8 h-8 text-text-muted mb-2" />
            <p className="text-sm text-text-secondary font-mono">
              {file ? file.name : 'Click to select LeetCode CSV'}
            </p>
          </div>

          <button
            type="submit"
            disabled={!file || loading}
            className="w-full rounded-md bg-accent py-2.5 text-sm font-semibold text-bg-canvas hover:bg-accent-hover transition-colors cursor-pointer disabled:bg-text-muted"
          >
            {loading ? 'Importing...' : 'Upload & Import'}
          </button>
        </form>

        {error && (
          <div className="p-3 bg-danger/10 border border-danger/20 text-danger rounded-md text-xs flex gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-bg-surface border border-border p-3 rounded-lg text-center">
                <span className="block text-xl font-bold text-success font-mono">{result.imported}</span>
                <span className="text-[10px] text-text-secondary">Imported</span>
              </div>
              <div className="bg-bg-surface border border-border p-3 rounded-lg text-center">
                <span className="block text-xl font-bold text-medium font-mono">{result.skipped}</span>
                <span className="text-[10px] text-text-secondary">Skipped (Dup)</span>
              </div>
              <div className="bg-bg-surface border border-border p-3 rounded-lg text-center">
                <span className="block text-xl font-bold text-danger font-mono">{result.errors.length}</span>
                <span className="text-[10px] text-text-secondary">Errors</span>
              </div>
            </div>

            {result.errors.length > 0 && (
              <div className="bg-bg-surface border border-border rounded-lg p-3">
                <h3 className="text-xs font-semibold text-text-secondary mb-2">Errors Report</h3>
                <div className="max-h-48 overflow-y-auto space-y-2 font-mono text-[10px]">
                  {result.errors.map((err: any, idx: number) => (
                    <div key={idx} className="flex gap-2 text-danger border-b border-border/40 pb-1 last:border-0 text-left">
                      <span className="shrink-0 text-text-muted">Row {err.row}:</span>
                      <span>{err.reason}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={() => navigate('/problems')}
              className="w-full border border-border rounded-md py-2 text-xs font-semibold hover:border-border-strong cursor-pointer bg-bg-surface text-text-primary"
            >
              Back to Problems Log
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
