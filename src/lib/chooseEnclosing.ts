import type {OptisParameter, OptisProcessed} from 'optis'
import type {Arrayable} from 'type-fest'

import {castArray} from 'es-toolkit/compat'

type OptionsSetup = {
  defaults: typeof defaultOptions
}

type Options = {
  merged: OptisProcessed<OptionsSetup>
  parameter: NonNullable<OptisParameter<OptionsSetup>>
}

export const defaultOptions = {
  symbols: ['\'', '"'] as Arrayable<string>,
  onlyIfPresent: false,
  emptyNeedsEnclosing: true,
}
export const chooseEnclosing = (value: string, options?: Options['parameter']) => {
  const mergedOptions: Options['merged'] = {
    ...defaultOptions,
    ...options,
  }
  const symbols = castArray(mergedOptions.symbols)
  if (!value) {
    if (mergedOptions.emptyNeedsEnclosing) {
      return symbols[0]
    }
    return null
  }
  let smallest = Number.MAX_VALUE
  let highest = 0
  const counts = symbols.map(symbol => {
    const regex = new RegExp(RegExp.escape(symbol), 'g')
    const match = value.match(regex)
    const count = match?.length ?? 0
    if (smallest > count) {
      smallest = count
    }
    if (highest < count) {
      highest = count
    }
    return count
  })
  const index = counts.indexOf(smallest)
  const outerSymbol = symbols[index]
  if (mergedOptions.onlyIfPresent && highest === 0) {
    return null
  }
  return outerSymbol
}
