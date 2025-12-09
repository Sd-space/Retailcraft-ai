
import React, { useRef, useState, useEffect } from 'react';
import { CanvasElement } from '../types';
import { 
    Trash2, RotateCw, ArrowUp, ArrowDown, Eraser, Grid, 
    Undo, Redo, Copy, AlignLeft, AlignCenter, AlignRight,
    AlignStartVertical, AlignCenterVertical, AlignEndVertical,
    Type, ChevronsUp, ChevronsDown, Palette, Plus
} from 'lucide-react';
import { removeBackground } from '../utils/canvasUtils';

interface EditorCanvasProps {
  elements: CanvasElement[];
  setElements: (elements: CanvasElement[]) => void;
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
  canvasWidth: number;
  canvasHeight: number;
  onDropElement: (url: string, type: 'image', x: number, y: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onDuplicate: () => void;
  onAddText: () => void;
}

const SNAP_THRESHOLD = 10;
const GRID_SIZE = 50;

const EditorCanvas: React.FC<EditorCanvasProps> = ({
  elements,
  setElements,
  selectedId,
  setSelectedId,
  canvasWidth,
  canvasHeight,
  onDropElement,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onDuplicate,
  onAddText
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Interaction State
  const [isDragging, setIsDragging] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [elementStart, setElementStart] = useState({ x: 0, y: 0 });
  const [isProcessingBg, setIsProcessingBg] = useState(false);
  
  // Resize State
  const [resizeState, setResizeState] = useState<{
    isResizing: boolean;
    handle: string | null;
    startPos: { x: number, y: number };
    startDims: { x: number, y: number, width: number, height: number, fontSize?: number };
  }>({ 
    isResizing: false, 
    handle: null, 
    startPos: { x: 0, y: 0 }, 
    startDims: { x: 0, y: 0, width: 0, height: 0 } 
  });

  const selectedElement = elements.find(el => el.id === selectedId);

  // --- Handlers ---

  const handleMouseDown = (e: React.MouseEvent, id: string) => {
    e.preventDefault(); // Prevent default text selection
    e.stopPropagation(); // Crucial: Stop bubbling to container click
    
    setSelectedId(id);
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
    
    const el = elements.find(el => el.id === id);
    if (el) {
      setElementStart({ x: el.x, y: el.y });
    }
  };

  const handleResizeStart = (e: React.MouseEvent, handle: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!selectedElement) return;
    
    setResizeState({
        isResizing: true,
        handle,
        startPos: { x: e.clientX, y: e.clientY },
        startDims: { 
            x: selectedElement.x, 
            y: selectedElement.y, 
            width: selectedElement.width, 
            height: selectedElement.height,
            fontSize: selectedElement.style?.fontSize
        }
    });
  };

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setElements(elements.filter(el => el.id !== id));
    if (selectedId === id) setSelectedId(null);
  };
  
  const handleRotate = (e: React.MouseEvent) => {
     e.stopPropagation();
     if (!selectedId) return;
     const newElements = elements.map(el => {
         if (el.id === selectedId) {
             return { ...el, rotation: (el.rotation + 90) % 360 };
         }
         return el;
     });
     setElements(newElements);
  };

  const handleLayer = (direction: 'up' | 'down') => {
      if (!selectedId) return;
      const newElements = [...elements];
      const index = newElements.findIndex(el => el.id === selectedId);
      if (index === -1) return;
      
      const currentZ = newElements[index].zIndex;
      const newZ = direction === 'up' ? currentZ + 1 : Math.max(0, currentZ - 1);
      newElements[index] = { ...newElements[index], zIndex: newZ };
      setElements(newElements);
  };

  const handleLayerExtreme = (direction: 'front' | 'back') => {
      if (!selectedId) return;
      const zIndices = elements.map(el => el.zIndex);
      const maxZ = Math.max(...zIndices, 0);
      const minZ = Math.min(...zIndices, 0);

      const newElements = elements.map(el => {
          if (el.id === selectedId) {
             return { ...el, zIndex: direction === 'front' ? maxZ + 1 : minZ - 1 };
          }
          return el;
      });
      setElements(newElements);
  };

