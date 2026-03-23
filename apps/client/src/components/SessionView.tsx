// ============================================================
// SessionView — main session UI with avatar and camera preview
// ============================================================

import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { ServerMessage, AgeGroup, SensorFrame } from '@kindee/shared';
import type { StateSyncMsg } from '@kindee/shared';
import { AvatarCanvas } from '../avatar/AvatarCanvas';
import { AvatarAnimator } from '../avatar/avatar-animator';
import { TTSPlayer } from '../avatar/tts-player';
import { AudioPipeline } from '../sensory/audio-pipeline';
import { VideoPipeline } from '../sensory/video-pipeline';
import { FeatureSender } from '../sensory/feature-sender';
import { useWebSocket } from '../hooks/useWebSocket';
import { DebugPanel } from './DebugPanel';

interface Props {
  childName: string;
  ageGroup: AgeGroup;
  interests: string[];
  onEnd: () => void;
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #0a0a1a 0%, #1a1a3e 100%)',
    position: 'relative' as const,
  },
  avatarArea: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '2rem',
  },
  cameraPreview: {
    position: 'absolute' as const,
    bottom: '100px',
    right: '20px',
    width: '160px',
    height: '120px',
    borderRadius: '12px',
    overflow: 'hidden',
    border: '2px solid rgba(255,255,255,0.2)',
    background: '#000',
  },
  controls: {
    position: 'absolute' as const,
    bottom: '20px',
    display: 'flex',
    gap: '1rem',
  },
  endButton: {
    padding: '0.75rem 2rem',
    borderRadius: '12px',
    border: '1px solid rgba(255,100,100,0.3)',
    background: 'rgba(255,100,100,0.1)',
    color: '#ff6464',
    fontSize: '0.9rem',
    cursor: 'pointer',
  },
  debugToggle: {
    padding: '0.75rem 1.5rem',
    borderRadius: '12px',
    border: '1px solid rgba(255,255,255,0.2)',
    background: 'rgba(255,255,255,0.05)',
    color: 'rgba(255,255,255,0.6)',
    fontSize: '0.9rem',
    cursor: 'pointer',
  },
  statusBadge: {
    position: 'absolute' as const,
    top: '20px',
    left: '20px',
    padding: '0.5rem 1rem',
    borderRadius: '8px',
    fontSize: '0.8rem',
    fontWeight: 500,
  },
  greeting: {
    position: 'absolute' as const,
    top: '20px',
    right: '20px',
    color: 'rgba(255,255,255,0.5)',
    fontSize: '0.9rem',
  },
};

