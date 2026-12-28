import {chooseQuote, quoteString} from '../../lib/quoteString.ts'

export const escapePythonString = (value: string) => quoteString(value, chooseQuote(value))