  const handleOpacity = (value: number) => {
      if (!selectedId) return;
      setElements(elements.map(el => el.id === selectedId ? { ...el, opacity: value } : el));
  };

  const handleAlign = (alignment: string) => {
      if (!selectedId) return;
      setElements(elements.map(el => {
          if (el.id === selectedId) {
              let newX = el.x;
              let newY = el.y;
              switch(alignment) {
                  case 'left': newX = 0; break;
                  case 'center-h': newX = (canvasWidth - el.width) / 2; break;
                  case 'right': newX = canvasWidth - el.width; break;
                  case 'top': newY = 0; break;
                  case 'center-v': newY = (canvasHeight - el.height) / 2; break;
                  case 'bottom': newY = canvasHeight - el.height; break;
              }
              return { ...el, x: newX, y: newY };
          }
          return el;
      }));
  };

  const handleRemoveBg = async () => {
      if (!selectedElement || selectedElement.type !== 'image' || !selectedElement.src) return;

      setIsProcessingBg(true);
      try {
          const newSrc = await removeBackground(selectedElement.src);
          setElements(elements.map(el => el.id === selectedId ? { ...el, src: newSrc } : el));
      } catch (err) {
          console.error(err);
      } finally {
          setIsProcessingBg(false);
      }
  };

  const handleUpdateText = (text: string) => {
      if (!selectedId) return;
      setElements(elements.map(el => el.id === selectedId ? { ...el, text } : el));
  };

  const handleUpdateTextColor = (color: string) => {
      if (!selectedId) return;
      setElements(elements.map(el => el.id === selectedId ? { 
          ...el, 
          style: { ...(el.style || {}), color } 
      } : el));
  };

  const handleUpdateFontSize = (sizeStr: string) => {
      if (!selectedId) return;
      const fontSize = parseInt(sizeStr) || 24;
      setElements(elements.map(el => el.id === selectedId ? { 
          ...el, 
          style: { ...(el.style || {}), fontSize } 
      } : el));
  };

  const handleDrop = (e: React.DragEvent) => {
      e.preventDefault();
      const imageUrl = e.dataTransfer.getData("imageUrl");
      if (imageUrl && containerRef.current) {
          const rect = containerRef.current.getBoundingClientRect();
          // Adjust for scrolling in parent
          const scaleX = canvasWidth / rect.width;
          const scaleY = canvasHeight / rect.height;
          
          const x = (e.clientX - rect.left) * scaleX - 100;
          const y = (e.clientY - rect.top) * scaleY - 100;
          
          onDropElement(imageUrl, 'image', x, y);
      }
  };

  // --- Effects for Global Mouse Events ---

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (resizeState.isResizing) {
          const dx = e.clientX - resizeState.startPos.x;
          const dy = e.clientY - resizeState.startPos.y;
          const { x, y, width, height, fontSize } = resizeState.startDims;
          const handle = resizeState.handle;

          let newX = x;
          let newY = y;
          let newW = width;
          let newH = height;

          if (handle?.includes('e')) newW = Math.max(20, width + dx);
          if (handle?.includes('s')) newH = Math.max(20, height + dy);
          if (handle?.includes('w')) {
              newW = Math.max(20, width - dx);
              newX = x + (width - newW);
          }
          if (handle?.includes('n')) {
              newH = Math.max(20, height - dy);
              newY = y + (height - newH);
          }

          // Special logic for Text Resizing
          let newStyle = selectedElement?.style;
          if (selectedElement?.type === 'text' && fontSize) {
              // Scale font size based on height change ratio
              // Use simplified aspect ratio preservation for text to avoid squashing
              if (handle?.length === 2) { // Corner handles
                 const ratio = newH / height;
                 const newSize = Math.max(8, Math.round(fontSize * ratio));
                 newStyle = { ...newStyle, fontSize: newSize };
              }
          }

          setElements(elements.map(el => {
              if (el.id === selectedId) {
                  return { ...el, x: newX, y: newY, width: newW, height: newH, style: newStyle || el.style };
              }
              return el;
          }));
          return;
      }

