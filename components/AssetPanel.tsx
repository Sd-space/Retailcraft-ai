import React, { useState } from 'react';
import { Upload, Loader2, Sparkles, Plus, Image as ImageIcon, Wand2, Trash2 } from 'lucide-react';
import { UploadedAsset, AssetAnalysis } from '../types';
import { analyzeAssetWithGemini, generateCreativeComponent } from '../services/geminiService';

interface AssetPanelProps {
  assets: UploadedAsset[];
  onAssetUpload: (asset: UploadedAsset) => void;
  onAddToCanvas: (url: string) => void;
  onAnalyze: (assetId: string, analysis: AssetAnalysis) => void;
  onDeleteAsset: (id: string) => void;
}

const AssetPanel: React.FC<AssetPanelProps> = ({ assets, onAssetUpload, onAddToCanvas, onAnalyze, onDeleteAsset }) => {
  const [activeTab, setActiveTab] = useState<'library' | 'generator'>('library');
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  
  // Generator State
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const url = event.target?.result as string;
      onAssetUpload({
        id: crypto.randomUUID(),
        name: file.name,
        url: url
      });
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async (asset: UploadedAsset) => {
    setAnalyzingId(asset.id);
    try {
      const result = await analyzeAssetWithGemini(asset.url);
      onAnalyze(asset.id, result);
    } catch (e) {
      console.error(e);
      alert("Failed to analyze asset");
    } finally {
      setAnalyzingId(null);
    }
  };

  const handleGenerateAsset = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    setGeneratedImage(null);
    try {
        // Appending instructions to ensure cleaner asset generation
        const enhancedPrompt = `${prompt}. High quality, isolated object on a pure white background, PNG style, commercial photography.`;
        const base64 = await generateCreativeComponent(enhancedPrompt);
        setGeneratedImage(base64);
    } catch (e) {
        alert("Failed to generate image. Please try again.");
    } finally {
        setIsGenerating(false);
    }
  };

  const saveGeneratedAsset = () => {
      if (generatedImage) {
          onAssetUpload({
              id: crypto.randomUUID(),
              name: prompt.slice(0, 15) || "AI Asset",
              url: generatedImage
          });
          setGeneratedImage(null);
          setPrompt("");
          setActiveTab('library');
      }
  };

  const handleDragStart = (e: React.DragEvent, url: string) => {
    e.dataTransfer.setData("imageUrl", url);
    e.dataTransfer.effectAllowed = "copy";
  };

  return (
    <div className="h-full flex flex-col bg-white border-r border-slate-200">
      {/* Sub-tabs */}
      <div className="flex border-b border-slate-100 p-2 gap-2">
          <button 
            onClick={() => setActiveTab('library')}
            className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${activeTab === 'library' ? 'bg-slate-100 text-slate-800' : 'text-slate-500 hover:text-slate-700'}`}
          >
              Library
          </button>
          <button 
            onClick={() => setActiveTab('generator')}
            className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${activeTab === 'generator' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500 hover:text-slate-700'}`}
          >
              AI Generator
          </button>
      </div>

      {activeTab === 'library' ? (
          <>
            <div className="p-4 border-b border-slate-100 flex-shrink-0">
                <label className="flex items-center justify-center w-full h-24 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors group">
                <div className="flex flex-col items-center">
                    <Upload className="w-6 h-6 text-slate-400 mb-2 group-hover:text-indigo-500 transition-colors" />
                    <span className="text-xs text-slate-500">Upload Packshot/Logo</span>
                </div>
                <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                </label>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-6">
                {assets.length === 0 && (
                <div className="text-center text-slate-400 py-8 text-sm">
                    No assets yet.
                </div>
                )}
                
                {assets.map((asset) => (
                <div key={asset.id} className="group relative bg-slate-50 rounded-lg border border-slate-200 p-2 hover:shadow-md transition-all">
                    {/* Delete Button */}
                    <button 
                        onClick={(e) => {
                            e.stopPropagation();
                            onDeleteAsset(asset.id);
                        }}
                        className="absolute top-1 right-1 p-1 bg-white/90 rounded-full text-slate-400 hover:text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-all z-10 shadow-sm border border-slate-100"
                        title="Delete Asset"
                    >
                        <Trash2 className="w-3 h-3" />
                    </button>

                    <div 
                        className="aspect-square bg-white rounded-md overflow-hidden mb-2 relative cursor-grab active:cursor-grabbing pattern-grid" 
                        onClick={() => onAddToCanvas(asset.url)}
                        draggable
                        onDragStart={(e) => handleDragStart(e, asset.url)}
                    >
                    <img src={asset.url} alt={asset.name} className="w-full h-full object-contain pointer-events-none" />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                        <Plus className="text-white drop-shadow-md" />
                    </div>
                    </div>
                    
                    <div className="flex justify-between items-center">
                        <span className="text-xs font-medium text-slate-700 truncate max-w-[100px]">{asset.name}</span>
                        <button 
                        onClick={() => handleAnalyze(asset)}
                        disabled={!!analyzingId || !!asset.analysis}
                        className={`p-1 rounded-full transition-colors ${asset.analysis ? 'text-green-500 bg-green-50' : 'text-slate-400 hover:text-indigo-600 hover:bg-indigo-50'}`}
                        title={asset.analysis ? "Analyzed" : "Analyze with AI"}
                        >
                        {analyzingId === asset.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <Sparkles className="w-4 h-4" />
                        )}
                        </button>
                    </div>

                    {asset.analysis && (
                    <div className="mt-2 pt-2 border-t border-slate-200 text-xs">
                        <div className="flex gap-1 mb-1">
                        {asset.analysis.dominantColors?.map((c, i) => (
                            <div key={i} className="w-3 h-3 rounded-full border border-slate-200" style={{backgroundColor: c}} title={c} />
                        ))}
                        </div>
                        <p className="text-slate-500 capitalize">{asset.analysis.mood}</p>
                    </div>
                    )}
                </div>
                ))}
            </div>
          </>
      ) : (
          <div className="flex flex-col h-full p-4">
              <div className="mb-4">
                  <h3 className="text-sm font-semibold text-slate-800 mb-2">Describe Asset</h3>
                  <textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="E.g., A red circular sale tag, a splash of water, a podium..."
                    className="w-full h-24 p-3 text-xs border border-slate-600 bg-slate-800 text-white rounded-lg focus:ring-2 focus:ring-indigo-500 resize-none mb-3"
                  />
                  <p className="text-[10px] text-slate-500 mb-2 italic">Tip: AI will generate isolated objects on white background for easier editing.</p>
                  <button
                    onClick={handleGenerateAsset}
                    disabled={isGenerating || !prompt}
                    className="w-full py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-md text-xs font-medium flex items-center justify-center gap-2"
                  >
                      {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                      Generate Asset
                  </button>
              </div>

              <div className="flex-1 border-t border-slate-100 pt-4 overflow-y-auto">
                  {generatedImage ? (
                      <div className="space-y-3 animate-in fade-in duration-300">
                          <div className="text-xs font-medium text-slate-500 uppercase">Result</div>
                          <div 
                             className="aspect-square rounded-lg border border-slate-200 bg-white overflow-hidden relative cursor-grab active:cursor-grabbing"
                             draggable
                             onDragStart={(e) => handleDragStart(e, generatedImage)}
                             onClick={() => onAddToCanvas(generatedImage)}
                          >
                              <img src={generatedImage} className="w-full h-full object-contain" alt="Generated" />
                          </div>
                          <div className="flex gap-2">
                              <button 
                                onClick={() => onAddToCanvas(generatedImage)}
                                className="flex-1 py-2 bg-indigo-50 text-indigo-700 text-xs font-medium rounded hover:bg-indigo-100"
                              >
                                  Add to Canvas
                              </button>
                              <button 
                                onClick={saveGeneratedAsset}
                                className="flex-1 py-2 bg-slate-100 text-slate-700 text-xs font-medium rounded hover:bg-slate-200"
                              >
                                  Save to Library
                              </button>
                          </div>
                      </div>
                  ) : (
                      <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-2">
                          <ImageIcon className="w-8 h-8 opacity-50" />
                          <p className="text-xs text-center">Generated assets will appear here.</p>
                      </div>
                  )}
              </div>
          </div>
      )}
    </div>
  );
};

export default AssetPanel;