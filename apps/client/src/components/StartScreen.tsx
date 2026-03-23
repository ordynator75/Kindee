// ============================================================
// StartScreen — initial setup before session begins
// ============================================================

import React, { useState } from 'react';
import type { AgeGroup } from '@kindee/shared';

interface Props {
  onStart: (childName: string, ageGroup: AgeGroup, interests: string[]) => void;
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    padding: '2rem',
    background: 'linear-gradient(135deg, #0a0a1a 0%, #1a1a3e 100%)',
  },
  card: {
    background: 'rgba(255,255,255,0.06)',
    borderRadius: '24px',
    padding: '3rem',
    maxWidth: '480px',
    width: '100%',
    backdropFilter: 'blur(20px)',
    border: '1px solid rgba(255,255,255,0.1)',
  },
  title: {
    fontSize: '2.5rem',
    fontWeight: 700,
    textAlign: 'center' as const,
    marginBottom: '0.5rem',
    background: 'linear-gradient(135deg, #6C5CE7, #A29BFE)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  subtitle: {
    textAlign: 'center' as const,
    color: 'rgba(255,255,255,0.6)',
    marginBottom: '2rem',
    fontSize: '1rem',
  },
  label: {
    display: 'block',
    marginBottom: '0.5rem',
    color: 'rgba(255,255,255,0.8)',
    fontSize: '0.9rem',
    fontWeight: 500,
  },
  input: {
    width: '100%',
    padding: '0.75rem 1rem',
    borderRadius: '12px',
    border: '1px solid rgba(255,255,255,0.15)',
    background: 'rgba(255,255,255,0.05)',
    color: '#fff',
    fontSize: '1rem',
    marginBottom: '1.5rem',
    outline: 'none',
  },
  select: {
    width: '100%',
    padding: '0.75rem 1rem',
    borderRadius: '12px',
    border: '1px solid rgba(255,255,255,0.15)',
    background: 'rgba(255,255,255,0.05)',
    color: '#fff',
    fontSize: '1rem',
    marginBottom: '1.5rem',
    outline: 'none',
  },
  button: {
    width: '100%',
    padding: '1rem',
    borderRadius: '16px',
    border: 'none',
    background: 'linear-gradient(135deg, #6C5CE7, #A29BFE)',
    color: '#fff',
    fontSize: '1.1rem',
    fontWeight: 600,
    cursor: 'pointer',
    marginTop: '1rem',
    transition: 'transform 0.2s, box-shadow 0.2s',
  },
  interestsHint: {
    fontSize: '0.8rem',
    color: 'rgba(255,255,255,0.4)',
    marginTop: '-1rem',
    marginBottom: '1.5rem',
  },
};

export function StartScreen({ onStart }: Props) {
  const [name, setName] = useState('');
  const [ageGroup, setAgeGroup] = useState<AgeGroup>('5-6');
  const [interests, setInterests] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const interestsList = interests
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    onStart(name.trim(), ageGroup, interestsList);
  };

  return (
    <div style={styles.container}>
      <form onSubmit={handleSubmit} style={styles.card}>
        <h1 style={styles.title}>Kindee</h1>
        <p style={styles.subtitle}>Cyfrowy Animator Zabawy</p>

        <label style={styles.label}>Jak masz na imie?</label>
        <input
          style={styles.input}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Wpisz imie dziecka..."
          autoFocus
        />

        <label style={styles.label}>Ile masz lat?</label>
        <select
          style={styles.select}
          value={ageGroup}
          onChange={(e) => setAgeGroup(e.target.value as AgeGroup)}
        >
          <option value="3-4">3-4 lata</option>
          <option value="5-6">5-6 lat</option>
          <option value="7-9">7-9 lat</option>
        </select>

        <label style={styles.label}>Co lubisz? (opcjonalnie)</label>
        <input
          style={styles.input}
          value={interests}
          onChange={(e) => setInterests(e.target.value)}
          placeholder="np. dinozaury, rysowanie, taniec..."
        />
        <p style={styles.interestsHint}>Rozdziel przecinkami</p>

        <button
          type="submit"
          style={styles.button}
          onMouseOver={(e) => {
            (e.target as HTMLElement).style.transform = 'scale(1.02)';
            (e.target as HTMLElement).style.boxShadow = '0 8px 30px rgba(108,92,231,0.4)';
          }}
          onMouseOut={(e) => {
            (e.target as HTMLElement).style.transform = 'scale(1)';
            (e.target as HTMLElement).style.boxShadow = 'none';
          }}
        >
          Zaczynamy!
        </button>
      </form>
    </div>
  );
}
