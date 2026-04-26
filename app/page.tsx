'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import Image from 'next/image'
import { supabaseClient } from '@/lib/supabase'

// ─── Types ────────────────────────────────────────────────────────────────────

type NoteRecord    = { id: string; content: string; mood: string; created_at: string }
type MusicRecord   = { id: string; title: string; artist: string; youtube_url: string; created_at: string }
type CalendarEvent = { id: string; title: string; date: string; color: string; created_at: string }
type Tab           = 'game' | 'music' | 'home' | 'calendar' | 'settings'

type Bubble = {
  id: number
  x: number
  y: number
  size: number
  color: string
  speed: number
  emoji: string
  popped: boolean
}

// ─── Constants ────────────────────────────────────────────────────────────────

const MOODS = [
  { label: 'Venting',  emoji: '😤', color: '#f87171' },
  { label: 'Sad',      emoji: '🥺', color: '#60a5fa' },
  { label: 'Happy',    emoji: '🌸', color: '#f472b6' },
  { label: 'Anxious',  emoji: '😰', color: '#fb923c' },
  { label: 'Grateful', emoji: '🫶', color: '#4ade80' },
  { label: 'Idk',      emoji: '🌙', color: '#c084fc' },
]

const EVENT_COLORS = ['#f472b6','#fb7185','#c084fc','#60a5fa','#4ade80','#facc15']

const PLACEHOLDERS = [
  'So... this is what happened today.',
  'I still can’t believe they actually did that.',
  'Lately everything feels a little heavy.',
  'No one asked, but I need to get this out.',
  'Honestly... where do I even start?',
  'Can I be real for a second?',
]

const BUBBLE_COLORS = ['#f472b6','#fb7185','#c084fc','#60a5fa','#4ade80','#facc15','#fb923c','#e879f9']
const BUBBLE_EMOJIS = ['🌸','💕','✨','💥','💫','🌷','🦋','🍓','🌺','💖','🎀','🌙']

function getYouTubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([^&\n?#]{11})/)
  return m ? m[1] : null
}

function todayStr() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}

function dateStr(y: number, m: number, d: number) {
  return `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`
}

// ─── Icons ────────────────────────────────────────────────────────────────────

const icons = {
  home: (on: boolean) => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill={on ? 'var(--pink)' : 'none'} stroke={on ? 'var(--pink)' : 'var(--muted)'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9.5L12 3l9 6.5V20a1 1 0 01-1 1H4a1 1 0 01-1-1z"/><path d="M9 21V12h6v9"/>
    </svg>
  ),
  music: (on: boolean) => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={on ? 'var(--pink)' : 'var(--muted)'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18V5l12-2v13"/>
      <circle cx="6" cy="18" r="3" fill={on ? 'var(--pink)' : 'none'} stroke={on ? 'var(--pink)' : 'var(--muted)'}/>
      <circle cx="18" cy="16" r="3" fill={on ? 'var(--pink)' : 'none'} stroke={on ? 'var(--pink)' : 'var(--muted)'}/>
    </svg>
  ),
  calendar: (on: boolean) => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={on ? 'var(--pink)' : 'var(--muted)'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="3"/>
      <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  ),
  settings: (on: boolean) => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={on ? 'var(--pink)' : 'var(--muted)'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3"/>
      <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/>
    </svg>
  ),
  game: (on: boolean) => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={on ? 'var(--pink)' : 'var(--muted)'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" fill={on ? 'var(--pink-soft)' : 'none'}/>
      <circle cx="12" cy="12" r="3" fill={on ? 'var(--pink)' : 'none'}/>
      <circle cx="12" cy="5" r="1" fill={on ? 'var(--pink)' : 'var(--muted)'}/>
      <circle cx="12" cy="19" r="1" fill={on ? 'var(--pink)' : 'var(--muted)'}/>
      <circle cx="5" cy="12" r="1" fill={on ? 'var(--pink)' : 'var(--muted)'}/>
      <circle cx="19" cy="12" r="1" fill={on ? 'var(--pink)' : 'var(--muted)'}/>
    </svg>
  ),
  trash: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6M9 6V4h6v2"/>
    </svg>
  ),
  plus: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  x: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  chevL: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15 18 9 12 15 6"/>
    </svg>
  ),
  chevR: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6"/>
    </svg>
  ),
  moon: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>
  ),
  sun: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
      <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
    </svg>
  ),
}

// ─── Bottom Sheet ─────────────────────────────────────────────────────────────

