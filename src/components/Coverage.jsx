import { useEffect, useRef, useState } from 'react'
import { useInView } from 'framer-motion'
import { SectionLabel, MaskLines, Reveal } from './Motion'
import Icon from './Icons'

// City marker positions follow the supplied coverage-map reference.
// Exactly 16 locations matching the Klang Valley geographical arrangement.
const cities = [
  // INNER RADAR AREA
  { name: 'Ampang', ring: 0.38, bearing: 312, dot: 'bg-sun' },
  { name: 'Kuala Lumpur', ring: 0.38, bearing: 35, dot: 'bg-hot' },
  { name: 'Cheras', ring: 0.26, bearing: 96, dot: 'bg-sun' },
  { name: 'Puchong', ring: 0.49, bearing: 136, dot: 'bg-volt' },
  { name: 'Bukit Jalil', ring: 0.50, bearing: 180, dot: 'bg-hot' },
  { name: 'Sunway', ring: 0.42, bearing: 224, dot: 'bg-hot' },
  { name: 'Shah Alam', ring: 0.46, bearing: 270, dot: 'bg-sun' },

  // OUTER RADAR AREA
  { name: 'Rawang', ring: 0.76, bearing: 338, dot: 'bg-sun' },
  { name: 'Batu Caves', ring: 0.78, bearing: 25, dot: 'bg-sun' },
  { name: 'Damansara', ring: 0.80, bearing: 304, dot: 'bg-sun' },
  { name: 'Klang', ring: 0.86, bearing: 270, dot: 'bg-sun' },
  { name: 'Subang', ring: 0.76, bearing: 228, dot: 'bg-sun' },
  { name: 'Putrajaya', ring: 0.78, bearing: 152, dot: 'bg-hot' },
  { name: 'Cyberjaya', ring: 0.84, bearing: 188, dot: 'bg-hot' },
  { name: 'Kajang', ring: 0.80, bearing: 86, dot: 'bg-sun' },
  { name: 'Bangi', ring: 0.82, bearing: 116, dot: 'bg-volt' },
]

const radarParticles = Array.from({ length: 160 }, (_, i) => {
  const r = 0.14 + ((Math.sin(i * 91.7) + 1) / 2) * 0.84
  const ang = i * 2.399
  return { x: 50 + Math.cos(ang) * r * 50, y: 50 + Math.sin(ang) * r * 50, s: 1 + ((i * 7) % 3) * 0.5 }
})

function RadarParticles() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas.getContext('2d')
    const draw = ({ width, height }) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      context.clearRect(0, 0, width, height)
      context.fillStyle = 'rgba(255,255,255,.3)'
      radarParticles.forEach((particle) => {
        context.beginPath()
        context.arc((particle.x / 100) * width, (particle.y / 100) * height, particle.s / 2, 0, Math.PI * 2)
        context.fill()
      })
    }
    const observer = new ResizeObserver(([entry]) => draw(entry.contentRect))
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="coverage-radar-particles pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  )
}

function toScreen(bearing, ring) {
  const rad = ((bearing - 90) * Math.PI) / 180
  return {
    x: 50 + Math.cos(rad) * ring * 50,
    y: 50 + Math.sin(rad) * ring * 50,
  }
}

