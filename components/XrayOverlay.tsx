'use client';

import { useRef, useEffect } from 'react';
import type { SpineAnalysis, Vertebra, CobbAngle } from '@/lib/types';
import { getVertebraColor } from '@/lib/spineGeometry';

interface Props {
  imageUrl: string;
  analysis: SpineAnalysis;
}

export default function XrayOverlay({ imageUrl, analysis }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !analysis) return;

    const img = new window.Image();
    img.onload = () => {
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      drawOverlay(canvas, analysis, img.naturalWidth, img.naturalHeight);
    };
    img.src = imageUrl;
  }, [imageUrl, analysis]);

  return (
    <div className="relative inline-block">
      <img
        src={imageUrl}
        alt="Spine X-Ray"
        className="block max-h-[calc(100vh-164px)] w-auto"
      />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />
    </div>
  );
}

function drawOverlay(
  canvas: HTMLCanvasElement,
  analysis: SpineAnalysis,
  imgW: number,
  imgH: number,
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, imgW, imgH);

  const lw = Math.max(1.5, imgW / 600);
  const fontSize = Math.max(10, imgW / 90);

  for (const v of analysis.vertebrae) {
    const cx = v.centerX * imgW;
    const cy = v.centerY * imgH;
    const w = v.width * imgW;
    const h = v.height * imgH;
    const angle = (v.tiltAngle * Math.PI) / 180;
    const color = getVertebraColor(v);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    ctx.globalAlpha = 0.15;
    ctx.fillStyle = color;
    ctx.fillRect(-w / 2, -h / 2, w, h);

    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.strokeRect(-w / 2, -h / 2, w, h);

    ctx.restore();
    ctx.globalAlpha = 1;

    // Label
    ctx.font = `bold ${fontSize}px monospace`;
    const tw = ctx.measureText(v.label).width;
    const lx = cx - w / 2 - 2;
    const ly = cy - h / 2 - 4;

    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(lx - 2, ly - fontSize, tw + 4, fontSize + 3);
    ctx.fillStyle = color;
    ctx.fillText(v.label, lx, ly);
  }

  for (const cobb of analysis.cobbAngles) {
    drawCobbAngle(ctx, cobb, analysis.vertebrae, imgW, imgH, lw, fontSize);
  }
}

function drawCobbAngle(
  ctx: CanvasRenderingContext2D,
  cobb: CobbAngle,
  vertebrae: Vertebra[],
  imgW: number,
  imgH: number,
  lw: number,
  fontSize: number,
) {
  const topV = vertebrae.find((v) => v.label === cobb.topVertebra);
  const botV = vertebrae.find((v) => v.label === cobb.bottomVertebra);
  if (!topV || !botV) return;

  const ext = imgW * 0.09;
  const color = '#fbbf24';

  const topCx = topV.centerX * imgW;
  const topCy = (topV.centerY - topV.height / 2) * imgH;
  const topA = (topV.tiltAngle * Math.PI) / 180;

  const botCx = botV.centerX * imgW;
  const botCy = (botV.centerY + botV.height / 2) * imgH;
  const botA = (botV.tiltAngle * Math.PI) / 180;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw * 1.5;
  ctx.setLineDash([imgW / 70, imgW / 140]);

  ctx.beginPath();
  ctx.moveTo(topCx - Math.cos(topA) * ext, topCy - Math.sin(topA) * ext);
  ctx.lineTo(topCx + Math.cos(topA) * ext, topCy + Math.sin(topA) * ext);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(botCx - Math.cos(botA) * ext, botCy - Math.sin(botA) * ext);
  ctx.lineTo(botCx + Math.cos(botA) * ext, botCy + Math.sin(botA) * ext);
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.restore();

  const midX = Math.max(topCx, botCx) + ext * 1.1;
  const midY = (topCy + botCy) / 2;
  const label = `${cobb.angle}°`;

  ctx.font = `bold ${fontSize * 1.4}px monospace`;
  const tw = ctx.measureText(label).width;
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(midX - 3, midY - fontSize * 1.4, tw + 6, fontSize * 1.6);
  ctx.fillStyle = color;
  ctx.fillText(label, midX, midY);
}
