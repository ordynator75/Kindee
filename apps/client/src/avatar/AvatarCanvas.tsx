// ============================================================
// AvatarCanvas — renders the avatar character on canvas
// ============================================================

import React, { useEffect, useRef } from 'react';
import type { AvatarState } from './avatar-animator';

interface Props {
  state: AvatarState;
  width?: number;
  height?: number;
}

const COLORS = {
  body: '#6C5CE7',
  bodyLight: '#A29BFE',
  face: '#FFF3E0',
  eyes: '#2D3436',
  eyeWhite: '#FFFFFF',
  mouth: '#E17055',
  blush: '#FDCB6E',
  arms: '#6C5CE7',
};

export function AvatarCanvas({ state, width = 400, height = 500 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cx = width / 2;
    const cy = height / 2;

    // Clear
    ctx.clearRect(0, 0, width, height);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(state.bodyScale, state.bodyScale);

    // Body (round, friendly shape)
    ctx.beginPath();
    ctx.ellipse(0, 20, 80, 100, 0, 0, Math.PI * 2);
    const bodyGrad = ctx.createRadialGradient(0, 0, 20, 0, 20, 100);
    bodyGrad.addColorStop(0, COLORS.bodyLight);
    bodyGrad.addColorStop(1, COLORS.body);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Left arm
    ctx.save();
    ctx.translate(-70, -10);
    ctx.rotate(-state.armAngle - 0.3);
    ctx.beginPath();
    ctx.ellipse(0, 30, 18, 40, 0, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.arms;
    ctx.fill();
    ctx.restore();

    // Right arm
    ctx.save();
    ctx.translate(70, -10);
    ctx.rotate(state.armAngle + 0.3);
    ctx.beginPath();
    ctx.ellipse(0, 30, 18, 40, 0, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.arms;
    ctx.fill();
    ctx.restore();

    // Head
    ctx.save();
    ctx.rotate(state.headTilt);

    // Face circle
    ctx.beginPath();
    ctx.arc(0, -80, 60, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.face;
    ctx.fill();

    // Eyes
    const eyeY = -90;
    const eyeSpacing = 22;
    const eyeHeight = state.eyeBlink ? 2 : 12;

    // Left eye
    ctx.beginPath();
    ctx.ellipse(-eyeSpacing, eyeY, 8, eyeHeight, 0, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.eyeWhite;
    ctx.fill();
    if (!state.eyeBlink) {
      ctx.beginPath();
      ctx.arc(-eyeSpacing, eyeY, 5, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.eyes;
      ctx.fill();
      // Eye shine
      ctx.beginPath();
      ctx.arc(-eyeSpacing - 2, eyeY - 2, 2, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
    }

    // Right eye
    ctx.beginPath();
    ctx.ellipse(eyeSpacing, eyeY, 8, eyeHeight, 0, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.eyeWhite;
    ctx.fill();
    if (!state.eyeBlink) {
      ctx.beginPath();
      ctx.arc(eyeSpacing, eyeY, 5, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.eyes;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(eyeSpacing - 2, eyeY - 2, 2, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
    }

    // Blush
    ctx.beginPath();
    ctx.ellipse(-35, -75, 12, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(253, 203, 110, 0.4)';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(35, -75, 12, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(253, 203, 110, 0.4)';
    ctx.fill();

    // Mouth
    const mouthY = -65;
    const mouthOpen = state.mouthOpen;
    ctx.beginPath();
    if (mouthOpen > 0.05) {
      // Open mouth
      ctx.ellipse(0, mouthY, 12, 4 + mouthOpen * 10, 0, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.mouth;
      ctx.fill();
    } else {
      // Smile
      ctx.arc(0, mouthY - 5, 15, 0.2, Math.PI - 0.2);
      ctx.strokeStyle = COLORS.mouth;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // Ears / antennae (cute detail)
    ctx.beginPath();
    ctx.ellipse(-40, -130, 12, 18, -0.3, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.body;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(40, -130, 12, 18, 0.3, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.body;
    ctx.fill();

    ctx.restore(); // head tilt

    // Feet
    ctx.beginPath();
    ctx.ellipse(-30, 115, 25, 12, 0, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.body;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(30, 115, 25, 12, 0, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.body;
    ctx.fill();

    ctx.restore(); // body scale

    // Emotion indicator (subtle glow)
    const glowColor = {
      happy: 'rgba(108, 92, 231, 0.15)',
      calm: 'rgba(116, 185, 255, 0.15)',
      excited: 'rgba(253, 203, 110, 0.2)',
      encouraging: 'rgba(0, 206, 201, 0.15)',
      listening: 'rgba(162, 155, 254, 0.1)',
    }[state.emotion];

    const glowGrad = ctx.createRadialGradient(cx, cy, 50, cx, cy, 200);
    glowGrad.addColorStop(0, glowColor);
    glowGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(0, 0, width, height);
  }, [state, width, height]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{ display: 'block' }}
    />
  );
}
