"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";

interface SearchResult {
  episodeId: string;
  episodeTitle: string;
  episodeSlug: string;
  episodeNumber: number;
  seriesTitle: string;
  seriesSlug: string;
  teaser: string | null;
  snippet: string;
}

interface SearchDialogProps {
  open: boolean;
  onClose: () => void;
}

export default function SearchDialog({ open, onClose }: SearchDialogProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
      setQuery("");
      setResults([]);
    }
  }, [open]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (open) {
      document.addEventListener("keydown", handleEsc);
      return () => document.removeEventListener("keydown", handleEsc);
    }
  }, [open, onClose]);

  const doSearch = useCallback(async (q: string) => {
    if (q.length < 2) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = await res.json();
        setResults(data.results || []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  const handleChange = (value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(value), 300);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-start justify-center pt-20"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-lg mx-4 rounded-lg shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-border">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => handleChange(e.target.value)}
            placeholder="Search episodes..."
            className="w-full text-base outline-none placeholder:text-muted"
          />
        </div>
        <div className="max-h-96 overflow-y-auto">
          {loading && (
            <p className="p-4 text-sm text-muted">Searching...</p>
          )}
          {!loading && query.length >= 2 && results.length === 0 && (
            <p className="p-4 text-sm text-muted">No results found.</p>
          )}
          {results.map((r) => (
            <Link
              key={r.episodeId}
              href={`/series/${r.seriesSlug}/${r.episodeSlug}`}
              onClick={onClose}
              className="block p-4 hover:bg-gray-50 border-b border-border transition-colors"
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.5px] text-muted">
                {r.seriesTitle}
              </p>
              <p className="font-medium text-sm mt-0.5">
                Ep. {r.episodeNumber}: {r.episodeTitle}
              </p>
              {r.snippet && (
                <p className="text-xs text-muted mt-1 line-clamp-2">
                  {r.snippet}
                </p>
              )}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