      if (isDragging && selectedId) {
        const dx = e.clientX - dragStart.x;
        const dy = e.clientY - dragStart.y;
        let nextX = elementStart.x + dx;
        let nextY = elementStart.y + dy;

        if (showGrid) {
            // Magnetic snap to edges
            if (Math.abs(nextX % GRID_SIZE) < SNAP_THRESHOLD) nextX = Math.round(nextX / GRID_SIZE) * GRID_SIZE;
            if (Math.abs(nextY % GRID_SIZE) < SNAP_THRESHOLD) nextY = Math.round(nextY / GRID_SIZE) * GRID_SIZE;
        }

        setElements(elements.map(el => {
            if (el.id === selectedId) {
                return { ...el, x: nextX, y: nextY };
            }
            return el;
        }));
      }
    };

    const handleMouseUp = () => {
      if (isDragging || resizeState.isResizing) {
          setIsDragging(false);
          setResizeState(prev => ({ ...prev, isResizing: false }));
      }
    };

    if (isDragging || resizeState.isResizing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, resizeState, selectedId, dragStart, elementStart, elements, showGrid]);


  return (
    <div className="flex flex-col items-center h-full w-full overflow-hidden">
        {/* Enhanced Toolbar */}
        <div className="h-14 w-full bg-white border-b border-slate-200 flex items-center px-4 gap-3 flex-shrink-0 z-20 overflow-x-auto shadow-sm">
            {/* History Controls */}
            <div className="flex items-center gap-1">
                <button onClick={onUndo} disabled={!canUndo} className="p-1.5 rounded hover:bg-slate-100 disabled:opacity-30" title="Undo"><Undo className="w-4 h-4" /></button>
                <button onClick={onRedo} disabled={!canRedo} className="p-1.5 rounded hover:bg-slate-100 disabled:opacity-30" title="Redo"><Redo className="w-4 h-4" /></button>
            </div>
            
            <div className="w-[1px] h-6 bg-slate-200" />
            
            <button 
                onClick={onAddText}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors whitespace-nowrap"
            >
                <Type className="w-4 h-4" /> Add Text
            </button>

            <button 
                onClick={() => setShowGrid(!showGrid)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${showGrid ? 'bg-slate-100 text-slate-800' : 'text-slate-500 hover:bg-slate-50'}`}
            >
                <Grid className="w-3 h-3" /> Grid
            </button>

            {selectedElement && (
                <>
                    <div className="w-[1px] h-6 bg-slate-200" />
                    
                    {/* Layer & Duplicate */}
                    <div className="flex items-center gap-1">
                        <button onClick={() => handleLayerExtreme('front')} className="p-1.5 rounded hover:bg-slate-100 text-slate-600" title="Bring to Front"><ChevronsUp className="w-4 h-4" /></button>
                        <button onClick={() => handleLayer('up')} className="p-1.5 rounded hover:bg-slate-100 text-slate-600" title="Bring Forward"><ArrowUp className="w-4 h-4" /></button>
                        <button onClick={() => handleLayer('down')} className="p-1.5 rounded hover:bg-slate-100 text-slate-600" title="Send Backward"><ArrowDown className="w-4 h-4" /></button>
                        <button onClick={() => handleLayerExtreme('back')} className="p-1.5 rounded hover:bg-slate-100 text-slate-600" title="Send to Back"><ChevronsDown className="w-4 h-4" /></button>
                    </div>

                    <div className="flex items-center gap-2 px-2 border-l border-r border-slate-200 mx-1">
                        <span className="text-xs text-slate-500">Opacity</span>
                        <input 
                            type="range" 
                            min="0" 
                            max="1" 
                            step="0.05" 
                            value={selectedElement.opacity ?? 1} 
                            onChange={(e) => handleOpacity(parseFloat(e.target.value))}
                            className="w-16 h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                        />
                    </div>

                    <button onClick={onDuplicate} className="p-1.5 rounded hover:bg-slate-100 text-slate-600" title="Duplicate"><Copy className="w-4 h-4" /></button>

                    <div className="w-[1px] h-6 bg-slate-200" />

                    {/* Alignment */}
                    <div className="flex items-center gap-1">
                         <button onClick={() => handleAlign('left')} className="p-1.5 rounded hover:bg-slate-100 text-slate-600"><AlignLeft className="w-4 h-4" /></button>
                         <button onClick={() => handleAlign('center-h')} className="p-1.5 rounded hover:bg-slate-100 text-slate-600"><AlignCenter className="w-4 h-4" /></button>
                         <button onClick={() => handleAlign('right')} className="p-1.5 rounded hover:bg-slate-100 text-slate-600"><AlignRight className="w-4 h-4" /></button>
                         <div className="w-[1px] h-3 bg-slate-200 mx-1" />
                         <button onClick={() => handleAlign('top')} className="p-1.5 rounded hover:bg-slate-100 text-slate-600"><AlignStartVertical className="w-4 h-4" /></button>
                         <button onClick={() => handleAlign('center-v')} className="p-1.5 rounded hover:bg-slate-100 text-slate-600"><AlignCenterVertical className="w-4 h-4" /></button>
                         <button onClick={() => handleAlign('bottom')} className="p-1.5 rounded hover:bg-slate-100 text-slate-600"><AlignEndVertical className="w-4 h-4" /></button>
                    </div>

                    <div className="w-[1px] h-6 bg-slate-200" />

                    {/* Text Editing (Only for text) */}
                    {selectedElement.type === 'text' && (
                        <div className="flex items-center gap-2 bg-slate-50 p-1 rounded-md border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
                            <input 
                                type="text" 
                                value={selectedElement.text || ''} 
                                onChange={(e) => handleUpdateText(e.target.value)}
                                className="w-32 h-7 text-xs border border-slate-600 bg-slate-800 text-white rounded px-2 focus:ring-1 focus:ring-indigo-500 placeholder-slate-400"
                                placeholder="Edit text..."
                            />
                            
                            {/* Color Picker */}
                            <div className="relative group">
                                <label className="w-6 h-6 rounded border border-slate-300 shadow-sm cursor-pointer hover:scale-105 transition-transform flex items-center justify-center overflow-hidden" style={{backgroundColor: selectedElement.style?.color || 'black'}} title="Text Color">
                                    <input 
                                        type="color" 
                                        value={selectedElement.style?.color || '#000000'}
                                        onChange={(e) => handleUpdateTextColor(e.target.value)}
                                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                    />
                                </label>
                            </div>

                            {/* Font Size */}
                             <div className="flex items-center gap-1 bg-white border border-slate-300 rounded px-1">
                                <span className="text-[10px] text-slate-400">px</span>
                                <input 
                                    type="number" 
                                    min="8"
                                    max="200"
                                    value={selectedElement.style?.fontSize || 24}
                                    onChange={(e) => handleUpdateFontSize(e.target.value)}
                                    className="w-10 h-7 text-xs border-none focus:ring-0 text-center p-0"
                                    title="Font Size"
                                />
                             </div>
                        </div>
                    )}

                    {/* Image Tools */}
                    {selectedElement.type === 'image' && (
                        <button 
                            onClick={handleRemoveBg}
                            disabled={isProcessingBg}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                                isProcessingBg ? 'bg-slate-100 text-slate-400' : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                            }`}
                        >
                            {isProcessingBg ? <div className="w-3 h-3 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" /> : <Eraser className="w-3 h-3" />}
                            Remove BG
                        </button>
                    )}

                    <div className="flex-1" />
                    <button 
                        onClick={(e) => handleDelete(e, selectedElement.id)} 
                        className="p-1.5 hover:bg-red-50 text-red-500 rounded ml-2" 
                        title="Delete"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </>
            )}
        </div>

      <div className="flex-1 w-full bg-slate-100 overflow-auto flex items-center justify-center p-8 relative">
        <div 
            ref={containerRef}
            className="bg-white shadow-2xl relative transition-all"
            style={{ 
                width: canvasWidth, 
                height: canvasHeight,
                backgroundImage: showGrid ? 'radial-gradient(#e5e7eb 1px, transparent 1px)' : 'none',
                backgroundSize: `${GRID_SIZE}px ${GRID_SIZE}px`
            }}
            onClick={(e) => {
                // Only deselect if clicking the canvas directly
                if (e.target === containerRef.current) {
                    setSelectedId(null);
                }
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
        >
            {elements.sort((a,b) => a.zIndex - b.zIndex).map((el) => {
                const isSelected = selectedId === el.id;
                
                return (
                    <div
                        key={el.id}
                        className={`absolute select-none group hover:cursor-grab active:cursor-grabbing`}
                        style={{
                            left: el.x,
                            top: el.y,
                            width: el.width,
                            height: el.height,
                            transform: `rotate(${el.rotation}deg)`,
                            zIndex: el.zIndex,
                            opacity: el.opacity ?? 1,
                            cursor: isDragging && isSelected ? 'grabbing' : 'grab'
                        }}
                        onMouseDown={(e) => handleMouseDown(e, el.id)}
                    >
                        {el.type === 'image' && (
                        <img 
                            src={el.src} 
                            className="w-full h-full object-fill pointer-events-none" 
                            alt="canvas-element"
                        />
                        )}
                        {el.type === 'text' && (
                        <div 
                            className="w-full h-full flex items-center justify-center text-center whitespace-nowrap pointer-events-none"
                            style={{
                                color: el.style?.color || 'black',
                                fontSize: el.style?.fontSize || 24,
                                fontWeight: el.style?.fontWeight || 'bold'
                            }}
                        >
                            {el.text}
                        </div>
                        )}

                        {/* Selection Box */}
                        {isSelected && (
                        <div className="absolute -inset-1 border-2 border-indigo-500 rounded-sm pointer-events-none">
                            {/* Rotate Handle */}
                            <div 
                                className="absolute -top-8 left-1/2 -translate-x-1/2 w-6 h-6 bg-white border border-slate-300 rounded-full flex items-center justify-center cursor-pointer hover:bg-slate-50 pointer-events-auto"
                                onMouseDown={handleRotate}
                                title="Rotate"
                            >
                                <RotateCw className="w-3 h-3 text-slate-600" />
                            </div>

                            {/* Resize Handles */}
                            {['nw', 'ne', 'sw', 'se'].map((h) => (
                                <div 
                                    key={h}
                                    className={`absolute w-3 h-3 bg-white border-2 border-indigo-500 rounded-full pointer-events-auto hover:scale-125 transition-transform z-50
                                        ${h === 'nw' ? '-top-1.5 -left-1.5 cursor-nw-resize' : ''}
                                        ${h === 'ne' ? '-top-1.5 -right-1.5 cursor-ne-resize' : ''}
                                        ${h === 'sw' ? '-bottom-1.5 -left-1.5 cursor-sw-resize' : ''}
                                        ${h === 'se' ? '-bottom-1.5 -right-1.5 cursor-se-resize' : ''}
                                    `}
                                    onMouseDown={(e) => handleResizeStart(e, h)}
                                />
                            ))}
                        </div>
                        )}
                    </div>
                );
            })}
            
            {elements.length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center text-slate-300 pointer-events-none flex-col gap-2">
                    <Grid className="w-12 h-12 opacity-20" />
                    <span className="text-sm font-medium">Drag Assets, Add Text, or Generate Layout</span>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default EditorCanvas;
