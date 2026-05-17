"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import {
  Upload, FileText, Download, CheckCircle2,
  AlertCircle, Loader2, Lock, Zap, Sparkles,
  ChevronRight, RotateCcw, Moon, Sun, Scissors,
  Combine, GripVertical, X, File, Image, ImageDown,
  ArrowUp, ArrowDown
} from "lucide-react";
import { compressPdf, formatBytes, compressionRatio, type CompressResult } from "@/lib/pdf";
import { mergePdfs, type MergeResult } from "@/lib/pdf-merge";
import { splitPdf, type SplitResult } from "@/lib/pdf-split";
import { imagesToPdf, type ImageToPdfResult } from "@/lib/pdf-image";
import { pdfToImages, cleanupImageUrls, type PdfToImageResult } from "@/lib/pdf-to-image";

type Tool = "compress" | "merge" | "split" | "image" | "pdftoimage";
type Theme = "dark" | "light";

// ── Shared helpers ──

function downloadBlob(data: Uint8Array, name: string) {
  const blob = new Blob([data as BlobPart], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ── Main ──

export default function Home() {
  const [theme, setTheme] = useState<Theme>("dark");
  const [tool, setTool] = useState<Tool>("compress");

  useEffect(() => {
    const saved = localStorage.getItem("pdfpress-theme") as Theme | null;
    if (saved) {
      setTheme(saved);
      document.documentElement.setAttribute("data-theme", saved);
    }
  }, []);

  const toggleTheme = useCallback(() => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("pdfpress-theme", next);
  }, [theme]);

  return (
    <div className="flex-1 flex flex-col bg-glow">
      {/* Header */}
      <header className="relative z-10 border-b" style={{borderColor: "var(--header-border)"}}>
        <div className="max-w-xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/25 transition-transform duration-300 hover:scale-105">
              <FileText className="w-[18px] h-[18px] text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[17px] tracking-tight" style={{color: "var(--text-primary)"}}>
                  PDFPress
                </span>
                <span className="px-2 py-0.5 text-[9px] font-medium rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/15 leading-none">
                  纯浏览器
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 text-[11px] px-2.5 py-1.5 rounded-lg" style={{color: "var(--text-tertiary)", background: "var(--card-bg)", border: "1px solid var(--glass-border)"}}>
              <Lock className="w-3 h-3" />
              <span>不上传服务器</span>
            </div>
            <button
              onClick={toggleTheme}
              className="theme-toggle"
              aria-label="切换主题"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 flex items-start justify-center px-4 sm:px-6 py-8 sm:py-12">
        <div className="w-full max-w-lg">
          {/* Tool tabs */}
          <div className="tool-tabs mb-8">
            {[
              { id: "compress" as Tool, icon: Zap, label: "压缩" },
              { id: "merge" as Tool, icon: Combine, label: "合并" },
              { id: "split" as Tool, icon: Scissors, label: "拆分" },
              { id: "image" as Tool, icon: Image, label: "转PDF" },
              { id: "pdftoimage" as Tool, icon: ImageDown, label: "转图片" },
            ].map((t) => {
              const isActive = tool === t.id;
              return (
                <button
                  key={t.id}
                  className={`tool-tab ${isActive ? "active" : ""}`}
                  onClick={() => setTool(t.id)}
                >
                  <t.icon />
                  <span className={isActive ? "" : "hidden sm:inline"}>{t.label}</span>
                  {!isActive && <span className="sm:hidden">{t.label}</span>}
                </button>
              );
            })}
          </div>

          {/* Animated tool area */}
          <div key={tool} className="glass-card p-8 sm:p-10 relative animate-fade-up">
            <div className="absolute inset-0 rounded-[1.25rem] pointer-events-none bg-gradient-to-b from-indigo-500/[0.02] to-transparent" />
            <div className="relative z-10">
              {tool === "compress" && <CompressTool />}
              {tool === "merge" && <MergeTool />}
              {tool === "split" && <SplitTool />}
              {tool === "image" && <ImageToPdfTool />}
              {tool === "pdftoimage" && <PdfToImageTool />}
            </div>
          </div>

          {/* Features */}
          <div className="mt-6 grid grid-cols-3 gap-3">
            {[
              { icon: Lock, label: "本地处理", desc: "文件不上传", gradient: "from-indigo-500/10 via-transparent" },
              { icon: Zap, label: "快速处理", desc: "秒级完成", gradient: "from-amber-500/10 via-transparent" },
              { icon: Sparkles, label: "无水印", desc: "无任何限制", gradient: "from-emerald-500/10 via-transparent" },
            ].map((feat, idx) => (
              <div key={feat.label} className="feature-card group" style={{animationDelay: `${idx * 80}ms`}}>
                <div className={`absolute inset-0 rounded-[1rem] pointer-events-none bg-gradient-to-b ${feat.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
                <feat.icon className="feature-icon relative" />
                <p className="text-xs font-medium relative" style={{color: "var(--text-secondary)"}}>
                  {feat.label}
                </p>
                <p className="text-[10px] mt-0.5 relative" style={{color: "var(--text-tertiary)"}}>
                  {feat.desc}
                </p>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="text-center mt-10 animate-fade-in">
            <div className="inline-flex items-center gap-2.5 text-[11px] px-4 py-2 rounded-full" style={{background: "var(--card-bg)", border: "1px solid var(--glass-border)", color: "var(--text-tertiary)"}}>
              <span>基于 pdf-lib 构建</span>
              <span className="w-px h-3" style={{background: "var(--divider)"}} />
              <span>纯浏览器端处理</span>
              <span className="w-px h-3" style={{background: "var(--divider)"}} />
              <span>文件安全无忧</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

// ═══════════════════════════════════════════
// Compress Tool
// ═══════════════════════════════════════════

type Quality = "high" | "medium" | "low";
type CStep = "upload" | "compress" | "done";

const qualityLabels: Record<Quality, { label: string; desc: string; icon: string }> = {
  high: { label: "高质量", desc: "轻微压缩，保留原质量", icon: "✦" },
  medium: { label: "均衡", desc: "不错的压缩比，质量损失小", icon: "◆" },
  low: { label: "最大压缩", desc: "文件最小，质量会降低", icon: "▾" },
};

function CompressTool() {
  const [file, setFile] = useState<File | null>(null);
  const [quality, setQuality] = useState<Quality>("medium");
  const [isDragging, setIsDragging] = useState(false);
  const [step, setStep] = useState<CStep>("upload");
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<CompressResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((f: File) => {
    setError(null);
    if (f.type !== "application/pdf") { setError("请选择 PDF 文件"); return; }
    setFile(f);
    setStep("compress");
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
  }, [handleFile]);

  const handleCompress = useCallback(async () => {
    if (!file) return;
    setIsProcessing(true); setError(null);
    try {
      const buf = await file.arrayBuffer();
      const r = await compressPdf(buf, quality);
      setResult(r);
      await new Promise(r => setTimeout(r, 400));
      setStep("done");
    } catch (err) {
      setError("压缩失败：" + (err instanceof Error ? err.message : "未知错误"));
    } finally { setIsProcessing(false); }
  }, [file, quality]);

  const handleDownload = useCallback(() => {
    if (!result || !file) return;
    downloadBlob(result.compressedPdf, file.name.replace(/\.pdf$/i, "") + "_compressed.pdf");
  }, [result, file]);

  const handleReset = useCallback(() => {
    setFile(null); setResult(null); setStep("upload"); setError(null); setQuality("medium");
  }, []);

  if (step === "upload") return (
    <UploadView
      isDragging={isDragging}
      onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
    >
      <input ref={fileInputRef} type="file" accept="application/pdf" className="hidden"
        onChange={e => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }} />
    </UploadView>
  );

  if (step === "compress") return (
    <div className="space-y-6 animate-fade-up">
      <FileInfoBar name={file!.name} size={file!.size} onReset={handleReset} />
      <div>
        <label className="text-xs mb-3 block font-medium tracking-wide uppercase" style={{color: "var(--text-tertiary)"}}>压缩质量</label>
        <div className="flex gap-2">
          {(["high", "medium", "low"] as Quality[]).map(q => (
            <button key={q} onClick={() => setQuality(q)}
              className={`quality-card ${quality === q ? "selected" : "default"}`}>
              <span className="text-sm">{qualityLabels[q].icon}</span>
              <p className="text-sm font-medium mt-1" style={{color: "var(--text-primary)"}}>{qualityLabels[q].label}</p>
              <p className="text-[11px] mt-0.5 leading-snug" style={{color: "var(--text-secondary)"}}>{qualityLabels[q].desc}</p>
            </button>
          ))}
        </div>
      </div>
      {error && <ErrorBox message={error} />}
      <PrimaryButton onClick={handleCompress} loading={isProcessing} label="开始压缩" loadingLabel="正在压缩..." icon={Zap} />
    </div>
  );

  if (step === "done" && result) return (
    <div className="space-y-6 animate-fade-up">
      <SuccessHeader ratio={compressionRatio(result.originalSize, result.compressedSize)} />
      <div className="flex gap-3">
        <SizeCard label="压缩前" size={result.originalSize} muted />
        <div className="flex items-center justify-center shrink-0" style={{color: "var(--text-tertiary)"}}>
          <ChevronRight className="w-5 h-5" />
        </div>
        <SizeCard label="压缩后" size={result.compressedSize} success />
      </div>
      <PrimaryButton onClick={handleDownload} label="下载压缩后的 PDF" icon={Download} />
      <button onClick={handleReset} className="w-full py-2 text-xs flex items-center justify-center gap-1 transition-colors"
        style={{color: "var(--text-tertiary)"}}
        onMouseEnter={e => e.currentTarget.style.color = "var(--text-secondary)"}
        onMouseLeave={e => e.currentTarget.style.color = "var(--text-tertiary)"}>
        <RotateCcw className="w-3 h-3" />压缩另一个文件
      </button>
    </div>
  );

  return null;
}

// ═══════════════════════════════════════════
// Merge Tool
// ═══════════════════════════════════════════

function MergeTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<MergeResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef<HTMLDivElement>(null);

  const addFiles = useCallback((newFiles: FileList | File[]) => {
    const valid = Array.from(newFiles).filter(f => f.type === "application/pdf");
    setError(valid.length === 0 ? "请选择 PDF 文件" : null);
    setFiles(prev => [...prev, ...valid]);
  }, []);

  const removeFile = useCallback((index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  }, []);

  const moveFile = useCallback((from: number, to: number) => {
    setFiles(prev => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  }, []);

  const handleMerge = useCallback(async () => {
    if (files.length < 2) { setError("请至少选择 2 个 PDF 文件"); return; }
    setIsProcessing(true); setError(null);
    try {
      const bufs = await Promise.all(files.map(f => f.arrayBuffer()));
      const r = await mergePdfs(bufs);
      setResult(r);
    } catch (err) {
      setError("合并失败：" + (err instanceof Error ? err.message : "未知错误"));
    } finally { setIsProcessing(false); }
  }, [files]);

  const handleDownload = useCallback(() => {
    if (!result) return;
    downloadBlob(result.mergedPdf, `merged_${files.length}files.pdf`);
    setResult(null); setFiles([]);
  }, [result, files]);

  if (result) return (
    <div className="space-y-6 animate-fade-up">
      <SuccessHeader ratio={Math.round((1 - result.mergedSize / result.originalSize) * 100)} label="合并完成！" />
      <div className="flex gap-3">
        <SizeCard label="原始" size={result.originalSize} muted />
        <div className="flex items-center justify-center shrink-0" style={{color: "var(--text-tertiary)"}}>
          <ChevronRight className="w-5 h-5" />
        </div>
        <SizeCard label="合并后" size={result.mergedSize} success />
      </div>
      <div className="text-center text-xs" style={{color: "var(--text-secondary)"}}>共 {result.totalPages} 页</div>
      <PrimaryButton onClick={handleDownload} label="下载合并后的 PDF" icon={Download} />
    </div>
  );

  return (
    <div className="space-y-6 relative z-10">
      {/* Upload zone */}
      <div ref={dragRef}
        onDragOver={e => e.preventDefault()}
        onDrop={e => { e.preventDefault(); addFiles(e.dataTransfer.files); }}
        onClick={() => inputRef.current?.click()}
        className={`drop-zone p-8 text-center cursor-pointer ${isUploading ? "dragging" : ""}`}
      >
        <input ref={inputRef} type="file" accept="application/pdf" multiple className="hidden"
          onChange={e => { if (e.target.files) addFiles(e.target.files); }} />
        <div className="flex flex-col items-center gap-3 relative z-10">
          <Combine className="w-7 h-7 text-indigo-400" />
          <div>
            <p className="text-sm font-medium" style={{color: "var(--text-primary)"}}>选择多个 PDF 文件</p>
            <p className="text-xs mt-1" style={{color: "var(--text-secondary)"}}>拖拽或点击添加，可调整合并顺序</p>
          </div>
        </div>
      </div>

      {/* File list */}
      {files.length > 0 && (
        <div className="file-list">
          {files.map((f, i) => (
            <div key={`${f.name}-${i}`} className="file-list-item">
              <GripVertical className="w-4 h-4 drag-handle" />
              <FileText className="w-4 h-4" style={{color: "var(--brand-400)"}} />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium truncate" style={{color: "var(--text-primary)"}}>{f.name}</p>
                <p className="text-[10px]" style={{color: "var(--text-tertiary)"}}>{formatBytes(f.size)}</p>
              </div>
              {i > 0 && <button className="text-[10px] btn-ghost" onClick={() => moveFile(i, i - 1)}>↑</button>}
              {i < files.length - 1 && <button className="text-[10px] btn-ghost" onClick={() => moveFile(i, i + 1)}>↓</button>}
              <button className="remove-btn" onClick={() => removeFile(i)}>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          <p className="text-[10px] text-center pt-1" style={{color: "var(--text-tertiary)"}}>
            {files.length} 个文件 · 可使用 ↑↓ 调整顺序
          </p>
        </div>
      )}

      {error && <ErrorBox message={error} />}
      {files.length >= 2 && (
        <PrimaryButton onClick={handleMerge} loading={isProcessing} label={`合并 ${files.length} 个 PDF`} loadingLabel="正在合并..." icon={Combine} />
      )}
    </div>
  );
}

// ═══════════════════════════════════════════
// Split Tool
// ═══════════════════════════════════════════

type SplitMode = "range" | "all";

function SplitTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [mode, setMode] = useState<SplitMode>("all");
  const [range, setRange] = useState("");
  const [selectedPages, setSelectedPages] = useState<number[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState<SplitResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const isDragging = useRef(false);

  // Load PDF and get page count
  const loadFile = useCallback(async (f: File) => {
    setError(null);
    if (f.type !== "application/pdf") { setError("请选择 PDF 文件"); return; }
    setFile(f);
    setSelectedPages([]);
    setRange("");
    setResults(null);
    try {
      const buf = await f.arrayBuffer();
      const { PDFDocument } = await import("pdf-lib");
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      setPageCount(doc.getPageCount());
    } catch {
      setError("无法读取 PDF 文件");
    }
  }, []);

  const togglePage = useCallback((page: number) => {
    setSelectedPages(prev =>
      prev.includes(page) ? prev.filter(p => p !== page) : [...prev, page]
    );
  }, []);

  const handleSplit = useCallback(async () => {
    if (!file || pageCount === 0) return;
    setIsProcessing(true); setError(null);
    try {
      const buf = await file.arrayBuffer();
      let pageSets: number[][];

      if (mode === "all") {
        pageSets = selectedPages.length > 0
          ? selectedPages.sort((a, b) => a - b).map(p => [p])
          : Array.from({ length: pageCount }, (_, i) => [i]);
      } else {
        const parts = range.split(",").map(s => s.trim()).filter(Boolean);
        pageSets = [];
        for (const part of parts) {
          if (part.includes("-")) {
            const [start, end] = part.split("-").map(n => parseInt(n.trim()) - 1);
            if (!isNaN(start) && !isNaN(end)) {
              pageSets.push(Array.from({ length: end - start + 1 }, (_, i) => start + i));
            }
          } else {
            const p = parseInt(part) - 1;
            if (!isNaN(p)) pageSets.push([p]);
          }
        }
      }

      if (pageSets.length === 0) { setError("请选择要拆分的页面"); setIsProcessing(false); return; }

      const r = await splitPdf(buf, pageSets, file.name);
      setResults(r);
    } catch (err) {
      setError("拆分失败：" + (err instanceof Error ? err.message : "未知错误"));
    } finally { setIsProcessing(false); }
  }, [file, pageCount, mode, range, selectedPages]);

  const handleDownloadAll = useCallback(() => {
    if (!results) return;
    if (results.length === 1) {
      downloadBlob(results[0].pdf, results[0].name);
    } else {
      results.forEach(r => downloadBlob(r.pdf, r.name));
    }
    setResults(null); setFile(null);
  }, [results]);

  // Result view
  if (results) return (
    <div className="space-y-6 animate-fade-up">
      <div className="text-center">
        <div className="w-14 h-14 rounded-full bg-gradient-to-br from-green-500/15 to-emerald-500/5 flex items-center justify-center mx-auto mb-3 ring-1 ring-green-500/15">
          <CheckCircle2 className="w-7 h-7 text-green-400" />
        </div>
        <h2 className="text-lg font-semibold" style={{color: "var(--text-primary)"}}>拆分完成！</h2>
        <p className="text-xs mt-1" style={{color: "var(--text-secondary)"}}>共生成 {results.length} 个文件</p>
      </div>
      <div className="file-list">
        {results.map((r, i) => (
          <div key={i} className="file-list-item" style={{cursor: "default"}}>
            <FileText className="w-4 h-4" style={{color: "var(--brand-400)"}} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium truncate" style={{color: "var(--text-primary)"}}>{r.name}</p>
              <p className="text-[10px]" style={{color: "var(--text-tertiary)"}}>{r.pageCount} 页 · {formatBytes(r.pdf.length)}</p>
            </div>
          </div>
        ))}
      </div>
      <PrimaryButton onClick={handleDownloadAll} label={results.length === 1 ? "下载文件" : "下载全部文件"} icon={Download} />
    </div>
  );

  // Upload view
  if (!file) return (
    <UploadView
      isDragging={false}
      onDragOver={e => { e.preventDefault(); isDragging.current = true; }}
      onDragLeave={() => { isDragging.current = false; }}
      onDrop={e => { e.preventDefault(); if (e.dataTransfer.files[0]) loadFile(e.dataTransfer.files[0]); }}
      onClick={() => inputRef.current?.click()}
    >
      <input ref={inputRef} type="file" accept="application/pdf" className="hidden"
        onChange={e => { if (e.target.files?.[0]) loadFile(e.target.files[0]); }} />
    </UploadView>
  );

  // Split configuration
  return (
    <div className="space-y-6 animate-fade-up">
      <FileInfoBar name={file.name} size={file.size}
        onReset={() => { setFile(null); setResults(null); setSelectedPages([]); }}
      />

      <div>
        <label className="text-xs mb-3 block font-medium tracking-wide uppercase" style={{color: "var(--text-tertiary)"}}>拆分模式</label>
        <div className="mode-selector">
          <button className={`mode-btn ${mode === "all" ? "active" : ""}`} onClick={() => setMode("all")}>
            <p className="mode-label">逐页拆分</p>
            <p className="mode-desc">每页一个文件</p>
          </button>
          <button className={`mode-btn ${mode === "range" ? "active" : ""}`} onClick={() => setMode("range")}>
            <p className="mode-label">自定义拆分</p>
            <p className="mode-desc">指定页码范围</p>
          </button>
        </div>
      </div>

      {mode === "all" ? (
        <div>
          <label className="text-xs mb-3 block font-medium tracking-wide uppercase" style={{color: "var(--text-tertiary)"}}>
            选择页面 {selectedPages.length > 0 && `（已选 ${selectedPages.length} 页）`}
          </label>
          <div className="page-grid">
            {Array.from({ length: pageCount }, (_, i) => (
              <div key={i} className={`page-cell ${selectedPages.includes(i) ? "selected" : ""}`}
                onClick={() => togglePage(i)}>
                <File className="page-icon" />
                <span className="page-num">{i + 1}</span>
              </div>
            ))}
          </div>
          {selectedPages.length === 0 && (
            <p className="text-[10px] text-center mt-2" style={{color: "var(--text-tertiary)"}}>
              不选则拆分全部 {pageCount} 页
            </p>
          )}
        </div>
      ) : (
        <div>
          <label className="text-xs mb-3 block font-medium tracking-wide uppercase" style={{color: "var(--text-tertiary)"}}>页码范围（共 {pageCount} 页）</label>
          <input
            className="w-full p-3 rounded-xl text-sm border"
            style={{
              background: "var(--card-bg)",
              borderColor: "var(--glass-border)",
              color: "var(--text-primary)",
              outline: "none",
            }}
            placeholder="示例：1-3,5,7-9"
            value={range}
            onChange={e => setRange(e.target.value)}
            onFocus={e => e.target.style.borderColor = "rgba(99,102,241,0.4)"}
            onBlur={e => e.target.style.borderColor = "var(--glass-border)"}
          />
          <p className="text-[10px] mt-2" style={{color: "var(--text-tertiary)"}}>
            用逗号分隔，用连字符表示范围。例如：1-3,5,7-9 表示第1-3页、第5页、第7-9页
          </p>
        </div>
      )}

      {error && <ErrorBox message={error} />}
      <PrimaryButton
        onClick={handleSplit}
        loading={isProcessing}
        label={mode === "all" ? `拆分 ${selectedPages.length > 0 ? selectedPages.length : pageCount} 个文件` : "开始拆分"}
        loadingLabel="正在拆分..."
        icon={Scissors}
      />
    </div>
  );
}

// ═══════════════════════════════════════════
// Image to PDF Tool
// ═══════════════════════════════════════════

function ImageToPdfTool() {
  const [images, setImages] = useState<{ file: File; data: ArrayBuffer; preview: string }[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<ImageToPdfResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const addImages = useCallback(async (files: FileList | File[]) => {
    setError(null);
    const valid = Array.from(files).filter(f => f.type.startsWith("image/") && f.type !== "image/webp");
    if (valid.length === 0) { setError("请选择 PNG 或 JPEG 图片"); return; }
    const loaded = await Promise.all(
      valid.map(async (f) => ({
        file: f,
        data: await f.arrayBuffer(),
        preview: URL.createObjectURL(f),
      }))
    );
    setImages(prev => [...prev, ...loaded]);
  }, []);

  const removeImage = useCallback((index: number) => {
    setImages(prev => {
      URL.revokeObjectURL(prev[index].preview);
      return prev.filter((_, i) => i !== index);
    });
  }, []);

  const moveImage = useCallback((from: number, to: number) => {
    setImages(prev => {
      const next = [...prev];
      const [m] = next.splice(from, 1);
      next.splice(to, 0, m);
      return next;
    });
  }, []);

  const handleConvert = useCallback(async () => {
    if (images.length === 0) return;
    setIsProcessing(true); setError(null);
    try {
      const r = await imagesToPdf(images.map(img => ({
        data: img.data,
        name: img.file.name,
        type: img.file.type,
      })));
      setResult(r);
    } catch (err) {
      setError("转换失败：" + (err instanceof Error ? err.message : "未知错误"));
    } finally { setIsProcessing(false); }
  }, [images]);

  const handleDownload = useCallback(() => {
    if (!result) return;
    downloadBlob(result.pdf, "images_combined.pdf");
  }, [result]);

  if (result) return (
    <div className="space-y-6 animate-fade-up">
      <SuccessHeader ratio={100} label="转换完成！" />
      <div className="text-center">
        <p className="text-sm" style={{color: "var(--text-secondary)"}}>
          共 {result.imageCount} 张图片 · {result.pageCount} 页
        </p>
        <p className="text-xs mt-1" style={{color: "var(--text-tertiary)"}}>
          {formatBytes(result.pdf.length)}
        </p>
      </div>
      <PrimaryButton onClick={handleDownload} label="下载 PDF" icon={Download} />
      <button onClick={() => { setResult(null); setImages([]); }}
        className="w-full py-2 text-xs flex items-center justify-center gap-1 transition-colors"
        style={{color: "var(--text-tertiary)"}}
        onMouseEnter={e => e.currentTarget.style.color = "var(--text-secondary)"}
        onMouseLeave={e => e.currentTarget.style.color = "var(--text-tertiary)"}>
        <RotateCcw className="w-3 h-3" />继续添加图片
      </button>
    </div>
  );

  return (
    <div className="space-y-6 relative z-10">
      <div className="drop-zone p-8 text-center cursor-pointer"
        onClick={() => inputRef.current?.click()}
        onDragOver={e => e.preventDefault()}
        onDrop={e => { e.preventDefault(); if (e.dataTransfer.files.length) addImages(e.dataTransfer.files); }}>
        <input ref={inputRef} type="file" accept="image/png,image/jpeg" multiple className="hidden"
          onChange={e => { if (e.target.files) addImages(e.target.files); }} />
        <div className="flex flex-col items-center gap-3 relative z-10">
          <Image className="w-7 h-7 text-indigo-400" />
          <div>
            <p className="text-sm font-medium" style={{color: "var(--text-primary)"}}>选择图片转 PDF</p>
            <p className="text-xs mt-1" style={{color: "var(--text-secondary)"}}>支持 PNG / JPEG，拖拽或点击添加</p>
          </div>
        </div>
      </div>

      {images.length > 0 && (
        <div className="file-list">
          {images.map((img, i) => (
            <div key={`${img.file.name}-${i}`} className="file-list-item" style={{cursor: "default"}}>
              <img src={img.preview} alt="" className="w-8 h-8 rounded object-cover" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium truncate" style={{color: "var(--text-primary)"}}>{img.file.name}</p>
                <p className="text-[10px]" style={{color: "var(--text-tertiary)"}}>{formatBytes(img.file.size)}</p>
              </div>
              {i > 0 && <button className="text-[10px] btn-ghost" onClick={() => moveImage(i, i - 1)}><ArrowUp className="w-3 h-3" /></button>}
              {i < images.length - 1 && <button className="text-[10px] btn-ghost" onClick={() => moveImage(i, i + 1)}><ArrowDown className="w-3 h-3" /></button>}
              <button className="remove-btn" onClick={() => removeImage(i)}><X className="w-3.5 h-3.5" /></button>
            </div>
          ))}
          <p className="text-[10px] text-center pt-1" style={{color: "var(--text-tertiary)"}}>
            {images.length} 张图片 · 可调整顺序
          </p>
        </div>
      )}

      {error && <ErrorBox message={error} />}
      {images.length > 0 && (
        <PrimaryButton onClick={handleConvert} loading={isProcessing}
          label={`转换 ${images.length} 张图片为 PDF`} loadingLabel="正在转换..." icon={FileText} />
      )}
    </div>
  );
}

// ═══════════════════════════════════════════
// PDF to Image Tool
// ═══════════════════════════════════════════

function PdfToImageTool() {
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<"png" | "jpeg">("png");
  const [scale, setScale] = useState(2);
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState<PdfToImageResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef(false);

  const loadFile = useCallback((f: File) => {
    setError(null);
    if (f.type !== "application/pdf") { setError("请选择 PDF 文件"); return; }
    setFile(f);
    setResults(null);
  }, []);

  const handleConvert = useCallback(async () => {
    if (!file) return;
    setIsProcessing(true); setError(null);
    try {
      const buf = await file.arrayBuffer();
      const imgs = await pdfToImages(buf, format, scale);
      setResults(imgs);
    } catch (err) {
      setError("转换失败：" + (err instanceof Error ? err.message : "未知错误"));
    } finally { setIsProcessing(false); }
  }, [file, format, scale]);

  const downloadImage = useCallback((r: PdfToImageResult) => {
    const a = document.createElement("a");
    a.href = r.url;
    a.download = r.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, []);

  const downloadAll = useCallback(() => {
    if (!results) return;
    results.forEach(r => downloadImage(r));
  }, [results, downloadImage]);

  if (results) return (
    <div className="space-y-6 animate-fade-up">
      <div className="text-center">
        <div className="w-14 h-14 rounded-full bg-gradient-to-br from-green-500/15 to-emerald-500/5 flex items-center justify-center mx-auto mb-3 ring-1 ring-green-500/15">
          <CheckCircle2 className="w-7 h-7 text-green-400" />
        </div>
        <h2 className="text-lg font-semibold" style={{color: "var(--text-primary)"}}>转换完成！</h2>
        <p className="text-xs mt-1" style={{color: "var(--text-secondary)"}}>共 {results.length} 页</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {results.map(r => (
          <div key={r.pageNumber} className="file-list-item" style={{flexDirection: "column", cursor: "default", padding: "8px"}}>
            <img src={r.url} alt={`Page ${r.pageNumber}`}
              className="w-full rounded border" style={{borderColor: "var(--glass-border)", aspectRatio: "3/4", objectFit: "cover"}} />
            <div className="flex items-center justify-between w-full mt-1">
              <span className="text-[10px]" style={{color: "var(--text-tertiary)"}}>第 {r.pageNumber} 页</span>
              <button onClick={() => downloadImage(r)}
                className="btn-ghost flex items-center gap-1 text-[11px]">
                <Download className="w-3 h-3" />下载
              </button>
            </div>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <button onClick={downloadAll} className="flex-1 btn-primary group">
          <Download className="w-4 h-4" />全部下载
        </button>
        <button onClick={() => { cleanupImageUrls(results); setResults(null); setFile(null); }}
          className="flex-1 py-3 rounded-xl font-medium text-xs"
          style={{background: "var(--card-bg)", border: "1px solid var(--glass-border)", color: "var(--text-secondary)"}}>
          转换另一个
        </button>
      </div>
    </div>
  );

  if (!file) return (
    <UploadView
      isDragging={false}
      onDragOver={e => { e.preventDefault(); dragRef.current = true; }}
      onDragLeave={() => { dragRef.current = false; }}
      onDrop={e => { e.preventDefault(); if (e.dataTransfer.files[0]) loadFile(e.dataTransfer.files[0]); }}
      onClick={() => inputRef.current?.click()}
    >
      <input ref={inputRef} type="file" accept="application/pdf" className="hidden"
        onChange={e => { if (e.target.files?.[0]) loadFile(e.target.files[0]); }} />
    </UploadView>
  );

  return (
    <div className="space-y-6 animate-fade-up">
      <FileInfoBar name={file.name} size={file.size} onReset={() => { setFile(null); setResults(null); }} />

      <div>
        <label className="text-xs mb-3 block font-medium tracking-wide uppercase" style={{color: "var(--text-tertiary)"}}>输出格式</label>
        <div className="mode-selector">
          <button className={`mode-btn ${format === "png" ? "active" : ""}`} onClick={() => setFormat("png")}>
            <p className="mode-label">PNG</p>
            <p className="mode-desc">无损，文件较大</p>
          </button>
          <button className={`mode-btn ${format === "jpeg" ? "active" : ""}`} onClick={() => setFormat("jpeg")}>
            <p className="mode-label">JPEG</p>
            <p className="mode-desc">有损，文件较小</p>
          </button>
        </div>
      </div>

      <div>
        <label className="text-xs mb-3 block font-medium tracking-wide uppercase" style={{color: "var(--text-tertiary)"}}>
          画质：{scale}x ({scale * 72} DPI)
        </label>
        <input type="range" min="1" max="3" step="0.5" value={scale}
          onChange={e => setScale(parseFloat(e.target.value))}
          className="w-full"
          style={{accentColor: "var(--brand-500)"}} />
        <div className="flex justify-between text-[10px] mt-1" style={{color: "var(--text-tertiary)"}}>
          <span>普通 (72 DPI)</span>
          <span>高清 (144 DPI)</span>
          <span>超清 (216 DPI)</span>
        </div>
      </div>

      {error && <ErrorBox message={error} />}
      <PrimaryButton onClick={handleConvert} loading={isProcessing}
        label="转换为图片" loadingLabel="正在转换..." icon={ImageDown} />
    </div>
  );
}

// ═══════════════════════════════════════════
// Shared components
// ═══════════════════════════════════════════

function UploadView({ isDragging, onDragOver, onDragLeave, onDrop, onClick, children }: {
  isDragging: boolean;
  onDragOver: React.DragEventHandler;
  onDragLeave: React.DragEventHandler;
  onDrop: React.DragEventHandler;
  onClick: React.MouseEventHandler;
  children: React.ReactNode;
}) {
  return (
    <div className={`drop-zone p-12 sm:p-16 text-center cursor-pointer ${isDragging ? "dragging" : ""}`}
      onDrop={onDrop} onDragOver={onDragOver} onDragLeave={onDragLeave} onClick={onClick}>
      {children}
      <div className="flex flex-col items-center gap-5 relative z-10">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-indigo-500/15 to-indigo-600/5 flex items-center justify-center ring-1 ring-indigo-500/10">
          <Upload className="w-7 h-7 text-indigo-400" />
        </div>
        <div>
          <p className="text-base font-medium" style={{color: "var(--text-primary)"}}>拖拽 PDF 到此处</p>
          <p className="text-sm mt-1.5" style={{color: "var(--text-secondary)"}}>或点击选择文件</p>
        </div>
        <div className="flex items-center gap-3 text-[11px]" style={{color: "var(--text-tertiary)"}}>
          <span>不限文件大小</span>
          <span className="w-px h-3" style={{background: "var(--divider)"}} />
          <span>浏览器端处理</span>
          <span className="w-px h-3" style={{background: "var(--divider)"}} />
          <span>安全无上传</span>
        </div>
      </div>
    </div>
  );
}

function FileInfoBar({ name, size, onReset }: { name: string; size: number; onReset: () => void }) {
  return (
    <div className="file-info">
      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-indigo-500/15 to-indigo-600/5 flex items-center justify-center shrink-0 ring-1 ring-indigo-500/10">
        <FileText className="w-5 h-5 text-indigo-400" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium truncate" style={{color: "var(--text-primary)"}}>{name}</p>
        <p className="text-xs mt-0.5" style={{color: "var(--text-secondary)"}}>{formatBytes(size)}</p>
      </div>
      <button onClick={onReset} className="btn-ghost flex items-center gap-1">
        <RotateCcw className="w-3 h-3" />重选
      </button>
    </div>
  );
}

function PrimaryButton({ onClick, loading, label, loadingLabel, icon: Icon }: {
  onClick: () => void;
  loading?: boolean;
  label: string;
  loadingLabel?: string;
  icon?: React.ComponentType<{ className?: string }>;
}) {
  return (
    <button onClick={onClick} disabled={loading} className="btn-primary group">
      {loading ? (
        <><Loader2 className="w-4 h-4 animate-spin" />{loadingLabel || "处理中..."}</>
      ) : (
        <>{Icon && <Icon className="w-4 h-4 group-hover:scale-110 transition-transform" />}{label}</>
      )}
    </button>
  );
}

function ErrorBox({ message }: { message: string }) {
  return (
    <div className="flex items-center gap-2.5 p-3 rounded-xl text-sm"
      style={{background: "var(--error-bg)", border: "1px solid var(--error-border)", color: "var(--error)"}}>
      <AlertCircle className="w-4 h-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

function SizeCard({ label, size, muted, success }: {
  label: string; size: number; muted?: boolean; success?: boolean;
}) {
  return (
    <div className={`size-card ${success ? "compressed" : "original"}`}>
      <p className="text-[11px] mb-1.5 uppercase tracking-wide"
        style={{color: success ? "var(--success)" : "var(--text-tertiary)"}}>
        {label}
      </p>
      <p className="text-xl font-semibold"
        style={{color: success ? "var(--success)" : "var(--text-secondary)"}}>
        {formatBytes(size)}
      </p>
    </div>
  );
}

function SuccessHeader({ ratio, label }: { ratio: number; label?: string }) {
  return (
    <div className="text-center">
      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-green-500/15 to-emerald-500/5 flex items-center justify-center mx-auto mb-4 ring-1 ring-green-500/15 animate-pulse-glow">
        <CheckCircle2 className="w-8 h-8 text-green-400 animate-check" />
      </div>
      <h2 className="text-xl font-semibold" style={{color: "var(--text-primary)"}}>
        {label || "处理完成！"}
      </h2>
      <p className="text-sm mt-1.5" style={{color: "var(--text-secondary)"}}>
        减少了 {ratio}%
      </p>
    </div>
  );
}
