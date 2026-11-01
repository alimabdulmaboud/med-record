"use client";

import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';

export interface PrescriptionQrCodeProps {
  value: string;
  size?: number;
  className?: string;
  caption?: string;
}

export function PrescriptionQrCode({
  value,
  size = 90,
  className = '',
  caption,
}: PrescriptionQrCodeProps) {
  const [svgString, setSvgString] = useState<string>('');

  useEffect(() => {
    let isMounted = true;
    if (value) {
      QRCode.toString(value, {
        type: 'svg',
        width: size,
        margin: 1,
        color: {
          dark: '#0f172a', // slate-900
          light: '#ffffff',
        },
        errorCorrectionLevel: 'M',
      })
        .then((svg) => {
          if (isMounted) {
            setSvgString(svg);
          }
        })
        .catch((err) => {
          console.error('Failed to generate prescription QR code:', err);
        });
    }
    return () => {
      isMounted = false;
    };
  }, [value, size]);

  return (
    <div
      className={`inline-flex flex-col items-center justify-center p-1.5 bg-white border border-slate-300 rounded-md shadow-2xs print:border-slate-800 print:shadow-none ${className}`}
      dir="rtl"
    >
      <div
        className="flex items-center justify-center overflow-hidden"
        style={{ width: size, height: size }}
      >
        {svgString ? (
          <div
            className="w-full h-full [&>svg]:w-full [&>svg]:h-full"
            dangerouslySetInnerHTML={{ __html: svgString }}
          />
        ) : (
          <div
            className="w-full h-full bg-slate-100 flex items-center justify-center border border-dashed border-slate-300 text-slate-400 text-[9px] font-mono"
            style={{ width: size, height: size }}
          >
            QR
          </div>
        )}
      </div>

      {caption && (
        <span className="text-[8px] font-bold text-slate-600 mt-1 text-center tracking-tight leading-none print:text-black">
          {caption}
        </span>
      )}
    </div>
  );
}
