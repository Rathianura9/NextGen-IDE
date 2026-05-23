import { useEffect, useRef, useState } from 'react'

const features = [
  {
    icon: '⚡',
    title: 'AI code completion',
    desc: 'Ghost text suggestions appear as you type. Press Tab to accept, Escape to dismiss. Powered by Llama 3.3.',
    color: '#63b3ed',
  },
  {
    icon: '🌐',
    title: 'Multi-language support',
    desc: 'Write in JavaScript, Python, HTML, and CSS — all with full syntax highlighting and language-aware AI.',
    color: '#68d391',
  },
  {
    icon: '▶',
    title: 'Run code in browser',
    desc: 'Execute JavaScript instantly. Run Python via Pyodide. Preview HTML & CSS live — no server needed.',
    color: '#f6ad55',
  },
  {
    icon: '🐛',
    title: 'AI debugging',
    desc: 'Hover any error in the console and click "Fix with AI". Get an instant explanation and a suggested fix.',
    color: '#fc8181',
  },
  {
    icon: '📦',
    title: 'Library support',
    desc: 'Import any npm package via esm.sh. Use numpy, pandas, scikit-learn in Python. No installs required.',
    color: '#b794f4',
  },
]

const codeLines = [
  { text: 'import _ from', color: '#63b3ed' },
  { text: "  'lodash'", color: '#f6ad55' },
  { text: '', color: '' },
  { text: 'function', color: '#fc8181' },
  { text: '  findDups(arr) {', color: '#e2e8f0' },
  { text: '  return _.filter(', color: '#68d391' },
  { text: '    arr, (v, i, a) =>', color: '#e2e8f0' },
  { text: '    a.indexOf(v) !== i', color: '#f6ad55' },
  { text: '  )', color: '#e2e8f0' },
  { text: '}', color: '#e2e8f0' },
]

