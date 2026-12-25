'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Mic, Square, Trash2, Upload } from 'lucide-react';

interface VoiceRecorderProps {
  value: File | null;
  durationSec: number | null;
  onChange: (file: File | null, durationSec: number | null) => void;
}

export function VoiceRecorder({ value, durationSec, onChange }: VoiceRecorderProps) {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!value) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(value);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [value]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setRecording(false);
  };

  const startRecording = async () => {
    setError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setError('এই ব্রাউজারে মাইক্রোফোন রেকর্ডিং সাপোর্ট নেই। নিচ থেকে অডিও ফাইল আপলোড করুন।');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/ogg';
      const recorder = new MediaRecorder(stream, { mimeType });
      recorderRef.current = recorder;
      chunksRef.current = [];
      let localSeconds = 0;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const ext = mimeType.includes('webm') ? 'webm' : 'ogg';
        const file = new File([blob], `voice-note-${Date.now()}.${ext}`, { type: mimeType });
        onChange(file, Math.max(1, localSeconds));
      };

      recorder.start();
      setRecording(true);
      setElapsed(0);

      timerRef.current = setInterval(() => {
        localSeconds += 1;
        setElapsed(localSeconds);
        if (localSeconds >= 15) {
          stopRecording();
        }
      }, 1000);
    } catch {
      setError('মাইক্রোফোন পারমিশন পাওয়া যায়নি। চাইলে অডিও ফাইল আপলোড করতে পারেন।');
    }
  };

  return (
    <div className="rounded-xl border border-dashed border-[#0D4F4F]/30 bg-[#E6F4F1]/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-[#0D4F4F]">১৫ সেকেন্ডের বাংলা ভয়েস নোট (ঐচ্ছিক)</p>
          <p className="text-xs text-[#475569]">লিখতে কষ্ট হলে মুখে বলুন সমস্যা কী — টেকনিশিয়ান শুনে বুঝে নেবে।</p>
        </div>

        <div className="flex items-center gap-2">
          {!recording && !value && (
            <>
              <button
                type="button"
                onClick={() => void startRecording()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D4F4F] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#083333] cursor-pointer"
              >
                <Mic className="w-4 h-4 text-[#F59E0B]" /> রেকর্ড শুরু
              </button>
              <label className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#475569] hover:border-[#0D4F4F] cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> অডিও ফাইল
                <input
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onChange(f, null);
                  }}
                />
              </label>
            </>
          )}

          {recording && (
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#EF4444] px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
            >
              <Square className="w-3.5 h-3.5 fill-white" /> থামান ({elapsed}s / 15s)
            </button>
          )}
        </div>
      </div>

      {value && previewUrl && (
        <div className="mt-3 flex items-center gap-3 rounded-lg bg-white border border-[#E2E8F0] p-2.5">
          <audio controls src={previewUrl} className="h-9 flex-1 min-w-0" />
          {durationSec && <span className="text-xs font-semibold text-[#475569] shrink-0">{durationSec}s</span>}
          <button
            type="button"
            onClick={() => onChange(null, null)}
            className="p-1.5 rounded-lg text-[#EF4444] hover:bg-[#EF4444]/10 cursor-pointer"
            aria-label="Remove voice note"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && <p className="mt-2 text-xs text-[#EF4444] font-medium">{error}</p>}
    </div>
  );
}
