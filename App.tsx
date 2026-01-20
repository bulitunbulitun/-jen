
import React, { useState, useRef, useCallback } from 'react';
import { Upload, Download, Trash2, Scissors, Image as ImageIcon, X } from 'lucide-react';

interface ImageFile {
  id: string;
  file: File;
  preview: string;
}

export default function App() {
  const [images, setImages] = useState<ImageFile[]>([]);
  const [cropPercent, setCropPercent] = useState(8);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 上传处理
  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    const newImages = selectedFiles.map(file => ({
      id: Math.random().toString(36).substring(7),
      file,
      preview: URL.createObjectURL(file)
    }));
    setImages(prev => [...prev, ...newImages]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // 单张裁剪逻辑
  const cropImage = (imageUrl: string, percent: number): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(imageUrl);

        const cutHeight = Math.floor(img.height * (percent / 100));
        const finalHeight = img.height - cutHeight;

        canvas.width = img.width;
        canvas.height = finalHeight;

        ctx.drawImage(img, 0, 0, img.width, finalHeight, 0, 0, img.width, finalHeight);
        resolve(canvas.toDataURL('image/jpeg', 0.9));
      };
      img.src = imageUrl;
    });
  };

  // 批量下载
  const handleDownloadAll = async () => {
    setIsProcessing(true);
    try {
      for (let i = 0; i < images.length; i++) {
        const imgData = images[i];
        const processedUrl = await cropImage(imgData.preview, cropPercent);
        
        const link = document.createElement('a');
        link.href = processedUrl;
        link.download = `no-watermark-${imgData.file.name}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        // 稍作停顿，避免浏览器拦截大量弹出下载
        if (i < images.length - 1) {
          await new Promise(r => setTimeout(r, 300));
        }
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const removeImage = (id: string) => {
    setImages(prev => prev.filter(img => img.id !== id));
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 md:p-10">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <header className="flex flex-col md:flex-row items-center justify-between mb-8 bg-white p-6 rounded-3xl shadow-sm border border-slate-200 gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-lg">
              <Scissors size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">批量去水印</h1>
              <p className="text-sm text-slate-500 font-medium">裁剪底部 {cropPercent}% 以移除右下角标识</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6 w-full md:w-auto">
            <div className="flex flex-col gap-1 w-full sm:w-40">
              <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <span>裁剪高度</span>
                <span className="text-blue-600">{cropPercent}%</span>
              </div>
              <input 
                type="range" min="1" max="25" value={cropPercent} 
                onChange={(e) => setCropPercent(parseInt(e.target.value))}
                className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-blue-600"
              />
            </div>
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-semibold transition-all shadow-md active:scale-95"
            >
              <Upload size={18} /> 上传图片
            </button>
            <input type="file" ref={fileInputRef} multiple accept="image/*" onChange={onFileChange} className="hidden" />
          </div>
        </header>

        {images.length === 0 ? (
          <div 
            onClick={() => fileInputRef.current?.click()}
            className="group border-4 border-dashed border-slate-200 rounded-[2.5rem] p-20 flex flex-col items-center justify-center text-slate-400 hover:border-blue-400 hover:bg-blue-50/50 transition-all cursor-pointer bg-white/50"
          >
            <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <ImageIcon size={40} className="text-slate-300 group-hover:text-blue-400" />
            </div>
            <p className="text-xl font-bold text-slate-800">拖拽或点击上传</p>
            <p className="text-sm mt-2 font-medium">支持批量处理，所有操作均在本地完成</p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between px-2">
              <h2 className="font-bold text-slate-500">待处理图片 ({images.length})</h2>
              <div className="flex gap-3">
                <button onClick={() => setImages([])} className="text-sm font-bold text-rose-500 hover:bg-rose-50 px-4 py-2 rounded-xl transition-colors">清空全部</button>
                <button 
                  onClick={handleDownloadAll}
                  disabled={isProcessing}
                  className="flex items-center gap-2 px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white rounded-xl font-bold shadow-lg shadow-blue-200 transition-all"
                >
                  {isProcessing ? "处理中..." : <><Download size={18} /> 批量下载</>}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {images.map(img => (
                <div key={img.id} className="group relative bg-white rounded-3xl shadow-sm border border-slate-200 p-2 hover:shadow-xl hover:-translate-y-1 transition-all">
                  <div className="relative aspect-square rounded-2xl overflow-hidden bg-slate-50">
                    {/* 这里使用 CSS 模拟裁剪预览效果 */}
                    <div className="w-full h-full relative" style={{ height: `${100 - cropPercent}%` }}>
                      <img src={img.preview} className="w-full h-full object-cover" alt="Preview" />
                    </div>
                    {/* 红色指示遮罩显示将被剪掉的部分 */}
                    <div className="absolute bottom-0 w-full bg-rose-500/20 border-t border-rose-500/50" style={{ height: `${cropPercent}%` }} />
                    
                    <button 
                      onClick={() => removeImage(img.id)}
                      className="absolute top-2 right-2 p-1.5 bg-white/90 text-rose-500 rounded-full shadow-md opacity-0 group-hover:opacity-100 hover:bg-rose-500 hover:text-white transition-all"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <div className="p-3">
                    <p className="text-[10px] font-bold text-slate-400 uppercase truncate">{img.file.name}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <footer className="mt-20 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-full border border-slate-200 text-slate-400 text-xs font-semibold shadow-sm">
          <span>纯本地 Canvas 运算</span>
          <span className="w-1 h-1 bg-slate-200 rounded-full"></span>
          <span>隐私受保护</span>
        </div>
      </footer>
    </div>
  );
}