export default function LandingPage({ onGuest, onLogin }) {
  const canvasRef = useRef(null)
  const [visibleLines, setVisibleLines] = useState(0)
  const [activeFeature, setActiveFeature] = useState(0)
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 })
  const heroRef = useRef(null)

  // Animated particles
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight

    const particles = Array.from({ length: 60 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.5 + 0.3,
      dx: (Math.random() - 0.5) * 0.3,
      dy: (Math.random() - 0.5) * 0.3,
      opacity: Math.random() * 0.4 + 0.1,
    }))

    let animId
    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      particles.forEach(p => {
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(99,179,237,${p.opacity})`
        ctx.fill()
        p.x += p.dx
        p.y += p.dy
        if (p.x < 0 || p.x > canvas.width) p.dx *= -1
        if (p.y < 0 || p.y > canvas.height) p.dy *= -1
      })

      // Draw connecting lines
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x
          const dy = particles[i].y - particles[j].y
          const dist = Math.sqrt(dx * dx + dy * dy)
          if (dist < 120) {
            ctx.beginPath()
            ctx.strokeStyle = `rgba(99,179,237,${0.08 * (1 - dist / 120)})`
            ctx.lineWidth = 0.5
            ctx.moveTo(particles[i].x, particles[i].y)
            ctx.lineTo(particles[j].x, particles[j].y)
            ctx.stroke()
          }
        }
      }
      animId = requestAnimationFrame(draw)
    }
    draw()

    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    window.addEventListener('resize', resize)
    return () => { cancelAnimationFrame(animId); window.removeEventListener('resize', resize) }
  }, [])

  // Typewriter effect for code
  useEffect(() => {
    let i = 0
    const interval = setInterval(() => {
      if (i < codeLines.length) {
        setVisibleLines(i + 1)
        i++
      } else {
        setTimeout(() => { setVisibleLines(0); i = 0 }, 2000)
      }
    }, 300)
    return () => clearInterval(interval)
  }, [])

  // Auto rotate features
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveFeature(prev => (prev + 1) % features.length)
    }, 3000)
    return () => clearInterval(interval)
  }, [])

  // Mouse parallax
  useEffect(() => {
    const handle = (e) => setMousePos({ x: e.clientX, y: e.clientY })
    window.addEventListener('mousemove', handle)
    return () => window.removeEventListener('mousemove', handle)
  }, [])

  const parallaxX = (mousePos.x / window.innerWidth - 0.5) * 20
  const parallaxY = (mousePos.y / window.innerHeight - 0.5) * 20

  return (
    <div style={{
      minHeight: '100vh',
      background: '#080b14',
      color: '#e2e8f0',
      fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
      overflow: 'hidden',
      position: 'relative',
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;500;700&family=Syne:wght@400;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #080b14; }
        ::-webkit-scrollbar-thumb { background: #1e2433; border-radius: 3px; }
        .glow-btn {
          position: relative;
          overflow: hidden;
          transition: all 0.3s ease;
        }
        .glow-btn::before {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(135deg, rgba(99,179,237,0.15), rgba(99,179,237,0));
          opacity: 0;
          transition: opacity 0.3s;
        }
        .glow-btn:hover::before { opacity: 1; }
        .glow-btn:hover { transform: translateY(-1px); border-color: #63b3ed !important; }
        .feature-card {
          transition: all 0.3s ease;
          cursor: pointer;
        }
        .feature-card:hover { transform: translateY(-2px); }
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulse-ring {
          0% { transform: scale(1); opacity: 0.4; }
          100% { transform: scale(1.8); opacity: 0; }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-8px); }
        }
        .float { animation: float 4s ease-in-out infinite; }
        .fade-up { animation: fadeSlideUp 0.6s ease forwards; }
        .grid-bg {
          background-image: 
            linear-gradient(rgba(99,179,237,0.04) 1px, transparent 1px),
            linear-gradient(90deg, rgba(99,179,237,0.04) 1px, transparent 1px);
          background-size: 40px 40px;
        }
        .nav-link {
          color: #4a5568;
          text-decoration: none;
          font-size: 13px;
          letter-spacing: 0.05em;
          transition: color 0.2s;
        }
        .nav-link:hover { color: #e2e8f0; }
      `}</style>

      {/* Canvas background */}
      <canvas ref={canvasRef} style={{ position: 'fixed', inset: 0, zIndex: 0, opacity: 0.6 }} />

      {/* Grid background */}
      <div className="grid-bg" style={{ position: 'fixed', inset: 0, zIndex: 0 }} />

      {/* Glow orbs */}
      <div style={{
        position: 'fixed', top: '20%', left: '10%', width: 400, height: 400,
        background: 'radial-gradient(circle, rgba(99,179,237,0.06) 0%, transparent 70%)',
        zIndex: 0, pointerEvents: 'none',
        transform: `translate(${parallaxX * 0.5}px, ${parallaxY * 0.5}px)`,
        transition: 'transform 0.1s ease',
      }} />
      <div style={{
        position: 'fixed', bottom: '20%', right: '10%', width: 500, height: 500,
        background: 'radial-gradient(circle, rgba(167,139,250,0.05) 0%, transparent 70%)',
        zIndex: 0, pointerEvents: 'none',
        transform: `translate(${-parallaxX * 0.3}px, ${-parallaxY * 0.3}px)`,
        transition: 'transform 0.1s ease',
      }} />

      {/* Content */}
      <div style={{ position: 'relative', zIndex: 1 }}>

        {/* Navbar */}
        <nav style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '20px 60px',
          borderBottom: '0.5px solid rgba(99,179,237,0.1)',
          backdropFilter: 'blur(10px)',
          background: 'rgba(8,11,20,0.8)',
          position: 'sticky', top: 0, zIndex: 100,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 28, height: 28, background: '#63b3ed',
              borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 14, fontWeight: 700, color: '#080b14',
              fontFamily: "'Syne', sans-serif",
            }}>N</div>
            <span style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 16, letterSpacing: '-0.02em' }}>
              NextGen IDE
            </span>
          </div>
          <div style={{ display: 'flex', gap: 32 }}>
            <a className="nav-link" href="#features">Features</a>
            <a className="nav-link" href="#editor">Editor</a>
            <a className="nav-link" href="#languages">Languages</a>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <button onClick={onLogin} className="glow-btn" style={{
              background: 'transparent', border: '0.5px solid #2d3748',
              color: '#a0aec0', padding: '8px 20px', borderRadius: 8,
              fontSize: 12, cursor: 'pointer', letterSpacing: '0.05em',
              fontFamily: "'JetBrains Mono', monospace",
            }}>Log in</button>
            <button onClick={onGuest} className="glow-btn" style={{
              background: '#63b3ed', border: 'none',
              color: '#080b14', padding: '8px 20px', borderRadius: 8,
              fontSize: 12, cursor: 'pointer', fontWeight: 700,
              letterSpacing: '0.05em', fontFamily: "'JetBrains Mono', monospace",
            }}>Try free →</button>
          </div>
        </nav>

        {/* Hero */}
        <section ref={heroRef} style={{
          minHeight: '90vh', display: 'flex', alignItems: 'center',
          justifyContent: 'center', flexDirection: 'column',
          padding: '80px 60px', textAlign: 'center', gap: 32,
        }}>
          <div className="fade-up" style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            background: 'rgba(99,179,237,0.08)', border: '0.5px solid rgba(99,179,237,0.2)',
            borderRadius: 100, padding: '6px 16px',
            fontSize: 11, color: '#63b3ed', letterSpacing: '0.1em',
            marginBottom: 8,
          }}>
            <span style={{
              width: 6, height: 6, borderRadius: '50%', background: '#63b3ed',
              animation: 'pulse-ring 1.5s ease-out infinite',
              display: 'inline-block',
            }} />
            AI-POWERED · BROWSER-NATIVE · FREE
          </div>

          <h1 className="fade-up" style={{
            fontFamily: "'Syne', sans-serif",
            fontSize: 'clamp(42px, 7vw, 88px)',
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: '-0.03em',
            maxWidth: 900,
            animationDelay: '0.1s', opacity: 0,
          }}>
            The IDE that{' '}
            <span style={{
              color: '#63b3ed',
              position: 'relative',
              display: 'inline-block',
            }}>
              thinks
              <svg style={{ position: 'absolute', bottom: -4, left: 0, width: '100%' }} height="6" viewBox="0 0 200 6">
                <path d="M0 5 Q50 0 100 5 Q150 0 200 5" stroke="#63b3ed" strokeWidth="1.5" fill="none" opacity="0.5"/>
              </svg>
            </span>{' '}
            with you
          </h1>

          <p className="fade-up" style={{
            fontSize: 16, color: '#4a5568', maxWidth: 560,
            lineHeight: 1.8, fontFamily: "'JetBrains Mono', monospace",
            fontWeight: 300, animationDelay: '0.2s', opacity: 0,
          }}>
            Write, run, and debug code in your browser — with an AI that understands your codebase, completes your thoughts, and fixes your errors.
          </p>

          <div className="fade-up" style={{
            display: 'flex', gap: 16, animationDelay: '0.3s', opacity: 0,
          }}>
            <button onClick={onGuest} className="glow-btn" style={{
              background: '#63b3ed', border: 'none',
              color: '#080b14', padding: '14px 32px', borderRadius: 10,
              fontSize: 13, cursor: 'pointer', fontWeight: 700,
              letterSpacing: '0.05em', fontFamily: "'JetBrains Mono', monospace",
            }}>
              Start coding — no login →
            </button>
            <button onClick={onLogin} className="glow-btn" style={{
              background: 'transparent', border: '0.5px solid #2d3748',
              color: '#a0aec0', padding: '14px 32px', borderRadius: 10,
              fontSize: 13, cursor: 'pointer', letterSpacing: '0.05em',
              fontFamily: "'JetBrains Mono', monospace",
            }}>
              Sign in to save projects
            </button>
          </div>

          {/* Floating editor preview */}
          <div className="float" style={{
            marginTop: 40, width: '100%', maxWidth: 760,
            background: '#0c0f1a',
            border: '0.5px solid rgba(99,179,237,0.15)',
            borderRadius: 16, overflow: 'hidden',
            boxShadow: '0 40px 120px rgba(0,0,0,0.6), 0 0 0 0.5px rgba(99,179,237,0.1)',
            transform: `perspective(1000px) rotateX(${parallaxY * 0.02}deg) rotateY(${parallaxX * 0.02}deg)`,
            transition: 'transform 0.1s ease',
          }}>
            {/* Editor header — NO dots */}
            <div style={{
              display: 'flex', alignItems: 'center',
              padding: '10px 16px', background: '#080b14',
              borderBottom: '0.5px solid rgba(99,179,237,0.1)',
              gap: 12,
            }}>
              <div style={{
                display: 'flex', gap: 6,
              }}>
                {['main.js', 'utils.py', 'index.html'].map((tab, i) => (
                  <div key={tab} style={{
                    padding: '4px 12px', borderRadius: 6,
                    background: i === 0 ? 'rgba(99,179,237,0.1)' : 'transparent',
                    border: i === 0 ? '0.5px solid rgba(99,179,237,0.2)' : '0.5px solid transparent',
                    fontSize: 11, color: i === 0 ? '#63b3ed' : '#4a5568',
                    fontFamily: "'JetBrains Mono', monospace",
                  }}>{tab}</div>
                ))}
              </div>
              <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center' }}>
                <span style={{ fontSize: 10, color: '#2d3748', fontFamily: "'JetBrains Mono', monospace" }}>NextGen AI</span>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#68d391' }} />
              </div>
            </div>

            {/* Code area */}
            <div style={{ display: 'flex', padding: '20px', gap: 16, textAlign: 'left' }}>
              <div style={{ color: '#2d3748', fontSize: 12, lineHeight: '24px', userSelect: 'none', minWidth: 20, textAlign: 'right' }}>
                {codeLines.slice(0, visibleLines).map((_, i) => (
                  <div key={i}>{i + 1}</div>
                ))}
              </div>
              <div style={{ flex: 1, fontSize: 13, lineHeight: '24px', fontFamily: "'JetBrains Mono', monospace" }}>
                {codeLines.slice(0, visibleLines).map((line, i) => (
                  <div key={i} style={{
                    color: line.color || '#e2e8f0',
                    opacity: i === visibleLines - 1 ? 0.9 : 1,
                  }}>
                    {line.text || '\u00a0'}
                    {i === visibleLines - 1 && (
                      <span style={{
                        display: 'inline-block', width: 2, height: 14,
                        background: '#63b3ed', marginLeft: 1, verticalAlign: 'middle',
                        animation: 'pulse-ring 1s ease-in-out infinite',
                      }} />
                    )}
                  </div>
                ))}
                {/* Ghost text suggestion */}
                {visibleLines >= 4 && visibleLines < 6 && (
                  <div style={{ color: '#2d3748', fontStyle: 'italic', fontSize: 12 }}>
                    {'  // AI suggestion: use _.uniq() for unique values'}
                  </div>
                )}
              </div>
              {/* AI panel preview */}
              <div style={{
                width: 180, borderLeft: '0.5px solid rgba(99,179,237,0.1)',
                paddingLeft: 16, fontSize: 11, color: '#4a5568',
                fontFamily: "'JetBrains Mono', monospace",
              }}>
                <div style={{ color: '#63b3ed', marginBottom: 8, fontWeight: 500 }}>NextGen AI</div>
                <div style={{ lineHeight: 1.7, color: '#4a5568' }}>
                  I see you're importing lodash. Want me to suggest the best methods for your use case?
                </div>
                <div style={{
                  marginTop: 12, padding: '4px 8px',
                  background: 'rgba(99,179,237,0.08)',
                  border: '0.5px solid rgba(99,179,237,0.15)',
                  borderRadius: 4, color: '#63b3ed', fontSize: 10,
                  cursor: 'pointer',
                }}>Explain code ↗</div>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" style={{ padding: '100px 60px' }}>
          <div style={{ textAlign: 'center', marginBottom: 60 }}>
            <p style={{ fontSize: 11, color: '#63b3ed', letterSpacing: '0.15em', marginBottom: 16 }}>CAPABILITIES</p>
            <h2 style={{
              fontFamily: "'Syne', sans-serif", fontSize: 42, fontWeight: 800,
              letterSpacing: '-0.03em', lineHeight: 1.1,
            }}>Everything you need.<br />Nothing you don't.</h2>
          </div>

          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 16, maxWidth: 1100, margin: '0 auto',
          }}>
            {features.map((f, i) => (
              <div
                key={i}
                className="feature-card"
                onClick={() => setActiveFeature(i)}
                style={{
                  background: activeFeature === i ? `rgba(${f.color === '#63b3ed' ? '99,179,237' : f.color === '#68d391' ? '104,211,145' : f.color === '#f6ad55' ? '246,173,85' : f.color === '#fc8181' ? '252,129,129' : '183,148,244'},0.06)` : 'rgba(255,255,255,0.02)',
                  border: `0.5px solid ${activeFeature === i ? f.color + '40' : 'rgba(255,255,255,0.06)'}`,
                  borderRadius: 16, padding: '28px',
                  position: 'relative', overflow: 'hidden',
                }}
              >
                {activeFeature === i && (
                  <div style={{
                    position: 'absolute', top: 0, left: 0, right: 0, height: 2,
                    background: f.color, opacity: 0.6,
                  }} />
                )}
                <div style={{
                  fontSize: 24, marginBottom: 16,
                  width: 48, height: 48, borderRadius: 12,
                  background: `${f.color}15`,
                  border: `0.5px solid ${f.color}30`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>{f.icon}</div>
                <h3 style={{
                  fontFamily: "'Syne', sans-serif", fontSize: 17, fontWeight: 700,
                  marginBottom: 10, color: activeFeature === i ? '#e2e8f0' : '#a0aec0',
                  letterSpacing: '-0.02em',
                }}>{f.title}</h3>
                <p style={{
                  fontSize: 12, color: '#4a5568', lineHeight: 1.8,
                  fontFamily: "'JetBrains Mono', monospace", fontWeight: 300,
                }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Languages */}
        <section id="languages" style={{
          padding: '80px 60px',
          borderTop: '0.5px solid rgba(99,179,237,0.08)',
          borderBottom: '0.5px solid rgba(99,179,237,0.08)',
          textAlign: 'center',
        }}>
          <p style={{ fontSize: 11, color: '#63b3ed', letterSpacing: '0.15em', marginBottom: 16 }}>LANGUAGES</p>
          <h2 style={{
            fontFamily: "'Syne', sans-serif", fontSize: 36, fontWeight: 800,
            letterSpacing: '-0.03em', marginBottom: 48,
          }}>Write in any language</h2>
          <div style={{
            display: 'flex', justifyContent: 'center', gap: 16, flexWrap: 'wrap',
          }}>
            {[
              { name: 'JavaScript', color: '#f6ad55', ext: '.js' },
              { name: 'Python', color: '#68d391', ext: '.py' },
              { name: 'HTML', color: '#fc8181', ext: '.html' },
              { name: 'CSS', color: '#63b3ed', ext: '.css' },
            ].map(lang => (
              <div key={lang.name} className="feature-card" style={{
                background: 'rgba(255,255,255,0.02)',
                border: `0.5px solid ${lang.color}30`,
                borderRadius: 12, padding: '20px 32px',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
              }}>
                <span style={{
                  fontSize: 11, color: lang.color, fontFamily: "'JetBrains Mono', monospace",
                  background: `${lang.color}15`, padding: '2px 8px', borderRadius: 4,
                }}>{lang.ext}</span>
                <span style={{ fontFamily: "'Syne', sans-serif", fontWeight: 600, fontSize: 15 }}>{lang.name}</span>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section style={{
          padding: '120px 60px', textAlign: 'center',
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 32,
        }}>
          <h2 style={{
            fontFamily: "'Syne', sans-serif", fontSize: 'clamp(36px, 5vw, 64px)',
            fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1, maxWidth: 700,
          }}>
            Your next project starts{' '}
            <span style={{ color: '#63b3ed' }}>right here</span>
          </h2>
          <p style={{ color: '#4a5568', fontSize: 14, fontFamily: "'JetBrains Mono', monospace", fontWeight: 300 }}>
            No installs. No setup. Just open and code.
          </p>
          <div style={{ display: 'flex', gap: 16 }}>
            <button onClick={onGuest} className="glow-btn" style={{
              background: '#63b3ed', border: 'none',
              color: '#080b14', padding: '16px 40px', borderRadius: 10,
              fontSize: 14, cursor: 'pointer', fontWeight: 700,
              letterSpacing: '0.05em', fontFamily: "'JetBrains Mono', monospace",
            }}>
              Open editor →
            </button>
            <button onClick={onLogin} className="glow-btn" style={{
              background: 'transparent', border: '0.5px solid #2d3748',
              color: '#a0aec0', padding: '16px 40px', borderRadius: 10,
              fontSize: 14, cursor: 'pointer', letterSpacing: '0.05em',
              fontFamily: "'JetBrains Mono', monospace",
            }}>
              Create account
            </button>
          </div>
        </section>

        {/* Footer */}
        <footer style={{
          padding: '24px 60px',
          borderTop: '0.5px solid rgba(99,179,237,0.08)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <span style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 14 }}>NextGen IDE</span>
          <span style={{ fontSize: 11, color: '#2d3748', fontFamily: "'JetBrains Mono', monospace" }}>
            A Web IDE with Integrated AI
          </span>
        </footer>

      </div>
    </div>
  )
}