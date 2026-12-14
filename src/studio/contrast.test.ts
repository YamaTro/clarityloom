import { describe, expect, it } from 'vitest'
import css from '../index.css?raw'

function declarations(selector: string) {
  const start = css.indexOf(`\n${selector} {`)
  if (start === -1) throw new Error(`Missing CSS rule for ${selector}`)
  const rule = css.slice(start, css.indexOf('}', start))
  return Object.fromEntries([...rule.matchAll(/(--[\w-]+):\s*([^;]+);/gu)].map(([, name, value]) => [name, value]))
}

function channels(hex: string) {
  const full = hex.length === 4 ? [...hex.slice(1)].map(char => char.repeat(2)).join('') : hex.slice(1)
  return full.match(/../gu)!.map(channel => Number.parseInt(channel, 16) / 255)
}

function luminance([r, g, b]: number[]) {
  const linear = (value: number) => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4
  return .2126 * linear(r) + .7152 * linear(g) + .0722 * linear(b)
}

function contrast(foreground: string, background: string, overlay?: string) {
  const base = channels(background)
  const [r, g, b, alpha] = overlay ? channels(overlay) : [0, 0, 0, 0]
  const bg = luminance(base.map((channel, index) => channel * (1 - alpha) + [r, g, b][index] * alpha))
  const fg = luminance(channels(foreground))
  return (Math.max(fg, bg) + .05) / (Math.min(fg, bg) + .05)
}

const root = declarations(':root')
const defaults = { ...root, ...declarations('.reading-canvas') }

describe('WCAG enhanced text contrast', () => {
  it('keeps the navigation text readable in its default, current, and hover states', () => {
    for (const foreground of [root['--ink'], root['--quiet'], root['--blue']]) {
      expect(contrast(foreground, root['--paper'])).toBeGreaterThanOrEqual(7)
    }
    expect(contrast(root['--blue'], root['--pale-blue'])).toBeGreaterThanOrEqual(7)
    expect(contrast(root['--focus'], root['--paper'])).toBeGreaterThanOrEqual(3)
    expect(css).toMatch(/:focus-visible\s*\{\s*outline: 2px solid var\(--focus\)/u)
  })

  it.each(['paper', 'cream', 'slate-dark', 'high-contrast'])('keeps the %s reader palette above 7:1', theme => {
    const themed = `.reading-canvas[data-theme="${theme}"]`
    const dark = theme === 'slate-dark' || theme === 'high-contrast'
    const overrides = theme === 'paper' ? {} : declarations(themed)
    const palette: Record<string, string> = { ...defaults, ...overrides }
    const textPairs = [
      ['--ink', '--paper'], ['--quiet', '--paper'], ['--blue', '--paper'],
      ['--ink', '--page'], ['--quiet', '--page'], ['--blue', '--page'],
      ['--ink', '--pale-blue'], ['--quiet', '--pale-blue'], ['--blue', '--pale-blue'],
      ['--quiet', '--unfolder-bg'], ['--ink', '--mark-bg'],
      ['--on-blue', '--blue'], ['--on-blue', '--blue-hover'], ['--spoken-ink', '--spoken-bg'],
    ]
    for (const [foreground, background] of textPairs) {
      expect(contrast(palette[foreground], palette[background]), `${foreground} on ${background}`).toBeGreaterThanOrEqual(7)
    }
    expect(contrast(palette['--ink'], palette['--paper'], palette['--ruler']), 'reading ruler').toBeGreaterThanOrEqual(7)
    for (const background of ['--paper', '--page', '--pale-blue', '--unfolder-bg']) {
      expect(contrast(palette['--focus'], palette[background]), `focus on ${background}`).toBeGreaterThanOrEqual(3)
    }
    for (const load of ['low', 'moderate', 'high']) {
      const selector = `[data-load="${load}"]`
      const heat = declarations(dark ? `${themed} ${selector}` : selector)
      expect(contrast(heat['--heat-ink'], palette['--paper']), `${load} badge`).toBeGreaterThanOrEqual(7)
      expect(contrast(heat['--heat-ink'], heat['--heat-bg']), `${load} row`).toBeGreaterThanOrEqual(7)
      expect(contrast(palette['--focus'], heat['--heat-bg']), `focus on ${load} row`).toBeGreaterThanOrEqual(3)
    }
    for (const kind of ['CAUSE_EFFECT', 'CONTRAST', 'CONDITION', 'EXAMPLE', 'ELABORATION']) {
      const selector = `.branch[data-kind="${kind}"]`
      const branch = theme === 'high-contrast' ? declarations(`${themed} .branch`) : kind === 'ELABORATION' ? {} :
        declarations(dark ? `${themed} ${selector}` : selector)
      const resolve = (value: string) => value.startsWith('var(') ? palette[value.slice(4, -1)] : value
      const ink = resolve(branch['--branch-ink'] ?? palette['--blue'])
      const background = resolve(branch['--branch-bg'] ?? palette['--pale-blue'])
      expect(contrast(ink, background), `${kind} summary`).toBeGreaterThanOrEqual(7)
      expect(contrast(palette['--ink'], background), `${kind} body`).toBeGreaterThanOrEqual(7)
      expect(contrast(palette['--focus'], background), `focus on ${kind} branch`).toBeGreaterThanOrEqual(3)
    }
  })
})

it('defines narrow single-column layouts, wrapping, and a bounded reading measure', () => {
  expect(css).toMatch(/@media \(max-width: 44rem\) \{\s*\.studio-layout \{ grid-template-columns: minmax\(0, 1fr\)/u)
  expect(css).toMatch(/@media \(max-width: 54rem\)[\s\S]*?\.unfolder \{ grid-template-columns: minmax\(0, 1fr\)/u)
  expect(css).toMatch(/@media \(max-width: 33rem\)[\s\S]*?\.site-nav \{[^}]*flex-wrap: wrap/u)
  expect(css).toMatch(/\.sentence-text \{[^}]*max-inline-size: calc\(65ch \+ 1\.7rem\)[^}]*overflow-wrap: anywhere/u)
  expect(css).toMatch(/\.word-token \{[^}]*max-inline-size: 100%[^}]*overflow-wrap: inherit/u)
})
