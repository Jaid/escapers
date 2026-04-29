import {expect, it} from 'bun:test'

const {default: escapers} = await import('#src/main.ts')

it('should run', () => {
  expect(escapers).toBe(1) // TODO Test actual functionality
})