function BottomSheet({ onClose, title, children }: { onClose: () => void; title: string; children: React.ReactNode }) {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 200, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(6px)' }} />
      <div className="fade-up" style={{ position: 'relative', background: 'var(--card)', borderRadius: '28px 28px 0 0', padding: '12px 22px 44px', width: '100%', maxWidth: '520px', margin: '0 auto', boxShadow: '0 -8px 48px rgba(244,114,182,0.2)' }}>
        <div style={{ width: '40px', height: '4px', borderRadius: '2px', background: 'var(--border)', margin: '0 auto 20px' }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2 style={{ fontFamily: 'Playfair Display, serif', fontSize: '20px', color: 'var(--text)' }}>{title}</h2>
          <button onClick={onClose} style={{ background: 'var(--bg2)', border: 'none', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--muted)' }}>
            {icons.x()}
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

// ─── Add Music Modal ──────────────────────────────────────────────────────────

function AddMusicModal({ onClose, onSave }: { onClose: () => void; onSave: (item: Omit<MusicRecord, 'id'|'created_at'>) => Promise<void> }) {
  const [title, setTitle]   = useState('')
  const [artist, setArtist] = useState('')
  const [url, setUrl]       = useState('')
  const [err, setErr]       = useState('')
  const [saving, setSaving] = useState(false)
  const previewId = getYouTubeId(url)

  async function submit() {
    if (!title.trim() || !url.trim()) return
    if (!previewId) { setErr('Paste a valid YouTube link 🎵'); return }
    setSaving(true)
    await onSave({ title: title.trim(), artist: artist.trim(), youtube_url: url.trim() })
    setSaving(false); onClose()
  }

  return (
    <BottomSheet onClose={onClose} title="Add to playlist 🎶">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div>
          <span className="label">Song title *</span>
          <input className="input-field" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Ivy" style={{ padding: '11px 14px' }} />
        </div>
        <div>
          <span className="label">Artist</span>
          <input className="input-field" value={artist} onChange={e => setArtist(e.target.value)} placeholder="e.g. Frank Ocean" style={{ padding: '11px 14px' }} />
        </div>
        <div>
          <span className="label">YouTube URL *</span>
          <input className="input-field" value={url} onChange={e => { setUrl(e.target.value); setErr('') }} placeholder="https://youtube.com/watch?v=..." style={{ padding: '11px 14px', borderColor: err ? '#f87171' : undefined }} />
          {err && <p style={{ fontSize: '11px', color: '#f87171', marginTop: '4px' }}>{err}</p>}
        </div>
        {previewId && (
          <div style={{ borderRadius: '14px', overflow: 'hidden', border: '1.5px solid var(--border)', position: 'relative' }}>
            <Image src={`https://img.youtube.com/vi/${previewId}/hqdefault.jpg`} alt="preview" width={480} height={150} style={{ width: '100%', height: '150px', objectFit: 'cover', display: 'block' }} unoptimized />
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.45), transparent)', display: 'flex', alignItems: 'flex-end', padding: '10px 12px' }}>
              <span style={{ color: 'white', fontSize: '12px', fontWeight: '600' }}>✓ Looks good!</span>
            </div>
          </div>
        )}
        <button className="btn-pink" onClick={submit} disabled={saving || !title.trim() || !url.trim()} style={{ padding: '13px', fontSize: '14px', marginTop: '2px' }}>
          {saving ? 'Adding...' : 'Add to my playlist 🌸'}
        </button>
      </div>
    </BottomSheet>
  )
}

// ─── Add Event Modal ──────────────────────────────────────────────────────────

function AddEventModal({ date, onClose, onSave }: { date: string; onClose: () => void; onSave: (e: Omit<CalendarEvent,'id'|'created_at'>) => Promise<void> }) {
  const [title, setTitle] = useState('')
  const [color, setColor] = useState(EVENT_COLORS[0])
  const [saving, setSaving] = useState(false)
  const display = new Date(date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

  async function submit() {
    if (!title.trim()) return
    setSaving(true)
    await onSave({ title: title.trim(), date, color })
    setSaving(false); onClose()
  }

  return (
    <BottomSheet onClose={onClose} title={`✨ ${display}`}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <span className="label">What&apos;s happening?</span>
          <input className="input-field" value={title} onChange={e => setTitle(e.target.value)} placeholder="Add an event..." style={{ padding: '12px 14px' }} autoFocus onKeyDown={e => e.key === 'Enter' && submit()} />
        </div>
        <div>
          <span className="label">Pick a color 🎨</span>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {EVENT_COLORS.map(c => (
              <button key={c} onClick={() => setColor(c)} style={{ width: '32px', height: '32px', borderRadius: '50%', background: c, border: `3px solid ${color === c ? 'var(--text)' : 'transparent'}`, cursor: 'pointer', transition: 'transform 0.15s, border 0.15s', transform: color === c ? 'scale(1.15)' : 'scale(1)' }} />
            ))}
          </div>
        </div>
        <button className="btn-pink" onClick={submit} disabled={saving || !title.trim()} style={{ padding: '13px', fontSize: '14px' }}>
          {saving ? 'Saving...' : 'Save event 🌷'}
        </button>
      </div>
    </BottomSheet>
  )
}

// ─── Bubble Pop Game — canvas-based, no lag, no img tags ─────────────────────

function BubbleGame() {
  const canvasRef     = useRef<HTMLCanvasElement>(null)
  const bubblesRef    = useRef<Bubble[]>([])
  const scoreRef      = useRef(0)
  const timeRef       = useRef(30)
  const comboRef2     = useRef(0)
  const comboTimer    = useRef<ReturnType<typeof setTimeout> | null>(null)
  const rafRef        = useRef<number | null>(null)
  const timerInterval = useRef<ReturnType<typeof setInterval> | null>(null)
  const nextId        = useRef(0)
  const playingRef    = useRef(false)
  const comboFlash    = useRef({ text: '', opacity: 0 })
  const popsRef       = useRef<{ x: number; y: number; born: number; particles: { vx: number; vy: number; emoji: string }[] }[]>([])
  const [score, setScore]         = useState(0)
  const [highScore, setHighScore] = useState(0)
  const highScoreRef              = useRef(0)
  const [timeLeft, setTimeLeft]   = useState(30)
  const [playing, setPlaying]     = useState(false)
  const [gameOver, setGameOver]   = useState(false)

  // Load high score once using ref to avoid setState-in-effect lint error
  const hsLoaded = useRef(false)
  if (!hsLoaded.current && typeof window !== 'undefined') {
    hsLoaded.current = true
    const saved = parseInt(localStorage.getItem('ellies-bubble-highscore') || '0', 10)
    if (saved > 0) {
      highScoreRef.current = saved
      // We set during render (before paint) which is allowed for initialization
    }
  }

  function makeBubble(W: number, H: number): Bubble {
    const size = 46 + Math.random() * 38
    return {
      id: nextId.current++,
      x: size + Math.random() * (W - size * 2),
      y: H + size,
      size,
      color: BUBBLE_COLORS[Math.floor(Math.random() * BUBBLE_COLORS.length)],
      speed: 1.0 + Math.random() * 1.4,
      emoji: BUBBLE_EMOJIS[Math.floor(Math.random() * BUBBLE_EMOJIS.length)],
      popped: false,
    }
  }

  function drawFrame() {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const W = canvas.width
    const H = canvas.height

    ctx.clearRect(0, 0, W, H)

    const alive: Bubble[] = []
    for (const b of bubblesRef.current) {
      b.y -= b.speed
      if (b.y + b.size > 0) alive.push(b)
    }
    if (alive.length < 10 && Math.random() < 0.025) alive.push(makeBubble(W, H))
    bubblesRef.current = alive

    for (const b of alive) {
      const cx = b.x + b.size / 2
      const cy = b.y + b.size / 2
      const r  = b.size / 2

      const glow = ctx.createRadialGradient(cx, cy, r * 0.3, cx, cy, r)
      glow.addColorStop(0, b.color + 'cc')
      glow.addColorStop(1, b.color + '22')
      ctx.beginPath(); ctx.arc(cx, cy, r + 4, 0, Math.PI * 2); ctx.fillStyle = glow; ctx.fill()

      const grad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.05, cx, cy, r)
      grad.addColorStop(0, '#ffffffdd')
      grad.addColorStop(0.4, b.color + 'bb')
      grad.addColorStop(1, b.color + 'ff')
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = grad; ctx.fill()
      ctx.strokeStyle = b.color + '99'; ctx.lineWidth = 2; ctx.stroke()

      ctx.beginPath(); ctx.arc(cx - r * 0.28, cy - r * 0.28, r * 0.22, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill()

      ctx.font = `${r * 0.85}px serif`
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillText(b.emoji, cx, cy + r * 0.06)
    }

    // Draw pop particles
    const now = performance.now()
    popsRef.current = popsRef.current.filter(p => now - p.born < 600)
    for (const p of popsRef.current) {
      const age = (now - p.born) / 600
      for (let i = 0; i < p.particles.length; i++) {
        const pt = p.particles[i]
        const px = p.x + pt.vx * age * 40
        const py = p.y + pt.vy * age * 40 - age * age * 60
        ctx.save()
        ctx.globalAlpha = Math.max(0, 1 - age * 1.4)
        ctx.font = `${14 + (1 - age) * 10}px serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(pt.emoji, px, py)
        ctx.restore()
      }
    }

    if (comboFlash.current.opacity > 0) {
      ctx.save(); ctx.globalAlpha = comboFlash.current.opacity
      ctx.font = 'bold 20px Poppins, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillStyle = '#f472b6'; ctx.fillText(comboFlash.current.text, W / 2, 48)
      ctx.restore()
      comboFlash.current.opacity = Math.max(0, comboFlash.current.opacity - 0.018)
    }

    if (playingRef.current) rafRef.current = requestAnimationFrame(drawFrame)
  }

  const endGame = useCallback(() => {
    playingRef.current = false
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    if (timerInterval.current) clearInterval(timerInterval.current)
    const finalScore = scoreRef.current
    setScore(finalScore)
    setPlaying(false)
    setGameOver(true)
    const next = Math.max(highScoreRef.current, finalScore)
    highScoreRef.current = next
    localStorage.setItem('ellies-bubble-highscore', String(next))
    setHighScore(next)
  }, [])

  const startGame = useCallback(() => {
    scoreRef.current = 0; timeRef.current = 30; comboRef2.current = 0
    bubblesRef.current = []; nextId.current = 0; playingRef.current = true
    comboFlash.current = { text: '', opacity: 0 }
    setScore(0); setTimeLeft(30); setPlaying(true); setGameOver(false)

    timerInterval.current = setInterval(() => {
      timeRef.current -= 1
      setTimeLeft(timeRef.current)
      if (timeRef.current <= 0) endGame()
    }, 1000)

    rafRef.current = requestAnimationFrame(drawFrame)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endGame])

  useEffect(() => () => {
    playingRef.current = false
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    if (timerInterval.current) clearInterval(timerInterval.current)
  }, [])

  function handleCanvasClick(e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) {
    if (!playingRef.current) return
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    const rawX = 'touches' in e ? e.touches[0]?.clientX ?? 0 : e.clientX
    const rawY = 'touches' in e ? e.touches[0]?.clientY ?? 0 : e.clientY
    const tapX = (rawX - rect.left) * scaleX
    const tapY = (rawY - rect.top)  * scaleY

    let popped = false
    bubblesRef.current = bubblesRef.current.filter(b => {
      if (popped) return true
      const dist = Math.hypot(tapX - (b.x + b.size/2), tapY - (b.y + b.size/2))
      if (dist <= b.size / 2) {
        popped = true
        const pts = Math.max(1, Math.round(10 - b.size / 10)) + (comboRef2.current >= 3 ? 3 : 0)
        scoreRef.current += pts
        setScore(scoreRef.current)
        comboRef2.current += 1
        if (comboRef2.current >= 3) comboFlash.current = { text: `🔥 ${comboRef2.current}x COMBO!`, opacity: 1 }
        if (comboTimer.current) clearTimeout(comboTimer.current)
        comboTimer.current = setTimeout(() => { comboRef2.current = 0 }, 900)
        // Burst pop particles on canvas
        const burstEmojis = ['✨','💕','🌸','💫','🎀','🌷']
        popsRef.current.push({
          x: b.x + b.size / 2,
          y: b.y + b.size / 2,
          born: performance.now(),
          particles: Array.from({ length: 6 }, (_, i) => ({
            vx: Math.cos((i / 6) * Math.PI * 2) * (0.7 + Math.random() * 0.9),
            vy: Math.sin((i / 6) * Math.PI * 2) * (0.7 + Math.random() * 0.9),
            emoji: burstEmojis[i % burstEmojis.length],
          }))
        })
        return false
      }
      return true
    })
  }

  const timerColor = timeLeft <= 10 ? '#f87171' : timeLeft <= 20 ? '#fb923c' : 'var(--pink)'

  return (
    <div style={{ borderRadius: '20px', overflow: 'hidden', background: 'var(--bg2)', border: '1.5px solid var(--border)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 22px', background: 'var(--card)', borderBottom: '1.5px solid var(--border)' }}>
        {[
          { label: 'Score', value: score,      color: 'var(--pink)'  },
          { label: 'Time',  value: `${timeLeft}s`, color: timerColor },
          { label: 'Best',  value: highScore,  color: 'var(--text2)' },
        ].map(({ label, value, color }) => (
          <div key={label} style={{ textAlign: 'center' }}>
            <p style={{ fontSize: '10px', fontWeight: '700', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{label}</p>
            <p style={{ fontFamily: 'Playfair Display, serif', fontSize: '24px', color, fontWeight: '700', lineHeight: 1, transition: 'color 0.3s' }}>{value}</p>
          </div>
        ))}
      </div>

      <div style={{ position: 'relative' }}>
        <canvas
          ref={canvasRef}
          width={480}
          height={420}
          onClick={handleCanvasClick}
          onTouchStart={handleCanvasClick}
          style={{ width: '100%', height: '420px', display: 'block', cursor: 'pointer', touchAction: 'none' }}
        />

        {!playing && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px', textAlign: 'center', background: 'var(--card)', opacity: 0.96 }}>
            {gameOver ? (
              <>
                <p style={{ fontSize: '52px', marginBottom: '8px' }}>{score >= highScore && score > 0 ? '🏆' : '🌸'}</p>
                <h2 style={{ fontFamily: 'Playfair Display, serif', fontSize: '22px', color: 'var(--text)', marginBottom: '6px', fontStyle: 'italic' }}>
                  {score >= highScore && score > 0 ? 'New High Score!' : "Time's up!"}
                </h2>
                <p style={{ fontFamily: 'Playfair Display, serif', fontSize: '44px', color: 'var(--pink)', fontWeight: '700', lineHeight: 1, marginBottom: '4px' }}>{score}</p>
                <p style={{ fontSize: '12px', color: 'var(--muted)', marginBottom: '22px' }}>Best: {highScore} 🏆</p>
              </>
            ) : (
              <>
                <p style={{ fontSize: '52px', marginBottom: '12px' }}>💥</p>
                <h2 style={{ fontFamily: 'Playfair Display, serif', fontSize: '24px', color: 'var(--text)', marginBottom: '8px', fontStyle: 'italic' }}>Bubble Pop!</h2>
                <p style={{ fontSize: '13px', color: 'var(--muted)', marginBottom: '6px', lineHeight: 1.6 }}>Pop bubbles before they float away 💕</p>
                <p style={{ fontSize: '12px', color: 'var(--text2)', marginBottom: '22px' }}>Smaller = more points · 3 in a row = combo ✨</p>
                {highScore > 0 && <p style={{ fontSize: '13px', color: 'var(--muted)', marginBottom: '16px' }}>🏆 Best: {highScore}</p>}
              </>
            )}
            <button className="btn-pink" onClick={startGame} style={{ padding: '13px 36px', fontSize: '15px', borderRadius: '18px' }}>
              {gameOver ? 'Play again 🎀' : 'Start playing 🌸'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Main App ─────────────────────────────────────────────────────────────────

export default function ElliePage() {
  const [tab, setTab]   = useState<Tab>('home')

  // Persist dark mode in localStorage so it survives refresh
  const [dark, setDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    return localStorage.getItem('ellies-dark') === 'true'
  })

  // Notes
  const [noteText, setNoteText] = useState('')
  const [mood, setMood]         = useState('idk')
  const [notes, setNotes]       = useState<NoteRecord[]>([])
  const [loadingNotes, setLN]   = useState(true)
  const [savingNote, setSN]     = useState(false)
  const [deletingNote, setDN]   = useState<string|null>(null)
  const [moodFilter, setMF]     = useState<string|null>(null)
  const [charCount, setCC]      = useState(0)
  const [ph]                    = useState(() => PLACEHOLDERS[Math.floor(Math.random()*PLACEHOLDERS.length)])

  // Music
  const [music, setMusic]       = useState<MusicRecord[]>([])
  const [loadingMusic, setLM]   = useState(true)
  const [showAddMusic, setSAM]  = useState(false)
  const [activeMusic, setAM]    = useState<string|null>(null)

  // Calendar
  const [events, setEvents]     = useState<CalendarEvent[]>([])
  const [loadingEv, setLE]      = useState(true)
  const [calMonth, setCM]       = useState(new Date())
  const [selDate, setSD]        = useState<string|null>(null)
  const [showAddEvent, setSAE]  = useState(false)

  // ── Dark mode: persist to localStorage + apply class ──────────────────────
  useEffect(() => {
    const html = document.documentElement
    if (dark) {
      html.classList.add('dark')
    } else {
      html.classList.remove('dark')
    }
    localStorage.setItem('ellies-dark', String(dark))
  }, [dark])

  // ── Data loading ──────────────────────────────────────────────────────────
  useEffect(() => {
    async function load() {
      setLN(true)
      const { data, error } = await supabaseClient.from('notes').select('*').order('created_at', { ascending: false })
      if (!error && data) setNotes(data)
      setLN(false)
    }
    load()
  }, [])

  useEffect(() => {
    async function load() {
      setLM(true)
      const { data, error } = await supabaseClient.from('music').select('*').order('created_at', { ascending: false })
      if (!error && data) setMusic(data)
      setLM(false)
    }
    load()
  }, [])

  useEffect(() => {
    async function load() {
      setLE(true)
      const { data, error } = await supabaseClient.from('calendar_events').select('*').order('date')
      if (!error && data) setEvents(data)
      setLE(false)
    }
    load()
  }, [])

  // ── Notes ─────────────────────────────────────────────────────────────────
  async function postNote() {
    const t = noteText.trim()
    if (!t) return
    setSN(true)
    const { data, error } = await supabaseClient.from('notes').insert([{ content: t, mood }]).select().single()
    if (!error && data) { setNotes(p => [data, ...p]); setNoteText(''); setCC(0); setMood('idk') }
    setSN(false)
  }

  async function deleteNote(id: string) {
    setDN(id)
    const { error } = await supabaseClient.from('notes').delete().eq('id', id)
    if (!error) setNotes(p => p.filter(n => n.id !== id))
    setDN(null)
  }

  // ── Music ─────────────────────────────────────────────────────────────────
  async function saveMusic(item: Omit<MusicRecord,'id'|'created_at'>) {
    const { data, error } = await supabaseClient.from('music').insert([item]).select().single()
    if (!error && data) setMusic(p => [data, ...p])
  }

  async function deleteMusic(id: string) {
    const { error } = await supabaseClient.from('music').delete().eq('id', id)
    if (!error) { setMusic(p => p.filter(m => m.id !== id)); if (activeMusic === id) setAM(null) }
  }

  // ── Calendar ──────────────────────────────────────────────────────────────
  async function saveEvent(ev: Omit<CalendarEvent,'id'|'created_at'>) {
    const { data, error } = await supabaseClient.from('calendar_events').insert([ev]).select().single()
    if (!error && data) setEvents(p => [...p, data].sort((a,b) => a.date.localeCompare(b.date)))
  }

  async function deleteEvent(id: string) {
    const { error } = await supabaseClient.from('calendar_events').delete().eq('id', id)
    if (!error) setEvents(p => p.filter(e => e.id !== id))
  }

  // ── Calendar grid ─────────────────────────────────────────────────────────
  const yr = calMonth.getFullYear()
  const mo = calMonth.getMonth()
  const firstDay = new Date(yr, mo, 1).getDay()
  const daysInMonth = new Date(yr, mo + 1, 0).getDate()
  const calGrid = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)]
  const selDateEvents = selDate ? events.filter(e => e.date === selDate) : []
  const filteredNotes = moodFilter ? notes.filter(n => n.mood === moodFilter) : notes
  const activeTrack = music.find(m => m.id === activeMusic)
  const activeVid = activeTrack ? getYouTubeId(activeTrack.youtube_url) : null

  function fmtTime(raw: string) {
    return new Date(raw).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })
  }

  const card: React.CSSProperties = {
    background: 'var(--card)', border: '1.5px solid var(--border)',
    borderRadius: '20px', boxShadow: '0 4px 20px var(--shadow)',
  }

  // ── Nav items: game | music | home (center) | calendar | settings ─────────
  const NAV: { key: Tab; label: string; icon: (on: boolean) => React.ReactNode; emoji: string }[] = [
    { key: 'game',     label: 'Game',     icon: icons.game,     emoji: '💥' },
    { key: 'music',    label: 'Music',    icon: icons.music,    emoji: '🎵' },
    { key: 'home',     label: 'Home',     icon: icons.home,     emoji: '🏠' },
    { key: 'calendar', label: 'Planner',  icon: icons.calendar, emoji: '📅' },
    { key: 'settings', label: 'Settings', icon: icons.settings, emoji: '⚙️' },
  ]

  return (
    <>
      {showAddMusic && <AddMusicModal onClose={() => setSAM(false)} onSave={saveMusic} />}
      {showAddEvent && selDate && <AddEventModal date={selDate} onClose={() => setSAE(false)} onSave={saveEvent} />}

      <div style={{ minHeight: '100vh', background: 'var(--bg)', paddingBottom: '72px' }}>

        {/* ── Header ── */}
        <header style={{ background: 'var(--card)', borderBottom: '1.5px solid var(--border)', position: 'sticky', top: 0, zIndex: 50, backdropFilter: 'blur(16px)' }}>
          <div style={{ maxWidth: '520px', margin: '0 auto', padding: '0 18px', height: '56px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontFamily: 'Playfair Display, serif', fontSize: '22px', fontStyle: 'italic', color: 'var(--pink)' }}>Ellie&apos;s ✿</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text2)', background: 'var(--pink-soft)', padding: '4px 10px', borderRadius: '20px', border: '1px solid var(--border)' }}>
                {NAV.find(n => n.key === tab)?.emoji} {NAV.find(n => n.key === tab)?.label}
              </span>
              <button onClick={() => setDark(d => !d)}
                style={{ background: 'var(--bg2)', border: '1.5px solid var(--border)', borderRadius: '50%', width: '34px', height: '34px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: dark ? '#facc15' : 'var(--muted)', transition: 'all 0.2s' }}>
                {dark ? icons.sun() : icons.moon()}
              </button>
            </div>
          </div>
        </header>

        {/* ── Content ── */}
        <main style={{ maxWidth: '520px', margin: '0 auto', padding: '20px 16px' }}>

          {/* ══════════ GAME ══════════ */}
          {tab === 'game' && (
            <div className="fade-up">
              <div style={{ marginBottom: '16px' }}>
                <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '26px', fontStyle: 'italic', color: 'var(--text)' }}>Bubble Pop 💥</h1>
                <p style={{ fontSize: '13px', color: 'var(--muted)', marginTop: '4px' }}>Tap the bubbles before they float away!</p>
              </div>
              <BubbleGame />
            </div>
          )}

          {/* ══════════ MUSIC ══════════ */}
          {tab === 'music' && (
            <div className="fade-up">
              <div style={{ marginBottom: '20px' }}>
                <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '26px', fontStyle: 'italic', color: 'var(--text)' }}>My Playlist 🎶</h1>
                <p style={{ fontSize: '13px', color: 'var(--muted)', marginTop: '4px' }}>Songs that match your vibe</p>
              </div>

              {activeTrack && activeVid && (
                <div style={{ ...card, marginBottom: '18px', overflow: 'hidden' }}>
                  <div style={{ position: 'relative', paddingBottom: '52%', background: '#000' }}>
                    <iframe style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 'none' }}
                      src={`https://www.youtube.com/embed/${activeVid}?autoplay=1&rel=0&modestbranding=1`}
                      title={activeTrack.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen />
                  </div>
                  <div style={{ padding: '14px 16px' }}>
                    <p style={{ fontWeight: '600', fontSize: '14px', color: 'var(--text)' }}>{activeTrack.title}</p>
                    {activeTrack.artist && <p style={{ fontSize: '12px', color: 'var(--muted)', marginTop: '2px' }}>{activeTrack.artist}</p>}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--pink)', display: 'inline-block', animation: 'pulse-pink 1.5s infinite' }} />
                      <span style={{ fontSize: '11px', color: 'var(--pink)', fontWeight: '600' }}>Now playing</span>
                    </div>
                  </div>
                </div>
              )}

              <button onClick={() => setSAM(true)} style={{ width: '100%', padding: '14px', borderRadius: '16px', border: '2px dashed var(--pink)', background: 'var(--pink-soft)', color: 'var(--pink)', fontSize: '13px', fontWeight: '600', fontFamily: 'Poppins, sans-serif', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '16px', transition: 'all 0.2s' }}>
                {icons.plus()} Add a YouTube song 🎵
              </button>

              {loadingMusic ? (
                <div style={{ textAlign: 'center', padding: '48px 0', color: 'var(--muted)', fontSize: '13px' }}>Loading playlist 🎶</div>
              ) : music.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '56px 0' }}>
                  <p style={{ fontSize: '32px', marginBottom: '10px' }}>🎵</p>
                  <p style={{ color: 'var(--muted)', fontSize: '14px' }}>Your playlist is empty</p>
                  <p style={{ color: 'var(--pink)', fontSize: '12px', marginTop: '4px' }}>Add your first song above</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {music.map(item => {
                    const vid = getYouTubeId(item.youtube_url)
                    const isActive = activeMusic === item.id
                    return (
                      <div key={item.id} className="fade-up"
                        style={{ ...card, display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 14px', cursor: 'pointer', border: `1.5px solid ${isActive ? 'var(--pink)' : 'var(--border)'}`, background: isActive ? 'var(--pink-soft)' : 'var(--card)', transition: 'all 0.2s' }}
                        onClick={() => setAM(isActive ? null : item.id)}>
                        <div style={{ width: '58px', height: '44px', borderRadius: '10px', overflow: 'hidden', flexShrink: 0, background: 'var(--bg2)', position: 'relative' }}>
                          {vid && <Image src={`https://img.youtube.com/vi/${vid}/mqdefault.jpg`} alt={item.title} width={58} height={44} style={{ width: '100%', height: '100%', objectFit: 'cover' }} unoptimized />}
                          {isActive && <div style={{ position: 'absolute', inset: 0, background: 'rgba(244,114,182,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ fontSize: '16px' }}>▶</span></div>}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{ fontSize: '13px', fontWeight: '600', color: isActive ? 'var(--pink)' : 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.title}</p>
                          {item.artist && <p style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '2px' }}>{item.artist}</p>}
                        </div>
                        <button onClick={e => { e.stopPropagation(); deleteMusic(item.id) }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)', padding: '4px', flexShrink: 0, display: 'flex' }}>{icons.trash()}</button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* ══════════ HOME ══════════ */}
          {tab === 'home' && (
            <div className="fade-up">
              <div style={{ marginBottom: '22px' }}>
                <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '28px', fontStyle: 'italic', color: 'var(--text)', lineHeight: 1.2 }}>Hey, Ellie 🌸</h1>
                <p style={{ fontSize: '13px', color: 'var(--muted)', marginTop: '4px' }}>What&apos;s on your mind today?</p>
              </div>

              <div style={{ ...card, padding: '20px', marginBottom: '18px' }}>
                <p style={{ fontSize: '10px', fontWeight: '700', letterSpacing: '0.1em', color: 'var(--muted)', textTransform: 'uppercase', marginBottom: '10px' }}>I&apos;m feeling...</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px', marginBottom: '14px' }}>
                  {MOODS.map(m => (
                    <button key={m.label} onClick={() => setMood(m.label)}
                      style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '5px 12px', borderRadius: '20px', border: `1.5px solid ${mood === m.label ? m.color : 'var(--border)'}`, background: mood === m.label ? m.color + '22' : 'transparent', color: mood === m.label ? m.color : 'var(--muted)', fontSize: '12px', fontWeight: '500', fontFamily: 'Poppins, sans-serif', cursor: 'pointer', transition: 'all 0.15s' }}>
                      {m.emoji} {m.label}
                    </button>
                  ))}
                </div>
                <div style={{ position: 'relative' }}>
                  <textarea rows={4} value={noteText} placeholder={ph}
                    onChange={e => { setNoteText(e.target.value); setCC(e.target.value.length) }}
                    onKeyDown={e => (e.ctrlKey || e.metaKey) && e.key === 'Enter' && postNote()}
                    style={{ width: '100%', resize: 'none', background: 'var(--bg)', border: '1.5px solid var(--border)', borderRadius: '14px', padding: '13px 14px 36px', fontSize: '14px', fontFamily: 'Poppins, sans-serif', color: 'var(--text)', outline: 'none', lineHeight: '1.75', transition: 'border-color 0.2s' }}
                    onFocus={e => e.target.style.borderColor = 'var(--pink)'}
                    onBlur={e => e.target.style.borderColor = 'var(--border)'} />
                  <span style={{ position: 'absolute', bottom: '10px', right: '12px', fontSize: '10px', color: 'var(--muted)' }}>{charCount}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' }}>
                 {/* <span style={{ fontSize: '11px', color: 'var(--muted)' }}>ctrl ↵ to post</span> */}
                  <button className="btn-pink" onClick={postNote} disabled={savingNote || !noteText.trim()} style={{ padding: '9px 22px', fontSize: '13px' }}>
                    {savingNote ? 'Posting...' : 'Post It 💕'}
                  </button>
                </div>
              </div>

              {notes.length > 0 && (
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '14px' }}>
                  <button onClick={() => setMF(null)} style={{ padding: '4px 12px', borderRadius: '20px', border: '1.5px solid var(--border)', fontSize: '11px', fontFamily: 'Poppins, sans-serif', fontWeight: '500', background: !moodFilter ? 'var(--pink)' : 'transparent', color: !moodFilter ? 'white' : 'var(--muted)', cursor: 'pointer', transition: 'all 0.15s' }}>All ✨</button>
                  {MOODS.filter(m => notes.some(n => n.mood === m.label)).map(m => (
                    <button key={m.label} onClick={() => setMF(moodFilter === m.label ? null : m.label)}
                      style={{ padding: '4px 12px', borderRadius: '20px', fontSize: '11px', fontFamily: 'Poppins, sans-serif', fontWeight: '500', border: `1.5px solid ${moodFilter === m.label ? m.color : 'var(--border)'}`, background: moodFilter === m.label ? m.color + '22' : 'transparent', color: moodFilter === m.label ? m.color : 'var(--muted)', cursor: 'pointer', transition: 'all 0.15s' }}>
                      {m.emoji} {m.label}
                    </button>
                  ))}
                </div>
              )}

              {loadingNotes ? (
                <div style={{ textAlign: 'center', padding: '48px 0', color: 'var(--muted)', fontSize: '13px' }}>Loading your diary 🌸</div>
              ) : filteredNotes.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '56px 0' }}>
                  <p style={{ fontSize: '32px', marginBottom: '10px' }}>⟳</p>
                  <p style={{ color: 'var(--muted)', fontSize: '14px' }}>{notes.length === 0 ? 'Nothing here yet' : 'No entries match'}</p>
                  <p style={{ color: 'var(--pink)', fontSize: '12px', marginTop: '4px' }}>{notes.length === 0 ? 'Write your first thought 💭' : 'Try a different filter'}</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {filteredNotes.map(note => {
                    const m = MOODS.find(x => x.label === note.mood) || MOODS[5]
                    const deleting = deletingNote === note.id
                    return (
                      <div key={note.id} className="fade-up" style={{ ...card, padding: '16px 18px', borderLeft: `4px solid ${m.color}`, opacity: deleting ? 0.3 : 1, transition: 'opacity 0.2s' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                          <span style={{ fontSize: '11px', fontWeight: '600', color: m.color, display: 'flex', alignItems: 'center', gap: '4px' }}>{m.emoji} {m.label}</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <time style={{ fontSize: '10px', color: 'var(--muted)' }}>{fmtTime(note.created_at)}</time>
                            <button onClick={() => deleteNote(note.id)} disabled={deleting} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)', padding: '2px', display: 'flex' }}>{icons.trash()}</button>
                          </div>
                        </div>
                        <p style={{ fontSize: '14px', lineHeight: '1.75', color: 'var(--text)', whiteSpace: 'pre-wrap' }}>{note.content}</p>
                      </div>
                    )
                  })}
                </div>
              )}
              {!loadingNotes && notes.length > 0 && (
                <p style={{ textAlign: 'center', fontSize: '11px', color: 'var(--muted)', marginTop: '22px' }}>{notes.length} {notes.length === 1 ? 'entry' : 'entries'} 🌸</p>
              )}
            </div>
          )}

          {/* ══════════ CALENDAR ══════════ */}
          {tab === 'calendar' && (
            <div className="fade-up">
              <div style={{ marginBottom: '20px' }}>
                <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '26px', fontStyle: 'italic', color: 'var(--text)' }}>Planner 📅</h1>
                <p style={{ fontSize: '13px', color: 'var(--muted)', marginTop: '4px' }}>Plan your days, Ellie!</p>
              </div>

              <div style={{ ...card, padding: '18px', marginBottom: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                  <button onClick={() => setCM(new Date(yr, mo - 1, 1))} style={{ background: 'var(--bg2)', border: '1.5px solid var(--border)', borderRadius: '10px', width: '34px', height: '34px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text2)' }}>{icons.chevL()}</button>
                  <h2 style={{ fontFamily: 'Playfair Display, serif', fontSize: '18px', color: 'var(--text)', fontStyle: 'italic' }}>{calMonth.toLocaleString('en-US', { month: 'long', year: 'numeric' })}</h2>
                  <button onClick={() => setCM(new Date(yr, mo + 1, 1))} style={{ background: 'var(--bg2)', border: '1.5px solid var(--border)', borderRadius: '10px', width: '34px', height: '34px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text2)' }}>{icons.chevR()}</button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', marginBottom: '8px' }}>
                  {['Sun','Mon','Tue','Wed','Thur','Fri','Sat'].map(d => (
                    <div key={d} style={{ textAlign: 'center', fontSize: '10px', fontWeight: '700', color: 'var(--muted)', padding: '2px 0', letterSpacing: '0.05em' }}>{d}</div>
                  ))}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px' }}>
                  {calGrid.map((day, i) => {
                    if (!day) return <div key={`e${i}`} />
                    const ds = dateStr(yr, mo, day)
                    const isToday = ds === todayStr()
                    const isSel = ds === selDate
                    const dayEvs = events.filter(e => e.date === ds)
                    return (
                      <button key={ds} onClick={() => setSD(isSel ? null : ds)}
                        style={{ aspectRatio: '1', borderRadius: '12px', border: 'none', cursor: 'pointer', fontFamily: 'Poppins, sans-serif', fontSize: '12px', fontWeight: isToday || isSel ? '700' : '400', background: isSel ? 'var(--pink)' : isToday ? 'var(--pink-soft)' : 'transparent', color: isSel ? 'white' : isToday ? 'var(--pink)' : 'var(--text)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '2px', transition: 'all 0.15s', position: 'relative' }}>
                        {day}
                        {dayEvs.length > 0 && (
                          <div style={{ display: 'flex', gap: '2px', position: 'absolute', bottom: '4px' }}>
                            {dayEvs.slice(0,3).map(ev => <span key={ev.id} style={{ width: '4px', height: '4px', borderRadius: '50%', background: isSel ? 'rgba(255,255,255,0.85)' : ev.color }} />)}
                          </div>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>

              {selDate ? (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <p style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text)' }}>
                      {new Date(selDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} ✨
                    </p>
                    <button className="btn-pink" onClick={() => setSAE(true)} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '7px 14px', fontSize: '12px', borderRadius: '10px' }}>
                      {icons.plus()} Add
                    </button>
                  </div>
                  {loadingEv ? (
                    <p style={{ color: 'var(--muted)', fontSize: '13px', textAlign: 'center', padding: '20px 0' }}>Loading...</p>
                  ) : selDateEvents.length === 0 ? (
                    <div style={{ ...card, textAlign: 'center', padding: '28px' }}>
                      <p style={{ fontSize: '24px', marginBottom: '8px' }}>🌷</p>
                      <p style={{ color: 'var(--muted)', fontSize: '13px' }}>Nothing planned</p>
                      <p style={{ color: 'var(--pink)', fontSize: '12px', marginTop: '4px' }}>Tap Add to create an event</p>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {selDateEvents.map(ev => (
                        <div key={ev.id} style={{ ...card, display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 16px', borderLeft: `4px solid ${ev.color}` }}>
                          <p style={{ flex: 1, fontSize: '14px', fontWeight: '500', color: 'var(--text)' }}>{ev.title}</p>
                          <button onClick={() => deleteEvent(ev.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)', display: 'flex' }}>{icons.trash()}</button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <p style={{ textAlign: 'center', fontSize: '12px', color: 'var(--muted)', marginTop: '8px' }}>Tap a date to see or add events 🌸</p>
              )}
            </div>
          )}

          {/* ══════════ SETTINGS ══════════ */}
          {tab === 'settings' && (
            <div className="fade-up">
              <div style={{ marginBottom: '22px' }}>
                <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '26px', fontStyle: 'italic', color: 'var(--text)' }}>Settings ⚙️</h1>
                <p style={{ fontSize: '13px', color: 'var(--muted)', marginTop: '4px' }}>Fixed if there is an issue 🌸</p>
              </div>

              <p style={{ fontSize: '10px', fontWeight: '700', letterSpacing: '0.1em', color: 'var(--muted)', textTransform: 'uppercase', marginBottom: '10px' }}>✨ Appearance</p>
              <div style={{ ...card, padding: '18px', marginBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <p style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text)' }}>{dark ? '🌙 Dark mode' : '☀️ Light mode'}</p>
                    <p style={{ fontSize: '12px', color: 'var(--muted)', marginTop: '2px' }}>{dark ? 'Easy on the eyes 🖤' : 'Bright & Airy 🌸'}</p>
                  </div>
                  <button onClick={() => setDark(d => !d)}
                    style={{ width: '52px', height: '30px', borderRadius: '15px', border: 'none', cursor: 'pointer', position: 'relative', background: dark ? 'linear-gradient(135deg, #f472b6, #c084fc)' : 'var(--border)', transition: 'background 0.3s', flexShrink: 0 }}>
                    <span style={{ position: 'absolute', top: '3px', left: dark ? '25px' : '3px', width: '24px', height: '24px', borderRadius: '50%', background: 'white', transition: 'left 0.3s', boxShadow: '0 2px 6px rgba(0,0,0,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px' }}>
                      {dark ? '🌙' : '☀️'}
                    </span>
                  </button>
                </div>
              </div>

              <p style={{ fontSize: '10px', fontWeight: '700', letterSpacing: '0.1em', color: 'var(--muted)', textTransform: 'uppercase', marginBottom: '10px' }}>📊 Your journal</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '16px' }}>
                {[
                  { emoji: '📝', label: 'Notes written',  value: notes.length },
                  { emoji: '🎵', label: 'Songs saved',    value: music.length },
                  { emoji: '📅', label: 'Events planned', value: events.length },
                  { emoji: '🎭', label: 'Moods tracked',  value: [...new Set(notes.map(n => n.mood))].length },
                ].map(({ emoji, label, value }) => (
                  <div key={label} style={{ ...card, padding: '18px', textAlign: 'center' }}>
                    <p style={{ fontSize: '24px', marginBottom: '4px' }}>{emoji}</p>
                    <p style={{ fontFamily: 'Playfair Display, serif', fontSize: '28px', color: 'var(--pink)', fontWeight: '700', lineHeight: 1 }}>{value}</p>
                    <p style={{ fontSize: '10px', color: 'var(--muted)', marginTop: '4px', fontWeight: '500' }}>{label}</p>
                  </div>
                ))}
              </div>

              <p style={{ fontSize: '10px', fontWeight: '700', letterSpacing: '0.1em', color: 'var(--muted)', textTransform: 'uppercase', marginBottom: '10px' }}>🌸 About</p>
              <div style={{ ...card, padding: '20px', textAlign: 'center' }}>
                <p style={{ fontFamily: 'Playfair Display, serif', fontSize: '20px', fontStyle: 'italic', color: 'var(--pink)', marginBottom: '8px' }}>Ellie&apos;s ✿</p>
                <p style={{ fontSize: '12px', color: 'var(--muted)', lineHeight: 1.7 }}>Your private space to write, listen, and plan. Everything here is just for you, always 💕</p>
              </div>
            </div>
          )}
        </main>

      {/* ══════════ Bottom Navigation ══════════ */}

       <nav style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: 'var(--nav-bg)', borderTop: '1.5px solid var(--border)', backdropFilter: 'blur(16px)', zIndex: 50, paddingBottom: 'env(safe-area-inset-bottom)' }}>
          <div style={{ maxWidth: '520px', margin: '0 auto', display: 'flex', alignItems: 'flex-end' }}>
            {NAV.map(({ key, label, icon }) => {
              const on = tab === key
              const isCenter = key === 'home'
              return (
                <button key={key} onClick={() => setTab(key)}
                  style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1px', border: 'none', background: 'none', cursor: 'pointer', transition: 'all 0.25s', position: 'relative', padding: '6px 0 6px' }}>
                  {on ? (
                    <div style={{ width: '52px', height: '52px', borderRadius: '50%', background: 'linear-gradient(135deg, #f472b6, #ec4899)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '2px', boxShadow: '0 6px 20px rgba(244,114,182,0.45)', transform: isCenter ? 'translateY(-12px)' : 'translateY(-4px)', transition: 'all 0.25s' }}>
                      <span style={{ filter: 'brightness(10)', display: 'flex' }}>{icon(true)}</span>
                    </div>
                  ) : (
                    <div style={{ width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.25s' }}>
                      {icon(false)}
                    </div>
                  )}

                  <span style={{ fontSize: '10px', fontWeight: on ? '700' : '400', fontFamily: 'Poppins, sans-serif', color: on ? 'var(--pink)' : 'var(--muted)', transition: 'color 0.15s', marginTop: isCenter ? '-4px' : '0' }}>
                    {label}
                  </span>
                </button>
              )
            })}
          </div>
        </nav>
      </div>
    </>
  )
}