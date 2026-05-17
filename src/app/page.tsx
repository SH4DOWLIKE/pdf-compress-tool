"use client";

import { useState, useRef, useCallback } from "react";
import {
  Upload, FileText, Download, CheckCircle2,
  AlertCircle, Loader2, Lock, Zap, Sparkles,
  ChevronRight, RotateCcw
} from "lucide-react";
import { compressPdf, formatBytes, compressionRatio, type CompressResult } from "@/lib/pdf";

type Quality = "high" | "medium" | "low";
type Step = "upload" | "compress" | "done";

const qualityLabels: Record<Quality, { label: string; desc: string; icon: string }> = {
  high: { label: "高质量", desc: "轻微压缩，保留原质量", icon: "✦" },
  medium: { label: "均衡", desc: "不错的压缩比，质量损失小", icon: "◆" },
  low: { label: "最大压缩", desc: "文件最小，质量会降低", icon: "▾" },
};

const steps: Step[] = ["upload", "compress", "done"];

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [quality, setQuality] = useState<Quality>("medium");
  const [isDragging, setIsDragging] = useState(false);
  const [step, setStep] = useState<Step>("upload");
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<CompressResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((file: File) => {
    setError(null);
    if (file.type !== "application/pdf") {
      setError("请选择 PDF 文件");
      return;
    }
    setFile(file);
    setStep("compress");
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, [handleFile]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleCompress = useCallback(async () => {
    if (!file) return;
    setIsProcessing(true);
    setError(null);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const r = await compressPdf(arrayBuffer, quality);
      setResult(r);
      // Small delay for animation
      await new Promise(r => setTimeout(r, 400));
      setStep("done");
    } catch (err) {
      setError("压缩失败：" + (err instanceof Error ? err.message : "未知错误"));
    } finally {
      setIsProcessing(false);
    }
  }, [file, quality]);

  const handleDownload = useCallback(() => {
    if (!result || !file) return;
    const blob = new Blob([result.compressedPdf as BlobPart], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const name = file.name.replace(/\.pdf$/i, "") + "_compressed.pdf";
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [result, file]);

  const handleReset = useCallback(() => {
    setFile(null);
    setResult(null);
    setStep("upload");
    setError(null);
    setQuality("medium");
  }, []);

  const stepIndex = (s: Step) => steps.indexOf(s);
  const currentStepIdx = stepIndex(step);

  return (
    <div className="flex-1 flex flex-col bg-glow">
      {/* Header */}
      <header className="relative z-10 border-b border-white/[0.04]">
        <div className="max-w-xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <FileText className="w-[18px] h-[18px] text-white" />
            </div>
            <div>
              <span className="font-semibold text-[17px] tracking-tight text-white/90">
                PDFPress
              </span>
              <span className="text-[10px] text-indigo-400/60 ml-2 align-middle font-medium">
                纯浏览器压缩
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-white/30">
            <Lock className="w-3 h-3" />
            <span>不上传服务器</span>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-lg">
          {/* Step indicator */}
          <div className="flex items-center justify-center gap-1 mb-10">
            {steps.map((s, i) => (
              <div key={s} className="flex items-center gap-1">
                <div
                  className={`step-dot ${
                    step === s
                      ? "active"
                      : currentStepIdx > i
                      ? "done"
                      : "pending"
                  }`}
                >
                  {currentStepIdx > i ? (
                    <CheckCircle2 className="w-[15px] h-[15px]" />
                  ) : (
                    i + 1
                  )}
                </div>
                <span
                  className={`text-[11px] ${
                    step === s ? "text-white/50" : "text-white/15"
                  } ml-1 hidden sm:inline`}
                >
                  {s === "upload" ? "选择" : s === "compress" ? "压缩" : "下载"}
                </span>
                {i < 2 && (
                  <div
                    className={`step-line ml-1 ${
                      currentStepIdx > i ? "done" : ""
                    }`}
                  />
                )}
              </div>
            ))}
          </div>

          {/* Card */}
          <div className="glass-card p-8 sm:p-10 relative">
            {/* Subtle inner glow */}
            <div className="absolute inset-0 rounded-[1rem] pointer-events-none bg-gradient-to-b from-indigo-500/[0.02] to-transparent" />

            {/* Upload */}
            {step === "upload" && (
              <div
                className={`drop-zone p-12 sm:p-16 text-center cursor-pointer ${
                  isDragging ? "dragging" : ""
                }`}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFile(f);
                  }}
                />
                <div className="flex flex-col items-center gap-5 relative z-10">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-indigo-500/15 to-indigo-600/5 flex items-center justify-center ring-1 ring-indigo-500/10">
                    <Upload className="w-7 h-7 text-indigo-400" />
                  </div>
                  <div>
                    <p className="text-base font-medium text-white/75">
                      拖拽 PDF 到此处
                    </p>
                    <p className="text-sm text-white/30 mt-1.5">
                      或点击选择文件
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-white/15">
                    <span>不限文件大小</span>
                    <span className="w-px h-3 bg-white/[0.06]" />
                    <span>浏览器端处理</span>
                    <span className="w-px h-3 bg-white/[0.06]" />
                    <span>安全无上传</span>
                  </div>
                </div>
              </div>
            )}

            {/* Compress settings */}
            {step === "compress" && file && (
              <div className="space-y-6 animate-fade-up relative z-10">
                {/* File info */}
                <div className="file-info">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-indigo-500/15 to-indigo-600/5 flex items-center justify-center shrink-0 ring-1 ring-indigo-500/10">
                    <FileText className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-white/80 truncate">
                      {file.name}
                    </p>
                    <p className="text-xs text-white/30 mt-0.5">
                      {formatBytes(file.size)}
                    </p>
                  </div>
                  <button
                    onClick={handleReset}
                    className="btn-ghost flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    重选
                  </button>
                </div>

                {/* Quality selector */}
                <div>
                  <label className="text-xs text-white/40 mb-3 block font-medium tracking-wide uppercase">
                    压缩质量
                  </label>
                  <div className="flex gap-2">
                    {(["high", "medium", "low"] as Quality[]).map((q) => (
                      <button
                        key={q}
                        onClick={() => setQuality(q)}
                        className={`quality-card ${
                          quality === q ? "selected" : "default"
                        }`}
                      >
                        <span className="text-sm">{qualityLabels[q].icon}</span>
                        <p className="text-sm font-medium text-white/80 mt-1">
                          {qualityLabels[q].label}
                        </p>
                        <p className="text-[11px] text-white/30 mt-0.5 leading-snug">
                          {qualityLabels[q].desc}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Error */}
                {error && (
                  <div className="flex items-center gap-2.5 p-3 rounded-xl bg-red-500/8 border border-red-500/15 text-sm text-red-400">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Primary action */}
                <button
                  onClick={handleCompress}
                  disabled={isProcessing}
                  className="btn-primary group"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      正在压缩...
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4 group-hover:scale-110 transition-transform" />
                      开始压缩
                      <ChevronRight className="w-3.5 h-3.5 opacity-50" />
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Done */}
            {step === "done" && result && file && (
              <div className="space-y-6 animate-fade-up relative z-10">
                {/* Success header */}
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-green-500/15 to-emerald-500/5 flex items-center justify-center mx-auto mb-4 ring-1 ring-green-500/15 animate-pulse-glow">
                    <CheckCircle2 className="w-8 h-8 text-green-400 animate-check" />
                  </div>
                  <h2 className="text-xl font-semibold text-white/85">
                    压缩完成！
                  </h2>
                  <p className="text-sm text-white/30 mt-1.5">
                    你的文件已经准备好下载
                  </p>
                </div>

                {/* Size comparison */}
                <div className="flex gap-3">
                  <div className="size-card original">
                    <p className="text-[11px] text-white/25 mb-1.5 uppercase tracking-wide">
                      压缩前
                    </p>
                    <p className="text-xl font-semibold text-white/60">
                      {formatBytes(result.originalSize)}
                    </p>
                  </div>
                  <div className="flex items-center justify-center text-white/15 shrink-0">
                    <ChevronRight className="w-5 h-5" />
                  </div>
                  <div className="size-card compressed">
                    <p className="text-[11px] text-green-300/50 mb-1.5 uppercase tracking-wide">
                      压缩后
                    </p>
                    <p className="text-xl font-semibold text-green-400">
                      {formatBytes(result.compressedSize)}
                    </p>
                  </div>
                </div>

                {/* Compression ratio */}
                <div className="flex items-center justify-center gap-3">
                  <span className="inline-flex items-center gap-1.5 text-sm text-green-400/80">
                    <Zap className="w-4 h-4" />
                    减少了 {compressionRatio(result.originalSize, result.compressedSize)}%
                  </span>
                  <span className="w-px h-4 bg-white/[0.06]" />
                  <span className="text-xs text-white/20">
                    {file.name}
                  </span>
                </div>

                {/* Download */}
                <button
                  onClick={handleDownload}
                  className="btn-primary group"
                >
                  <Download className="w-4 h-4 group-hover:-translate-y-0.5 transition-transform" />
                  下载压缩后的 PDF
                </button>

                {/* Reset */}
                <button
                  onClick={handleReset}
                  className="w-full py-2 text-xs text-white/20 hover:text-white/40 transition-colors flex items-center justify-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  压缩另一个文件
                </button>
              </div>
            )}
          </div>

          {/* Feature cards */}
          <div className="mt-6 grid grid-cols-3 gap-3">
            {[
              { icon: Lock, label: "本地处理", desc: "文件不上传" },
              { icon: Zap, label: "快速压缩", desc: "秒级完成" },
              { icon: Sparkles, label: "无水印", desc: "无任何限制" },
            ].map((feat) => (
              <div key={feat.label} className="feature-card group">
                <feat.icon className="feature-icon" />
                <p className="text-xs font-medium text-white/55 group-hover:text-white/70 transition-colors">
                  {feat.label}
                </p>
                <p className="text-[10px] text-white/15 mt-0.5">
                  {feat.desc}
                </p>
              </div>
            ))}
          </div>

          {/* Footer */}
          <p className="text-center text-[11px] text-white/8 mt-8">
            基于 pdf-lib 构建 · 纯浏览器端处理 · 你的文件安全无忧
          </p>
        </div>
      </main>
    </div>
  );
}
