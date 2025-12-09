import React, { useState } from 'react';
import { ShieldCheck, AlertTriangle, CheckCircle, Loader2, Sparkles, Upload, FileText } from 'lucide-react';
import { ComplianceResult, CanvasElement } from '../types';
import { checkComplianceWithGemini } from '../services/geminiService';
import { renderToCanvas } from '../utils/canvasUtils';

interface CompliancePanelProps {
  elements: CanvasElement[];
  rules: string;
  onRulesChange: (rules: string) => void;
}

const CompliancePanel: React.FC<CompliancePanelProps> = ({ elements, rules, onRulesChange }) => {
  const [isChecking, setIsChecking] = useState(false);
  const [result, setResult] = useState<ComplianceResult | null>(null);
  const [isReadingFile, setIsReadingFile] = useState(false);

  const handleRunCheck = async () => {
    if (!rules.trim()) {
        alert("Please enter some compliance rules first.");
        return;
    }

    setIsChecking(true);
    try {
        const tempCanvas = document.createElement('canvas');
        const width = 600; 
        const height = 600;
        tempCanvas.width = width;
        tempCanvas.height = height;
        
        await renderToCanvas(tempCanvas, elements, width, height);
        const base64 = tempCanvas.toDataURL("image/png");

        const analysis = await checkComplianceWithGemini(base64, rules);
        setResult(analysis);
    } catch (e) {
        console.error(e);
        alert("Error running compliance check");
    } finally {
        setIsChecking(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      setIsReadingFile(true);
      try {
          if (file.type === 'application/pdf') {
              // PDF Parsing using pdf.js injected in index.html
              const arrayBuffer = await file.arrayBuffer();
              const pdf = await (window as any).pdfjsLib.getDocument({ data: arrayBuffer }).promise;
              let fullText = "";
              
              for (let i = 1; i <= pdf.numPages; i++) {
                  const page = await pdf.getPage(i);
                  const textContent = await page.getTextContent();
                  const pageText = textContent.items.map((item: any) => item.str).join(' ');
                  fullText += pageText + "\n";
              }
              
              onRulesChange(rules ? rules + "\n\n" + fullText : fullText);
          } else {
              // Text file
              const text = await file.text();
              onRulesChange(rules ? rules + "\n\n" + text : text);
          }
      } catch (err) {
          console.error("File read error:", err);
          alert("Failed to read file. Please ensure it is a valid PDF or TXT file.");
      } finally {
          setIsReadingFile(false);
          // Reset input
          e.target.value = '';
      }
  };

  return (
    <div className="h-full flex flex-col bg-white border-l border-slate-200">
      <div className="p-4 border-b border-slate-100">
        <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-2">Compliance & Guidelines</h2>
        <p className="text-xs text-slate-500 mb-4">AI uses these rules to generate layouts and check compliance.</p>
        
        <div className="mb-3">
             <label className="flex items-center justify-center w-full py-2 px-4 border border-dashed border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors gap-2 text-xs text-slate-600">
                {isReadingFile ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
                <span>Upload Rules (PDF/TXT)</span>
                <input type="file" className="hidden" accept=".txt,.pdf" onChange={handleFileUpload} />
             </label>
        </div>

        <textarea
          className="w-full h-32 p-3 text-xs border border-slate-600 bg-slate-800 text-white placeholder-slate-400 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none mb-3"
          placeholder="e.g. Logo must be in top right, Max 3 colors, No overlapping text..."
          value={rules}
          onChange={(e) => onRulesChange(e.target.value)}
        />

        <button
          onClick={handleRunCheck}
          disabled={isChecking || elements.length === 0}
          className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white rounded-md text-sm font-medium transition-colors flex items-center justify-center gap-2"
        >
          {isChecking ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
          Check Compliance
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
         {!result && !isChecking && (
             <div className="text-center text-slate-400 py-8 text-sm">
                 Enter rules above and click Check Compliance.
             </div>
         )}

         {result && (
             <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                 <div className={`p-4 rounded-lg border flex items-center justify-between ${
                     result.status === 'PASS' ? 'bg-green-50 border-green-200' : 
                     result.status === 'FAIL' ? 'bg-red-50 border-red-200' : 'bg-yellow-50 border-yellow-200'
                 }`}>
                     <div className="flex items-center gap-3">
                        {result.status === 'PASS' && <CheckCircle className="w-6 h-6 text-green-600" />}
                        {result.status === 'FAIL' && <AlertTriangle className="w-6 h-6 text-red-600" />}
                        {result.status === 'WARNING' && <AlertTriangle className="w-6 h-6 text-yellow-600" />}
                        <div>
                            <h3 className={`font-bold ${
                                 result.status === 'PASS' ? 'text-green-800' : 
                                 result.status === 'FAIL' ? 'text-red-800' : 'text-yellow-800'
                            }`}>{result.status}</h3>
                            <p className="text-xs text-slate-600">Score: {result.score}/100</p>
                        </div>
                     </div>
                 </div>

                 {result.violations && result.violations.length > 0 && (
                     <div>
                         <h4 className="text-xs font-semibold text-slate-700 uppercase mb-2">Violations</h4>
                         <ul className="space-y-2">
                             {result.violations.map((v, i) => (
                                 <li key={i} className="text-xs bg-red-50 text-red-700 p-2 rounded border border-red-100 flex gap-2">
                                     <span className="font-bold">•</span> {v}
                                 </li>
                             ))}
                         </ul>
                     </div>
                 )}

                 {result.suggestions && result.suggestions.length > 0 && (
                     <div>
                         <h4 className="text-xs font-semibold text-slate-700 uppercase mb-2">AI Suggestions</h4>
                         <ul className="space-y-2">
                             {result.suggestions.map((s, i) => (
                                 <li key={i} className="text-xs bg-blue-50 text-blue-700 p-2 rounded border border-blue-100 flex gap-2">
                                     <Sparkles className="w-3 h-3 mt-0.5 flex-shrink-0" /> {s}
                                 </li>
                             ))}
                         </ul>
                     </div>
                 )}
             </div>
         )}
      </div>
    </div>
  );
};

export default CompliancePanel;