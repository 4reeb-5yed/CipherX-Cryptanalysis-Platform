import React, { useState, useEffect, useRef } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from 'recharts';
// STEP 1: Ensure these imports are at the very top
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const ENGLISH_FREQS: Record<string, number> = {
  'A': 8.17, 'B': 1.49, 'C': 2.78, 'D': 4.25, 'E': 12.70, 'F': 2.23, 'G': 2.02,
  'H': 6.09, 'I': 6.97, 'J': 0.15, 'K': 0.77, 'L': 4.03, 'M': 2.41, 'N': 6.75,
  'O': 7.51, 'P': 1.93, 'Q': 0.10, 'R': 5.99, 'S': 6.33, 'T': 9.06, 'U': 2.76,
  'V': 0.98, 'W': 2.36, 'X': 0.15, 'Y': 1.97, 'Z': 0.07
};

export default function Dashboard() {
  const [ciphertext, setCiphertext] = useState('');
  const [cipherType, setCipherType] = useState('auto');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [attackLog, setAttackLog] = useState<string[]>([]);
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [attackLog]);

  const addLog = (msg: string) => {
    const timestamp = new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setAttackLog(prev => [...prev, `[${timestamp}] ${msg}`]);
  };

  const handleAnalyze = async () => {
    if (!ciphertext.trim()) return;
    setIsAnalyzing(true);
    setAttackLog([]);
    setResults(null); 
    addLog("[+] Initializing analysis...");

    try {
      const response = await fetch('http://localhost:8000/api/v1/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ciphertext: ciphertext, cipher_type: cipherType }),
      });
      
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      
      if (data && data.statistics) {
        setResults(data);
        addLog("[+] Success: Telemetry received.");
        addLog(`[*] Detected: ${data.detected_cipher}`);
        addLog(`[+] Attack sequence complete.`);
      }
    } catch (err) {
      addLog("[-] Error: Backend unreachable on port 8000.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // STEP 2: Place the handleExportPDF function here, inside the component
  const handleExportPDF = async () => {
    if (!results) return;
    addLog("[*] Initializing PDF generation engine...");

    // Target the specific report panel for capture
    const reportElement = document.getElementById('analysis-report-panel');
    if (!reportElement) {
        addLog("[-] Error: Report panel target not found.");
        return;
    }

    try {
        const canvas = await html2canvas(reportElement, {
            backgroundColor: '#0f172a',
            scale: 2, // High resolution
            logging: false
        });

        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const imgProps = pdf.getImageProperties(imgData);
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save(`CipherX_Report_${results.detected_cipher}_${new Date().getTime()}.pdf`);
        
        addLog("[+] PDF Report exported successfully.");
    } catch (err) {
        addLog("[-] Critical: PDF generation failed.");
        console.error(err);
    }
  };

  const chartData = React.useMemo(() => {
    const freqData = results?.statistics?.letter_frequencies;
    if (!freqData) return [];
    const total = Object.values(freqData).reduce((a: any, b: any) => a + (b as number), 0) as number;
    return Object.keys(ENGLISH_FREQS).map(l => ({
      letter: l,
      expected: ENGLISH_FREQS[l],
      observed: total > 0 ? ((freqData[l] || 0) / total * 100) : 0
    }));
  }, [results]);

  const styles: Record<string, React.CSSProperties> = {
    container: { backgroundColor: '#020617', color: '#94a3b8', minHeight: '100vh', padding: '20px', fontFamily: 'monospace', boxSizing: 'border-box' },
    grid: { display: 'grid', gridTemplateColumns: 'minmax(300px, 1fr) 2fr minmax(300px, 1fr)', gap: '20px', height: 'calc(100vh - 40px)' },
    card: { backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', padding: '20px', boxShadow: '0 10px 30px rgba(0,0,0,0.5)', display: 'flex', flexDirection: 'column', minHeight: '0' },
    title: { color: '#22d3ee', fontSize: '14px', fontWeight: 'bold', borderBottom: '1px solid #1e293b', paddingBottom: '10px', marginBottom: '20px', letterSpacing: '2px' },
    input: { width: '100%', backgroundColor: '#020617', border: '1px solid #334155', color: '#4ade80', padding: '12px', borderRadius: '6px', fontSize: '14px', flex: 1, resize: 'none', marginBottom: '15px', boxSizing: 'border-box', outline: 'none' },
    button: { width: '100%', backgroundColor: isAnalyzing ? '#1e293b' : '#083344', color: '#22d3ee', border: '1px solid #0e7490', padding: '15px', borderRadius: '6px', fontWeight: 'bold', cursor: isAnalyzing ? 'not-allowed' : 'pointer', letterSpacing: '1px' },
    terminalContainer: { backgroundColor: '#000', border: '1px solid #1e293b', borderRadius: '8px', padding: '15px', height: '250px', display: 'flex', flexDirection: 'column', minHeight: '0' },
    terminalScroll: { flex: 1, overflowY: 'auto', color: '#4ade80', fontSize: '11px', lineHeight: '1.6' }
  };

  return (
    <div style={styles.container}>
      <div style={styles.grid}>
        
        <div style={styles.card}>
          <div style={styles.title}>TARGET ACQUISITION</div>
          <select 
            style={{ width: '100%', marginBottom: '15px', padding: '10px', background: '#020617', color: '#22d3ee', border: '1px solid #334155', borderRadius: '4px', outline: 'none' }}
            value={cipherType}
            onChange={(e) => setCipherType(e.target.value)}
          >
            <option value="auto">AUTO-DETECT (HEURISTIC)</option>
            <option value="Caesar">CAESAR BRUTE-FORCE</option>
            <option value="Vigenère">VIGENERE ANALYSIS</option>
          </select>
          <textarea style={styles.input} placeholder="Paste payload..." value={ciphertext} onChange={(e) => setCiphertext(e.target.value)} />
          <button style={styles.button} onClick={handleAnalyze} disabled={isAnalyzing}>
            {isAnalyzing ? 'CRACKING...' : 'INITIATE ANALYSIS'}
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', minHeight: '0' }}>
          <div style={{ ...styles.card, flex: 1 }}>
            <div style={styles.title}>FREQUENCY HISTOGRAM</div>
            <div style={{ flex: 1, minHeight: '0' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="letter" stroke="#475569" fontSize={10} />
                  <YAxis stroke="#475569" fontSize={10} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b' }} />
                  <Bar dataKey="expected" fill="#1e293b" />
                  <Bar dataKey="observed" fill="#06b6d4" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div style={styles.terminalContainer}>
            <div style={{ color: '#22d3ee', fontWeight: 'bold', fontSize: '10px', marginBottom: '10px' }}>ATTACK TERMINAL</div>
            <div style={styles.terminalScroll}>
              <div style={{color: '#64748b'}}>SYSTEM BOOT: CipherX_Engine v1.0.0</div>
              {attackLog.map((log, i) => <div key={i}>{log}</div>)}
              <div ref={logEndRef} />
            </div>
          </div>
        </div>

        {/* STEP 3: Ensure this DIV has the id="analysis-report-panel" */}
        <div style={styles.card} id="analysis-report-panel">
          <div style={styles.title}>ANALYSIS REPORT</div>
          {results ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', overflowY: 'auto' }}>
              <div style={{ background: '#020617', padding: '15px', border: '1px solid #1e293b', borderRadius: '8px' }}>
                <div style={{ fontSize: '9px', color: '#64748b' }}>DETECTED TYPE</div>
                <div style={{ color: '#fbbf24', fontSize: '18px', fontWeight: 'bold' }}>{results?.detected_cipher?.toUpperCase()}</div>
              </div>
              <div style={{ border: '1px solid #166534', backgroundColor: 'rgba(21, 128, 61, 0.1)', padding: '15px', borderRadius: '10px' }}>
                <div style={{ color: '#4ade80', fontSize: '10px', fontWeight: 'bold', marginBottom: '10px' }}>DECRYPTED PLAINTEXT</div>
                <div style={{ color: '#f8fafc', fontSize: '14px', lineHeight: '1.5' }}>{results?.top_candidates?.[0]?.plaintext}</div>
              </div>
              <div style={{ fontSize: '11px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}><span>Entropy:</span> <span>{results?.statistics?.entropy?.toFixed(3)}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}><span>Confidence:</span> <span>{results?.top_candidates?.[0]?.confidence}%</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Key:</span> <span style={{ color: '#fbbf24' }}>{results?.top_candidates?.[0]?.key}</span></div>
              </div>
            </div>
          ) : (
            <div style={{ textAlign: 'center', color: '#1e293b', marginTop: '100px' }}>[REPORT PENDING]</div>
          )}
          
          {/* STEP 4: Hook up the onClick handler to the button */}
          <button 
            onClick={handleExportPDF}
            disabled={!results}
            style={{ ...styles.button, marginTop: 'auto', fontSize: '10px', padding: '10px', background: !results ? '#0f172a' : '#1e293b', color: !results ? '#334155' : '#22d3ee' }}
          >
            EXPORT PDF REPORT
          </button>
        </div>

      </div>
    </div>
  );
}