export function SessionView({ childName, ageGroup, interests, onEnd }: Props) {
  const animatorRef = useRef(new AvatarAnimator());
  const ttsRef = useRef(new TTSPlayer());
  const audioRef = useRef(new AudioPipeline());
  const videoRef = useRef(new VideoPipeline());
  const senderRef = useRef<FeatureSender | null>(null);
  const cameraRef = useRef<HTMLDivElement>(null);

  const [avatarState, setAvatarState] = useState(animatorRef.current.update(0));
  const [stateSync, setStateSync] = useState<StateSyncMsg | null>(null);
  const [showDebug, setShowDebug] = useState(false);
  const [sessionActive, setSessionActive] = useState(false);

  // Handle server messages
  const handleMessage = useCallback((msg: ServerMessage) => {
    switch (msg.type) {
      case 'session_ready':
        setSessionActive(true);
        // Start sensor pipeline
        if (senderRef.current) {
          senderRef.current.start(msg.sessionId);
        }
        // Welcome animation
        animatorRef.current.play('wave', 2000);
        break;

      case 'avatar_command': {
        const cmd = msg.command;
        if (cmd.type === 'speak' && cmd.speak) {
          ttsRef.current.speak(cmd.speak.text, {
            rate: cmd.speak.rate,
            pitch: cmd.speak.pitch,
            lang: cmd.speak.lang,
          });
        }
        if (cmd.type === 'animate' && cmd.animate) {
          animatorRef.current.play(cmd.animate.name, cmd.animate.duration);
        }
        if (cmd.type === 'compound' && cmd.compound) {
          for (const sub of cmd.compound) {
            if (sub.type === 'speak' && sub.speak) {
              ttsRef.current.speak(sub.speak.text, {
                rate: sub.speak.rate,
                pitch: sub.speak.pitch,
                lang: sub.speak.lang,
              });
            }
            if (sub.type === 'animate' && sub.animate) {
              animatorRef.current.play(sub.animate.name, sub.animate.duration);
            }
          }
        }
        // Track prompt timing
        senderRef.current?.onPromptSent(msg.promptStart);
        break;
      }

      case 'state_sync':
        setStateSync(msg);
        break;

      case 'session_paused':
        animatorRef.current.play('idle');
        animatorRef.current.setEmotion('calm');
        break;

      case 'session_ended':
        setSessionActive(false);
        animatorRef.current.play('wave', 2000);
        break;
    }
  }, []);

  const { connect, disconnect, send, connectionState } = useWebSocket(handleMessage);

  // Initialize everything
  useEffect(() => {
    const init = async () => {
      await audioRef.current.start();
      await videoRef.current.start();

      // Setup TTS callbacks
      ttsRef.current.onSpeakStart(() => {
        animatorRef.current.setSpeaking(true);
      });
      ttsRef.current.onSpeakEnd((ts) => {
        animatorRef.current.setSpeaking(false);
        senderRef.current?.onTTSEnd(ts);
      });

      // Setup feature sender
      const sendFrame = (frame: SensorFrame) => {
        send({ type: 'sensor_frame', frame });
      };
      senderRef.current = new FeatureSender(
        audioRef.current,
        videoRef.current,
        sendFrame
      );

      // Attach camera preview
      const videoEl = videoRef.current.getVideoElement();
      if (videoEl && cameraRef.current) {
        videoEl.style.width = '100%';
        videoEl.style.height = '100%';
        videoEl.style.objectFit = 'cover';
        videoEl.style.transform = 'scaleX(-1)';
        cameraRef.current.appendChild(videoEl);
      }

      // Connect and start session
      connect();
      setTimeout(() => {
        send({
          type: 'session_start',
          childName,
          ageGroup,
          interests,
        });
      }, 500);
    };

    init();

    return () => {
      senderRef.current?.stop();
      audioRef.current.stop();
      videoRef.current.stop();
      ttsRef.current.cancel();
      disconnect();
    };
  }, []);  // eslint-disable-line react-hooks/exhaustive-deps

  // Animation loop
  useEffect(() => {
    let lastTime = performance.now();
    let animFrameId: number;

    const loop = (time: number) => {
      const delta = time - lastTime;
      lastTime = time;
      const state = animatorRef.current.update(delta);
      setAvatarState(state);
      animFrameId = requestAnimationFrame(loop);
    };

    animFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animFrameId);
  }, []);

  const handleEnd = () => {
    send({ type: 'session_end', reason: 'parent_stop' });
    senderRef.current?.stop();
    onEnd();
  };

  const statusColor = connectionState === 'connected'
    ? 'rgba(0,206,201,0.2)'
    : connectionState === 'connecting'
      ? 'rgba(253,203,110,0.2)'
      : 'rgba(255,100,100,0.2)';

  const statusText = connectionState === 'connected'
    ? (sessionActive ? 'Aktywna sesja' : 'Polaczono')
    : connectionState === 'connecting'
      ? 'Laczenie...'
      : 'Rozlaczono';

  return (
    <div style={styles.container}>
      <div
        style={{
          ...styles.statusBadge,
          background: statusColor,
          color: connectionState === 'connected' ? '#00CEC9' : '#FDCB6E',
        }}
      >
        {statusText}
      </div>

      <div style={styles.greeting}>
        {childName}
      </div>

      <div style={styles.avatarArea}>
        <AvatarCanvas state={avatarState} width={400} height={500} />
      </div>

      <div ref={cameraRef} style={styles.cameraPreview} />

      <div style={styles.controls}>
        <button style={styles.endButton} onClick={handleEnd}>
          Zakoncz
        </button>
        <button
          style={styles.debugToggle}
          onClick={() => setShowDebug(!showDebug)}
        >
          {showDebug ? 'Ukryj debug' : 'Debug'}
        </button>
      </div>

      {showDebug && stateSync && <DebugPanel stateSync={stateSync} />}
    </div>
  );
}
