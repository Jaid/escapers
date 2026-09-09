import type {OptisParameter, OptisProcessed} from 'optis'

import {chooseEnclosing, defaultOptions as parentDefaultOptions} from './chooseEnclosing.ts'
import {escapeOccurrences} from './escapeOccurrences.ts'

type OptionsSetup = {
  defaults: typeof defaultOptions
}

type Options = {
  merged: OptisProcessed<OptionsSetup>
  parameter: NonNullable<OptisParameter<OptionsSetup>>
}

const defaultOptions = {
  ...parentDefaultOptions,
  escape: '\\' as Parameters<typeof escapeOccurrences>[2] | false,
}
export const addEnclosing = (value: string, options?: Options['parameter']) => {
  const mergedOptions: Options['merged'] = {
    ...defaultOptions,
    ...options,
  }
  const outerSymbol = chooseEnclosing(value, mergedOptions)
  if (!outerSymbol) {
    return value
  }
  const enclose = (text: string) => {
    return outerSymbol + text + outerSymbol
  }
  if (mergedOptions.escape === false) {
    return enclose(value)
  }
  if (typeof mergedOptions.escape === 'string') {
    const escapedValue = value.replaceAll(outerSymbol, () => mergedOptions.escape + outerSymbol)
    return enclose(escapedValue)
  }
  const escapedValue = escapeOccurrences(value, outerSymbol, mergedOptions.escape)
  return enclose(escapedValue)
}

export const encloseInSingleQuotes = (value: string, escape: Options['parameter']['escape'] = '\\') => {
  return addEnclosing(value, {
    symbols: '\'',
    escape,
  })
}

export const encloseInDoubleQuotes = (value: string, escape: Options['parameter']['escape'] = '\\') => {
  return addEnclosing(value, {
    symbols: '"',
    escape,
  })
}
