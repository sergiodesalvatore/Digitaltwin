'use client';

import { useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import XrayOverlay from './XrayOverlay';
import type { SpineAnalysis } from '@/lib/types';

const SpineViewer3D = dynamic(() => import('./SpineViewer3D'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center" style={{ background: '#0d1117' }}>
      <p className="text-gray-600 text-sm">Loading 3D viewer...</p>
    </div>
  ),
});

type AppState = 'idle' | 'loading' | 'success' | 'error';
type ViewMode = '2d' | 'split' | '3d';

async function resizeImage(file: File, maxPx = 1568): Promise<Blob> {
  return new Promise((resolve) => {
    const img = new window.Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const longest = Math.max(img.naturalWidth, img.naturalHeight);
      if (longest <= maxPx) { resolve(file); return; }
      const scale = maxPx / longest;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((b) => resolve(b ?? file), file.type, 0.93);
    };
    img.src = url;
  });
}

export default function SpineAnalyzer() {
  const [appState, setAppState] = useState<AppState>('idle');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<SpineAnalysis | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [view, setView] = useState<ViewMode>('split');

  const handleFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please upload an image file (JPG, PNG, WEBP)');
      setAppState('error');
      return;
    }

    const url = URL.createObjectURL(file);
    setImageUrl(url);
    setAppState('loading');
    setErrorMsg(null);

    try {
      const resized = await resizeImage(file);
      const formData = new FormData();
      formData.append('image', resized, file.name);

      const res = await fetch('/api/analyze', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Analysis failed');

      setAnalysis(data as SpineAnalysis);
      setAppState('success');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unknown error occurred');
      setAppState('error');
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = '';
  }, [handleFile]);

  const reset = useCallback(() => {
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    setImageUrl(null);
    setAnalysis(null);
    setAppState('idle');
    setErrorMsg(null);
  }, [imageUrl]);

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <header className="flex items-center justify-between px-5 py-3 bg-gray-900 border-b border-gray-800 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 bg-blue-600 rounded-md flex items-center justify-center">
            <span className="text-white font-bold text-xs">ST</span>
          </div>
          <span className="text-white font-semibold">Spine Digital Twin</span>
          {appState === 'success' && analysis && (
            <span className="text-gray-500 text-sm">
              {analysis.vertebrae.length} vertebrae
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {appState === 'success' && (
            <>
              <div className="flex rounded-lg border border-gray-700 overflow-hidden text-sm">
                {(['2d', 'split', '3d'] as ViewMode[]).map((v) => (
                  <button
                    key={v}
                    onClick={() => setView(v)}
                    className={`px-3 py-1.5 font-medium transition-colors ${
                      view === v
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-800 text-gray-400 hover:text-white'
                    }`}
                  >
                    {v === '2d' ? '2D' : v === '3d' ? '3D' : 'Split'}
                  </button>
                ))}
              </div>
              <button
                onClick={reset}
                className="text-gray-500 hover:text-gray-300 text-sm px-3 py-1.5 rounded-lg hover:bg-gray-800 transition-colors"
              >
                New
              </button>
            </>
          )}
          <label className="cursor-pointer bg-blue-600 hover:bg-blue-500 text-white px-4 py-1.5 rounded-lg text-sm font-medium transition-colors">
            Upload X-Ray
            <input type="file" className="hidden" accept="image/*" onChange={handleInput} />
          </label>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {appState === 'idle' && (
          <div
            className="w-full h-full flex flex-col items-center justify-center gap-5 cursor-default"
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
          >
            <div className="border-2 border-dashed border-gray-700 rounded-2xl p-16 flex flex-col items-center gap-5 hover:border-gray-600 transition-colors">
              <svg className="w-12 h-12 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
              <div className="text-center">
                <p className="text-white font-medium text-lg">Drop your AP spine X-Ray here</p>
                <p className="text-gray-500 text-sm mt-1">JPG · PNG · WEBP — any resolution</p>
              </div>
              <label className="cursor-pointer bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded-lg font-medium text-sm transition-colors">
                Browse file
                <input type="file" className="hidden" accept="image/*" onChange={handleInput} />
              </label>
            </div>
          </div>
        )}

        {appState === 'loading' && (
          <div className="w-full h-full flex flex-col items-center justify-center gap-6">
            {imageUrl && (
              <img src={imageUrl} alt="" className="max-h-40 opacity-30 rounded" />
            )}
            <div className="flex flex-col items-center gap-3">
              <div className="w-9 h-9 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-white font-medium">Analyzing X-Ray with AI…</p>
              <p className="text-gray-500 text-sm">Detecting vertebrae and measuring curves</p>
            </div>
          </div>
        )}

        {appState === 'error' && (
          <div className="w-full h-full flex flex-col items-center justify-center gap-4">
            <div className="w-12 h-12 bg-red-900/30 rounded-full flex items-center justify-center">
              <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <p className="text-red-400 font-medium max-w-sm text-center">{errorMsg}</p>
            <button
              onClick={reset}
              className="bg-gray-800 hover:bg-gray-700 text-white px-5 py-2 rounded-lg text-sm transition-colors"
            >
              Try again
            </button>
          </div>
        )}

        {appState === 'success' && analysis && imageUrl && (
          <div className="flex h-full">
            {(view === '2d' || view === 'split') && (
              <div
                className={`${
                  view === 'split' ? 'w-1/2' : 'w-full'
                } h-full flex flex-col bg-black border-r border-gray-800`}
              >
                <div className="px-4 py-2 border-b border-gray-800 shrink-0">
                  <span className="text-gray-500 text-xs font-medium uppercase tracking-wider">AP X-Ray — AI Overlay</span>
                </div>
                <div className="flex-1 overflow-auto flex items-center justify-center p-3">
                  <XrayOverlay imageUrl={imageUrl} analysis={analysis} />
                </div>
              </div>
            )}
            {(view === '3d' || view === 'split') && (
              <div className={`${
                view === 'split' ? 'w-1/2' : 'w-full'
              } h-full flex flex-col`}>
                <div className="px-4 py-2 border-b border-gray-800 shrink-0 flex items-center justify-between">
                  <span className="text-gray-500 text-xs font-medium uppercase tracking-wider">3D Spine Model</span>
                  <span className="text-gray-700 text-xs">Drag to rotate · Scroll to zoom</span>
                </div>
                <div className="flex-1">
                  <SpineViewer3D analysis={analysis} />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer — measurements */}
      {appState === 'success' && analysis && (
        <footer className="shrink-0 px-5 py-2.5 bg-gray-900 border-t border-gray-800 flex items-center gap-5 text-sm overflow-x-auto">
          {analysis.cobbAngles.map((c, i) => (
            <div key={i} className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-gray-500">{c.name}:</span>
              <span
                className={`font-bold ${
                  c.angle >= 50 ? 'text-red-400' :
                  c.angle >= 25 ? 'text-yellow-400' :
                  'text-green-400'
                }`}
              >
                {c.angle}°
              </span>
              <span className="text-gray-600 text-xs">({c.direction})</span>
            </div>
          ))}
          {analysis.hardware.present && (
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-1.5 h-1.5 bg-yellow-400 rounded-full" />
              <span className="text-yellow-400">{analysis.hardware.description}</span>
            </div>
          )}
          {analysis.notes && (
            <span className="text-gray-600 text-xs ml-auto truncate max-w-md">
              {analysis.notes}
            </span>
          )}
        </footer>
      )}
    </div>
  );
}
