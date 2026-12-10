import { describe, expect, it } from 'vitest'
import { distanceLabel, haversineKm, initials, relativeTime, shortCode } from './format'
import { shortLabel } from './categories'

const now = new Date('2026-12-10T12:00:00Z').getTime()
const ago = (ms: number) => new Date(now - ms).toISOString()

describe('relativeTime', () => {
  it('minutos', () => expect(relativeTime(ago(5 * 60_000), now)).toMatch(/^há 5 min/))
  it('horas', () => expect(relativeTime(ago(2 * 3_600_000), now)).toBe('há 2 h'))
  it('dias', () => expect(relativeTime(ago(3 * 86_400_000), now)).toBe('há 3 dias'))
  it('menos de 1 minuto', () => expect(relativeTime(ago(10_000), now)).toBe('agora'))
})

describe('shortCode', () => {
  it('# + últimos 6 em maiúsculas', () => expect(shortCode('cmxhl3drj0002tqv8c3376yi0')).toBe('#376YI0'))
})

describe('haversineKm', () => {
  it('São Paulo (Sé) → Rio de Janeiro (Centro) ≈ 361 km (tolerância 1%)', () => {
    const km = haversineKm({ lat: -23.5505, lng: -46.6333 }, { lat: -22.9068, lng: -43.1729 })
    expect(Math.abs(km - 361) / 361).toBeLessThan(0.01)
  })
  it('mesmo ponto = 0', () => expect(haversineKm({ lat: 1, lng: 1 }, { lat: 1, lng: 1 })).toBe(0))
})

describe('distanceLabel', () => {
  it('metros', () => expect(distanceLabel(0.348)).toBe('A 350 m'))
  it('quilômetros', () => expect(distanceLabel(1.43)).toBe('A 1,4 km'))
})

describe('initials e shortLabel', () => {
  it('initials', () => {
    expect(initials('Maria Silva')).toBe('MS')
    expect(initials('Ana')).toBe('AN')
  })
  it('shortLabel por slug com fallback para name', () => {
    expect(shortLabel({ slug: 'buracos-e-vias', name: 'Buracos e vias' })).toBe('Buraco na via')
    expect(shortLabel({ slug: 'nova', name: 'Nova categoria' })).toBe('Nova categoria')
  })
})
