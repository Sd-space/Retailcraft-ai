
import React, { useState } from 'react';
import { LayoutDashboard, Check, Loader2, Maximize } from 'lucide-react';
import { generateLayoutDrafts } from '../services/geminiService';
import { UploadedAsset, LayoutElement, LayoutDraft, CanvasSize } from '../types';

interface GenerationPanelProps {
    assets: UploadedAsset[];
    rules: string;
    canvasSize: CanvasSize;
    onApplyLayout: (layout: LayoutElement[]) => void;
    onSizeChange: (size: CanvasSize) => void;
}

const PRESET_SIZES: CanvasSize[] = [
    { name: 'Instagram (1:1)', width: 600, height: 600 },
    { name: 'Facebook (1.91:1)', width: 600, height: 314 },
    { name: 'Stories (9:16)', width: 337, height: 600 },
];

const GenerationPanel: React.FC<GenerationPanelProps> = ({ assets, rules, canvasSize, onApplyLayout, onSizeChange }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [drafts, setDrafts] = useState<LayoutDraft[]>([]);

  const handleGenerate = async () => {
    if (assets.length === 0) {
        alert("Please upload and analyze at least one asset first.");
        return;
    }
    
    setIsGenerating(true);
    try {
      const generatedDrafts = await generateLayoutDrafts(assets, rules, canvasSize.width, canvasSize.height);
      setDrafts(generatedDrafts);
    } catch (e) {
      console.error(e);
      alert("Failed to generate layouts. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
       <div className="p-4 border-b border-slate-100">
        <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
            <LayoutDashboard className="w-4 h-4" /> 2. Layout & Size
        </h2>
        
        <div className="space-y-4">
            {/* Auto-Size Selector */}
            <div>
                <label className="text-xs font-medium text-slate-700 mb-2 block">Target Platform & Size</label>
                <div className="grid grid-cols-1 gap-2">
                    {PRESET_SIZES.map(size => (
                        <button
                            key={size.name}
                            onClick={() => onSizeChange(size)}
                            className={`flex items-center justify-between px-3 py-2 text-xs rounded-md border transition-all ${
                                canvasSize.name === size.name 
                                ? 'bg-indigo-50 border-indigo-500 text-indigo-700 font-medium' 
                                : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                            }`}
                        >
                            <span>{size.name}</span>
                            {canvasSize.name === size.name && <Check className="w-3 h-3" />}
                        </button>
                    ))}
                </div>
            </div>

            <button 
                onClick={handleGenerate}
                disabled={isGenerating}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white rounded-md text-sm font-medium transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
                {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Maximize className="w-4 h-4" />}
                Generate Drafts
            </button>
        </div>
       </div>

       <div className="flex-1 overflow-y-auto p-4">
           {drafts.length === 0 && !isGenerating && (
                <div className="text-center text-slate-400 py-8 text-xs">
                    Select a size and click Generate to see AI layout proposals.
                </div>
           )}

           {isGenerating && (
               <div className="flex flex-col items-center justify-center py-12 text-slate-400 space-y-3">
                   <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
                   <p className="text-xs">Creating layouts based on your assets & rules...</p>
               </div>
           )}

           <div className="grid grid-cols-1 gap-4">
               {drafts.map((draft, idx) => (
                   <div 
                        key={idx} 
                        className="group cursor-pointer border border-slate-200 rounded-lg p-2 hover:border-indigo-500 hover:shadow-md transition-all"
                        onClick={() => onApplyLayout(draft.elements || [])}
                   >
                       <div className="aspect-video bg-slate-100 mb-2 rounded overflow-hidden relative flex items-center justify-center">
                           {/* Mini Preview Placeholder */}
                           <div className="text-xs text-slate-400 text-center px-4">
                               <p className="font-semibold text-slate-600 mb-1">{draft.name}</p>
                               <p>{draft.elements?.length || 0} elements</p>
                           </div>
                           <div className="absolute inset-0 bg-indigo-600/0 group-hover:bg-indigo-600/5 transition-colors" />
                       </div>
                       <div className="flex justify-between items-center px-1">
                            <span className="text-xs font-medium text-slate-700">{draft.name}</span>
                            <span className="text-[10px] text-slate-400">Click to apply</span>
                       </div>
                   </div>
               ))}
           </div>
       </div>
    </div>
  );
};

export default GenerationPanel;
