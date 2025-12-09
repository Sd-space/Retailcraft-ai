
import React, { useState, useRef, useEffect } from 'react';
import { Download, LayoutTemplate, Layers, Palette } from 'lucide-react';
import AssetPanel from './components/AssetPanel';
import CompliancePanel from './components/CompliancePanel';
import EditorCanvas from './components/EditorCanvas';
import GenerationPanel from './components/GenerationPanel';
import { UploadedAsset, CanvasElement, AssetAnalysis, LayoutElement, CanvasSize } from './types';
import { renderToCanvas, downloadCanvas } from './utils/canvasUtils';

export default function App() {
  const [assets, setAssets] = useState<UploadedAsset[]>([]);
  
  // History Management
  const [history, setHistory] = useState<CanvasElement[][]>([[]]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'assets' | 'generate'>('assets');
  
  // Lifted state
  const [complianceRules, setComplianceRules] = useState("");
  const [canvasSize, setCanvasSize] = useState<CanvasSize>({ name: 'Instagram (1:1)', width: 600, height: 600 });

  // Wrapper for setCanvasElements to handle history
  const setCanvasElements = (newElementsOrUpdater: CanvasElement[] | ((prev: CanvasElement[]) => CanvasElement[])) => {
      let newElements: CanvasElement[];
      const currentElements = history[historyIndex];

      if (typeof newElementsOrUpdater === 'function') {
          newElements = newElementsOrUpdater(currentElements);
      } else {
          newElements = newElementsOrUpdater;
      }

      // Check if actually changed to avoid duplicate history states
      if (JSON.stringify(newElements) === JSON.stringify(currentElements)) return;

      const newHistory = history.slice(0, historyIndex + 1);
      newHistory.push(newElements);
      
      // Limit history size to 50
      if (newHistory.length > 50) newHistory.shift();
      
      setHistory(newHistory);
      setHistoryIndex(newHistory.length - 1);
  };

  const undo = () => {
      if (historyIndex > 0) {
          setHistoryIndex(historyIndex - 1);
          setSelectedElementId(null);
      }
  };

  const redo = () => {
      if (historyIndex < history.length - 1) {
          setHistoryIndex(historyIndex + 1);
          setSelectedElementId(null);
      }
  };

  const currentElements = history[historyIndex];

  const handleAssetUpload = (asset: UploadedAsset) => {
    setAssets(prev => [...prev, asset]);
  };

  const handleDeleteAsset = (id: string) => {
    setAssets(prev => prev.filter(a => a.id !== id));
  };

  const handleAssetAnalysis = (id: string, analysis: AssetAnalysis) => {
    setAssets(prev => prev.map(a => a.id === id ? { ...a, analysis } : a));
  };

  const addElementToCanvas = (src: string, type: 'image' = 'image', x?: number, y?: number) => {
    const newElement: CanvasElement = {
      id: crypto.randomUUID(),
      type,
      src,
      x: x !== undefined ? x : canvasSize.width / 2 - 100,
      y: y !== undefined ? y : canvasSize.height / 2 - 100,
      width: 200,
      height: 200,
      rotation: 0,
      zIndex: currentElements.length + 1,
      opacity: 1,
    };
    setCanvasElements([...currentElements, newElement]);
    setSelectedElementId(newElement.id);
  };

  const handleAddText = () => {
      const newElement: CanvasElement = {
          id: crypto.randomUUID(),
          type: 'text',
          text: 'Double click to edit',
          x: canvasSize.width / 2 - 100,
          y: canvasSize.height / 2 - 20,
          width: 200,
          height: 50,
          rotation: 0,
          zIndex: currentElements.length + 1,
          opacity: 1,
          style: {
              color: '#000000',
              fontSize: 32,
              fontWeight: 'bold'
          }
      };
      setCanvasElements([...currentElements, newElement]);
      setSelectedElementId(newElement.id);
  };

  const handleDuplicate = () => {
      if (!selectedElementId) return;
      const el = currentElements.find(e => e.id === selectedElementId);
      if (el) {
          const newEl = {
              ...el,
              id: crypto.randomUUID(),
              x: el.x + 20,
              y: el.y + 20,
              zIndex: currentElements.length + 1
          };
          setCanvasElements([...currentElements, newEl]);
          setSelectedElementId(newEl.id);
      }
  };

  const handleApplyLayout = (layoutItems: LayoutElement[]) => {
    const availableAssets = [...assets];
    
    const newElements: CanvasElement[] = layoutItems.map((item, index) => {
        let src = '';
        if (item.type === 'image') {
            const asset = assets.find(a => a.id === item.assetId);
            if (asset) {
                src = asset.url;
            } else if (availableAssets.length > 0) {
                // Fallback to available assets if ID mismatch from AI
                src = availableAssets[index % availableAssets.length].url;
            }
        }

        return {
            id: crypto.randomUUID(),
            type: item.type,
            src: src,
            text: item.text,
            x: item.x,
            y: item.y,
            width: item.width,
            height: item.height,
            rotation: 0,
            zIndex: item.zIndex || index + 1,
            opacity: 1,
            style: {
                color: item.color,
                fontSize: item.fontSize,
                fontWeight: item.fontWeight
            }
        };
    }).filter(el => el.type !== 'image' || el.src); 

    setCanvasElements(newElements);
    setSelectedElementId(null);
  };

  const handleExport = async () => {
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvasSize.width;
    tempCanvas.height = canvasSize.height;
    await renderToCanvas(tempCanvas, currentElements, canvasSize.width, canvasSize.height);
    downloadCanvas(tempCanvas, `retail-creative-${canvasSize.name.toLowerCase()}.png`);
  };

  const handleSizeChange = (newSize: CanvasSize) => {
      setCanvasSize(newSize);
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50">
      {/* Header */}
      <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6 z-10">
        <div className="flex items-center gap-2">
            <div className="bg-indigo-600 rounded p-1">
                <LayoutTemplate className="w-5 h-5 text-white" />
            </div>
            <h1 className="font-bold text-lg text-slate-800 tracking-tight">RetailCraft <span className="text-indigo-600">AI</span></h1>
        </div>
        
        {/* Dimensions Indicator */}
        <div className="flex items-center gap-2 bg-slate-100 px-3 py-1 rounded text-xs text-slate-600 font-mono border border-slate-200">
            <span>{canvasSize.name}</span>
            <span className="text-slate-400">|</span>
            <span>{canvasSize.width} x {canvasSize.height}</span>
        </div>

        <div className="flex items-center gap-4">
            <button 
                onClick={handleExport}
                className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-1.5 rounded-md text-sm font-medium flex items-center gap-2 transition-colors"
            >
                <Download className="w-4 h-4" /> Export
            </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Left Sidebar */}
        <div className="w-80 flex flex-col bg-white border-r border-slate-200 z-10 shadow-sm flex-shrink-0">
            {/* Sidebar Tabs */}
            <div className="flex border-b border-slate-200">
                <button 
                    onClick={() => setActiveTab('assets')}
                    className={`flex-1 py-3 text-xs font-medium uppercase tracking-wide flex items-center justify-center gap-2 border-b-2 transition-colors ${activeTab === 'assets' ? 'border-indigo-600 text-indigo-600 bg-indigo-50/50' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                >
                    <Layers className="w-4 h-4" /> Assets
                </button>
                <button 
                    onClick={() => setActiveTab('generate')}
                    className={`flex-1 py-3 text-xs font-medium uppercase tracking-wide flex items-center justify-center gap-2 border-b-2 transition-colors ${activeTab === 'generate' ? 'border-purple-600 text-purple-600 bg-purple-50/50' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                >
                    <Palette className="w-4 h-4" /> Layouts
                </button>
            </div>
            
            <div className="flex-1 overflow-hidden">
                {activeTab === 'assets' ? (
                    <AssetPanel 
                        assets={assets} 
                        onAssetUpload={handleAssetUpload} 
                        onAddToCanvas={addElementToCanvas}
                        onAnalyze={handleAssetAnalysis}
                        onDeleteAsset={handleDeleteAsset}
                    />
                ) : (
                    <GenerationPanel 
                        assets={assets}
                        rules={complianceRules}
                        canvasSize={canvasSize}
                        onApplyLayout={handleApplyLayout}
                        onSizeChange={handleSizeChange}
                    />
                )}
            </div>
        </div>

        {/* Center Canvas Area */}
        <div className="flex-1 bg-slate-100 overflow-auto relative">
            <EditorCanvas 
                elements={currentElements}
                setElements={setCanvasElements}
                selectedId={selectedElementId}
                setSelectedId={setSelectedElementId}
                canvasWidth={canvasSize.width}
                canvasHeight={canvasSize.height}
                onDropElement={addElementToCanvas}
                onUndo={undo}
                onRedo={redo}
                canUndo={historyIndex > 0}
                canRedo={historyIndex < history.length - 1}
                onDuplicate={handleDuplicate}
                onAddText={handleAddText}
            />
        </div>

        {/* Right Sidebar - Compliance */}
        <div className="w-80 bg-white border-l border-slate-200 z-10 shadow-sm flex-shrink-0">
            <CompliancePanel 
                elements={currentElements}
                rules={complianceRules}
                onRulesChange={setComplianceRules}
            />
        </div>
      </div>
    </div>
  );
}