function Radar() {
  const containerRef = useRef(null)
  const isInView = useInView(containerRef, { margin: '150px 0px', amount: 0.05 })
  const [isTabVisible, setIsTabVisible] = useState(true)

  useEffect(() => {
    const handleVisibility = () => {
      setIsTabVisible(document.visibilityState !== 'hidden')
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [])

  const isPaused = !isInView || !isTabVisible

  // 4 Concentric circles radiating outward from Sunway Visio Tower
  const rings = [0.22, 0.44, 0.64, 0.82]

  return (
    <div
      ref={containerRef}
      className={`relative mx-auto aspect-square w-full max-w-[620px] select-none ${
        isPaused ? 'sonar-paused' : ''
      }`}
    >
      {/* 4 Concentric distance rings radiating from Cheras HQ */}
      {rings.map((r) => (
        <span
          key={r}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-sun/30 transition-opacity duration-500"
          style={{ width: `${r * 100}%`, height: `${r * 100}%` }}
        />
      ))}

      {/* Static particles preserve the radar texture without rotating a large high-DPI canvas. */}
      <RadarParticles />

      {/* Expanding Sonar Pulse Waves (expanding circle by circle from center) */}
      <span className="coverage-sonar-pulse-wave" />
      <span className="coverage-sonar-pulse-echo" />

      {/* Center Location Map Pin with sonar activation glow */}
      <div className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
        <span className="coverage-radar-pulse absolute inset-0 rounded-full bg-sun/60" />
        <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-sun text-ink shadow-[0_0_20px_rgba(244,188,33,0.7)] sm:h-12 sm:w-12 sm:shadow-[0_0_30px_rgba(244,188,33,0.7)]">
          <Icon name="pin" className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
        </span>
      </div>

      {/* Cities placed to match the supplied coverage-map reference with sequential sonar discovery */}
      {cities.map((city) => {
        const { x, y } = toScreen(city.bearing, city.ring)
        const cityKey = city.name.toLowerCase().replace(/\s+/g, '-')

        return (
          <div
            key={city.name}
            className={`sonar-city-${cityKey} absolute z-10`}
            style={{
              left: `${x}%`,
              top: `${y}%`,
            }}
          >
            <span className="flex items-center gap-1 whitespace-nowrap rounded-full bg-[#0D0E12] px-1.5 py-[3px] text-[6.5px] min-[375px]:text-[7px] min-[414px]:text-[7.5px] font-bold text-white shadow-lg ring-1 ring-white/25 transition-all duration-300 hover:scale-105 hover:ring-sun/70 sm:gap-2 sm:px-3 sm:py-1 sm:text-[11px] md:text-xs">
              <span className={`h-1 w-1 shrink-0 rounded-full sm:h-2 sm:w-2 ${city.dot}`} />
              <span className="font-display font-bold leading-none tracking-[0.02em] sm:tracking-[0.05em] uppercase text-white">
                {city.name}
              </span>
            </span>
          </div>
        )
      })}
    </div>
  )
}

export default function Coverage() {
  return (
    <section id="coverage" data-section className="relative overflow-hidden bg-ink py-20 sm:py-28 md:py-40">
      <div className="container-x grid items-center gap-12 sm:gap-16 lg:grid-cols-2">
        <div>
          <SectionLabel index="08">Coverage</SectionLabel>
          <h2 className="display mt-6 sm:mt-8 text-[12vw] sm:text-6xl md:text-7xl lg:text-[6vw]">
            <MaskLines lines={['We come', <span key="t" className="text-hot">to you.</span>]} />
          </h2>
          <Reveal>
            <p className="mt-6 sm:mt-8 max-w-md text-base sm:text-lg leading-relaxed text-white/65">
              Based at Sunway Visio Tower in Cheras, Kuala Lumpur, our technicians provide fast on-site IT support across the entire Klang Valley. We deploy directly to your workplace or residence — from Cheras and central KL to Petaling Jaya, Subang, Shah Alam, and Klang.
            </p>
          </Reveal>
          <div className="mt-8 sm:mt-10 grid grid-cols-1 gap-2.5 sm:gap-3">
            {[
              { t: 'Offices', sub: 'Corporate & SME' },
              { t: 'Businesses', sub: 'Retail & Shophouse' },
              { t: 'Homes', sub: 'Remote & WFH' },
            ].map((item, i) => (
              <Reveal key={item.t} delay={i * 0.08} className="w-full">
                <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-coal/50 px-5 py-3.5 sm:px-6 sm:py-4 transition-all duration-300 hover:border-hot/50 hover:bg-steel/70">
                  <span className="font-display text-sm sm:text-base font-black uppercase tracking-tight text-white shrink-0">
                    {item.t}
                  </span>
                  <span className="font-mono text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-white/50 text-right shrink-0 whitespace-nowrap">
                    {item.sub}
                  </span>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
        <Radar />
      </div>
    </section>
  )
}
