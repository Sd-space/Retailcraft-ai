import { CanvasElement } from "../types";

export const renderToCanvas = async (
  canvas: HTMLCanvasElement,
  elements: CanvasElement[],
  width: number,
  height: number
) => {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Clear
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  // Sort by zIndex
  const sorted = [...elements].sort((a, b) => a.zIndex - b.zIndex);

  for (const el of sorted) {
    ctx.save();
    
    // Global Alpha for opacity
    ctx.globalAlpha = el.opacity !== undefined ? el.opacity : 1;
    
    // Translation to center of element for rotation
    const centerX = el.x + el.width / 2;
    const centerY = el.y + el.height / 2;
    
    ctx.translate(centerX, centerY);
    ctx.rotate((el.rotation * Math.PI) / 180);
    ctx.translate(-centerX, -centerY);

    if (el.type === "image" && el.src) {
      try {
        const img = await loadImage(el.src);
        ctx.drawImage(img, el.x, el.y, el.width, el.height);
      } catch (e) {
        console.error("Failed to load image for render", e);
      }
    } else if (el.type === "text" && el.text) {
        // Basic text rendering
        ctx.font = `${el.style?.fontWeight || 'normal'} ${el.style?.fontSize || 24}px sans-serif`;
        ctx.fillStyle = el.style?.color || "#000000";
        ctx.fillText(el.text, el.x, el.y + 24); // Simple baseline adjustment
    }
    
    ctx.restore();
  }
};

const loadImage = (src: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
};

export const downloadCanvas = (canvas: HTMLCanvasElement, filename: string) => {
  const link = document.createElement("a");
  link.download = filename;
  // Quality 0.8 to try and keep size down < 500KB if possible, though depends on resolution
  link.href = canvas.toDataURL("image/jpeg", 0.8); 
  link.click();
};

/**
 * Removes the background from an image.
 * Detects the background color from the top-left corner and removes similar pixels.
 * Returns a new base64 string (PNG) with transparency.
 */
export const removeBackground = async (src: string, tolerance = 30): Promise<string> => {
  const img = await loadImage(src);
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return src;

  ctx.drawImage(img, 0, 0);
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;

  // 1. Sample background color from the 4 corners to get a consensus
  // This helps if the object touches one corner but not others.
  const corners = [
      0, // Top-Left
      (img.width - 1) * 4, // Top-Right
      (img.height - 1) * img.width * 4, // Bottom-Left
      (img.width * img.height - 1) * 4 // Bottom-Right
  ];

  // We'll just use Top-Left for now as primary reference, or average if needed.
  // Using Top-Left is standard for "flood fill" style removal.
  const bgR = data[0];
  const bgG = data[1];
  const bgB = data[2];

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    
    // Calculate distance from background color
    const diff = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
    
    // If pixel is similar to background color
    if (diff < tolerance * 3) { // *3 because we sum diffs of R, G, and B
      data[i + 3] = 0; // Set alpha to 0
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL('image/png');
};