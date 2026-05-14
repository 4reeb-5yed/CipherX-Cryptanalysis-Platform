import React from 'react';
import Dashboard from './components/Dashboard';

export default function App() {
  return (
    // Replaced flat background with a deep radial gradient
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black text-slate-300 font-sans selection:bg-cyan-900 selection:text-cyan-100">
      
      {/* Upgraded header to a frosted glass look */}
      <header className="bg-slate-950/50 backdrop-blur-md border-b border-cyan-900/30 p-4 flex justify-between items-center shadow-[0_4px_30px_rgba(0,0,0,0.5)] sticky top-0 z-50">
        <div>
          <h1 className="text-2xl font-bold tracking-widest text-cyan-400 flex items-center gap-3 drop-shadow-[0_0_8px_rgba(34,211,238,0.5)]">
            <svg className="w-7 h-7 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11a4 4 0 118 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0015.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 008 4.07M3 15.364c.64-1.319 1-2.8 1-4.364 0-1.457.39-2.823 1.07-4" />
            </svg>
            CIPHER_X
          </h1>
          <p className="text-[10px] text-cyan-700/80 font-mono mt-1 tracking-widest">CLASSICAL CRYPTANALYSIS FRAMEWORK v1.0.0</p>
        </div>
        <div className="flex gap-6 font-mono text-[10px] tracking-wider bg-black/40 px-4 py-2 rounded-full border border-slate-800">
          <span className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
            </span>
            ENGINE: ONLINE
          </span>
          <span className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-cyan-500 shadow-[0_0_5px_#06b6d4]"></div> 
            API: CONNECTED
          </span>
        </div>
      </header>
      
      <main className="p-6 h-[calc(100vh-76px)] box-border">
        <Dashboard />
      </main>
    </div>
  );
}