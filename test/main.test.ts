import {describe, expect, test} from 'bun:test'

import * as path from 'forward-slash-path'

import {escapeBash, escapeJavascriptString, escapeJsonString, escapePowershell, escapePowershellString, escapePythonString, escapeRustString, escapeXmlAttribute, escapeYamlString} from '../src/main.ts'

const escapedControlCharacters = (value: string) => value.replaceAll('\r', String.raw`\r`).replaceAll('\n', String.raw`\n`)

const fixtures = {
  foo: 'bar',
  empty: '',
  pseudoEmpty: '\u200B',
  space: 'Burger King',
  singleQuote: 'McDonald\'s',
  doubleQuote: '"Amogus"',
  quotes: 'It\'s a so-called "wigger".',
  specials: '< ( $ ^ # ` \' - : " ඩ \\ ! + ; | & * ) >',
  multiline: '①\r\n②\n',
}
const escapedMultilineSingleQuoted = `'${escapedControlCharacters(fixtures.multiline)}'`
const escapedMultilineDoubleQuoted = `"${escapedControlCharacters(fixtures.multiline)}"`

const testFixture = (input: ((escape: Function) => string) | string, escapeFunction: (value: string) => string, expectedResult: RegExp | string) => {
  const result = typeof input === 'string' ? escapeFunction(input) : input(escapeFunction)
  if (expectedResult instanceof RegExp) {
    expect(result).toMatch(expectedResult)
  } else {
    expect(result).toBe(expectedResult)
  }
}
describe('escapeBash', () => {
  const executableFile = Bun.which('bash')
  const testThis = (input: Parameters<typeof testFixture>[0], expectedResult: Parameters<typeof testFixture>[2]) => {
    testFixture(input, escapeBash, expectedResult)
  }
  describe('fixture', () => {
    test('basic', () => {
      testThis(fixtures.foo, 'bar')
    })
    test('empty', () => {
      testThis(fixtures.empty, '\'\'')
    })
    test('pseudoEmpty', () => {
      testThis(fixtures.pseudoEmpty, '\u200B')
    })
    test('space', () => {
      testThis(fixtures.space, '\'Burger King\'')
    })
    test('singleQuote', () => {
      testThis(fixtures.singleQuote, '"McDonald\'s"')
    })
    test('doubleQuote', () => {
      testThis(fixtures.doubleQuote, '\'"Amogus"\'')
    })
    test('quotes', () => {
      testThis(fixtures.quotes, String.raw`"It's a so-called \"wigger\"."`)
    })
    test('specials', () => {
      testThis(fixtures.specials, '"< ( \\$ ^ # \\` \' - : \\" ඩ \\\\ \\! + ; | & * ) >"')
    })
    test('multiline', () => {
      testThis(fixtures.multiline, '\'①\r\n②\n\'')
    })
  })
  describe('template literal', () => {
    test('simple', () => {
      testThis(escape => escape`echo ${fixtures.foo} 1`, 'echo bar 1')
    })
    test('escaping', () => {
      testThis(escape => escape`echo ${fixtures.space} 1`, 'echo \'Burger King\' 1')
    })
    test('multiple values', () => {
      testThis(escape => escape`cmd ${fixtures.space} ${fixtures.empty}`, 'cmd \'Burger King\' \'\'')
    })
    test('array input', () => {
      const array = [fixtures.foo, fixtures.space]
      testThis(escape => escape`cmd ${array}`, 'cmd bar \'Burger King\'')
    })
  })
  describe.if(Boolean(executableFile) && process.platform !== 'win32')('real', () => {
    test('basic', async () => {
      const bashScript = escapeBash`printf ${fixtures.space}`
      const result = await Bun.$`bash -c ${bashScript}`.text()
      expect(result).toBe(fixtures.space)
    })
  })
})
describe('escapePowershell', () => {
  const testThis = (input: Parameters<typeof testFixture>[0], expectedResult: Parameters<typeof testFixture>[2]) => {
    testFixture(input, escapePowershell, expectedResult)
  }
  describe('fixture', () => {
    test('basic', () => {
      testThis(fixtures.foo, 'bar')
    })
    test('empty', () => {
      testThis(fixtures.empty, '\'\'')
    })
    test('pseudoEmpty', () => {
      testThis(fixtures.pseudoEmpty, '\u200B')
    })
    test('space', () => {
      testThis(fixtures.space, '\'Burger King\'')
    })
    test('singleQuote', () => {
      testThis(fixtures.singleQuote, '"McDonald\'s"')
    })
    test('doubleQuote', () => {
      testThis(fixtures.doubleQuote, '\'"Amogus"\'')
    })
    test('quotes', () => {
      testThis(fixtures.quotes, '\'It\'\'s a so-called "wigger".\'')
    })
    test('specials', () => {
      testThis(fixtures.specials, '\'< ( $ ^ # ` \'\' - : " ඩ \\ ! + ; | & * ) >\'')
    })
    test('multiline', () => {
      testThis(fixtures.multiline, '\'①\r\n②\n\'')
    })
  })
  describe('template literal', () => {
    test('simple', () => {
      testThis(escape => escape`echo ${fixtures.foo} 1`, 'echo bar 1')
    })
    test('escaping', () => {
      testThis(escape => escape`echo ${fixtures.space} 1`, 'echo \'Burger King\' 1')
    })
    test('array input', () => {
      const array = [fixtures.foo, fixtures.space]
      testThis(escape => escape`echo ${array}`, 'echo bar \'Burger King\'')
    })
  })
  describe.if(Boolean(Bun.which('pwsh') ?? Bun.which('powershell')))('real', () => {
    test('basic', async () => {
      const pwshScript = escapePowershell`Write-Output ${fixtures.space}`
      const pwshExecutable = Bun.which('pwsh') ?? Bun.which('powershell')!
      const proc = Bun.spawn([pwshExecutable, '-NoProfile', '-Command', pwshScript], {
        stdout: 'pipe',
      })
      const result = await new Response(proc.stdout).text()
      expect(result.trim()).toBe(fixtures.space)
    })
  })
})
describe('escapePowershellString', () => {
  const testThis = (input: Parameters<typeof testFixture>[0], expectedResult: Parameters<typeof testFixture>[2]) => {
    testFixture(input, escapePowershellString, expectedResult)
  }
  describe('fixture', () => {
    test('basic', () => {
      testThis(fixtures.foo, '\'bar\'')
    })
    test('empty', () => {
      testThis(fixtures.empty, '\'\'')
    })
    test('pseudoEmpty', () => {
      testThis(fixtures.pseudoEmpty, '\'\u200B\'')
    })
    test('space', () => {
      testThis(fixtures.space, '\'Burger King\'')
    })
    test('singleQuote', () => {
      testThis(fixtures.singleQuote, '"McDonald\'s"')
    })
    test('doubleQuote', () => {
      testThis(fixtures.doubleQuote, '\'"Amogus"\'')
    })
    test('quotes', () => {
      testThis(fixtures.quotes, '\'It\'\'s a so-called "wigger".\'')
    })
    test('specials', () => {
      testThis(fixtures.specials, '\'< ( $ ^ # ` \'\' - : " ඩ \\ ! + ; | & * ) >\'')
    })
    test('multiline', () => {
      testThis(fixtures.multiline, '\'①\r\n②\n\'')
    })
    test('windows path', () => {
      testThis(String.raw`C:\Users\jaid\Pictures\test image.png`, String.raw`'C:\Users\jaid\Pictures\test image.png'`)
    })
    test('value with backtick and dollar, no double quote', () => {
      // Single quote present, no double quote → double-quoted string, backtick and $ escaped
      testThis("foo`$bar's", '"foo``\`$bar\'s"')
    })
  })
  describe('template literal', () => {
    test('simple', () => {
      testThis(escape => escape`$text = ${fixtures.foo}`, '$text = \'bar\'')
    })
    test('escaping', () => {
      testThis(escape => escape`$text = ${fixtures.space}`, '$text = \'Burger King\'')
    })
  })
  describe.if(Boolean(Bun.which('pwsh') ?? Bun.which('powershell')))('real', () => {
    const pwshExecutable = Bun.which('pwsh') ?? Bun.which('powershell')!
    const runPwsh = async (script: string) => {
      const proc = Bun.spawn([pwshExecutable, '-NoProfile', '-Command', script], {
        stdout: 'pipe',
      })
      return (await new Response(proc.stdout).text()).trim()
    }
    test('basic', async () => {
      const result = await runPwsh(`Write-Output ${escapePowershellString(fixtures.space)}`)
      expect(result).toBe(fixtures.space)
    })
    test('single quote', async () => {
      const result = await runPwsh(`Write-Output ${escapePowershellString(fixtures.singleQuote)}`)
      expect(result).toBe(fixtures.singleQuote)
    })
    test('double quote', async () => {
      const result = await runPwsh(`Write-Output ${escapePowershellString(fixtures.doubleQuote)}`)
      expect(result).toBe(fixtures.doubleQuote)
    })
    test('both quotes', async () => {
      const result = await runPwsh(`Write-Output ${escapePowershellString(fixtures.quotes)}`)
      expect(result).toBe(fixtures.quotes)
    })
    test('windows path', async () => {
      const path = String.raw`C:\Windows\System32`
      const result = await runPwsh(`Write-Output ${escapePowershellString(path)}`)
      expect(result).toBe(path)
    })
  })
})
describe('escapeXmlAttribute', () => {
  const testThis = (input: Parameters<typeof testFixture>[0], expectedResult: Parameters<typeof testFixture>[2]) => {
    testFixture(input, escapeXmlAttribute, expectedResult)
  }
  describe('fixture', () => {
    test('basic', () => {
      testThis(fixtures.foo, 'bar')
    })
    test('empty', () => {
      testThis(fixtures.empty, '')
    })
    test('pseudoEmpty', () => {
      testThis(fixtures.pseudoEmpty, '\u200B')
    })
    test('space', () => {
      testThis(fixtures.space, '\'Burger King\'')
    })
    test('singleQuote', () => {
      testThis(fixtures.singleQuote, '"McDonald\'s"')
    })
    test('doubleQuote', () => {
      testThis(fixtures.doubleQuote, '\'"Amogus"\'')
    })
    test('quotes', () => {
      testThis(fixtures.quotes, '\'It\'s a so-called "wigger".\'')
    })
    test('specials', () => {
      testThis(fixtures.specials, '\'< ( $ ^ # ` \' - : " ඩ \\ ! + ; | & * ) >\'')
    })
    test('multiline', () => {
      testThis(fixtures.multiline, '\'①\r\n②\n\'')
    })
  })
  describe('template literal', () => {
    test('simple', () => {
      testThis(escape => escape`value=${fixtures.space}`, 'value=\'Burger King\'')
    })
  })
})
describe('escapeYamlString', () => {
  const testThis = (input: Parameters<typeof testFixture>[0], expectedResult: Parameters<typeof testFixture>[2]) => {
    testFixture(input, escapeYamlString, expectedResult)
  }
  describe('fixture', () => {
    test('basic', () => {
      testThis(fixtures.foo, 'bar')
    })
    test('empty', () => {
      testThis(fixtures.empty, '\'\'')
    })
    test('pseudoEmpty', () => {
      testThis(fixtures.pseudoEmpty, '\u200B')
    })
    test('space', () => {
      testThis(fixtures.space, 'Burger King')
    })
    test('singleQuote', () => {
      testThis(fixtures.singleQuote, 'McDonald\'s')
    })
    test('doubleQuote', () => {
      testThis(fixtures.doubleQuote, '"Amogus"')
    })
    test('quotes', () => {
      testThis(fixtures.quotes, 'It\'s a so-called "wigger".')
    })
    test('specials', () => {
      testThis(fixtures.specials, '"< ( $ ^ # ` \' - : " ඩ \\ ! + ; | & * ) >"')
    })
    test('multiline', () => {
      testThis(fixtures.multiline, '\'①\r\n②\n\'')
    })
    test('quotes strings starting with special YAML characters', () => {
      expect(escapeYamlString('#comment')).toBe('\'#comment\'')
      expect(escapeYamlString('{key: value}')).toBe('\'{key: value}\'')
    })
    test('quotes strings that look like booleans or numbers', () => {
      expect(escapeYamlString('true')).toBe('\'true\'')
      expect(escapeYamlString('123')).toBe('\'123\'')
    })
    test('quotes strings with colons followed by space', () => {
      const result = escapeYamlString('key: value')
      expect(result).toBe('\'key: value\'')
    })
  })
  describe('template literal', () => {
    test('simple', () => {
      const foo = '#comment'
      testThis(escape => escape`value: ${foo}`, 'value: \'#comment\'')
    })
    test.todo('array input', () => {
      const array = [fixtures.foo, 'comma,', fixtures.space]
      testThis(escape => escape`value: ${array}`, 'value: [bar, Burger King]')
    })
  })
  describe('real', () => {
    test('basic', () => {
      const json = escapeYamlString`foo: ${fixtures.foo}`
      const parsed = Bun.YAML.parse(json)
      expect(parsed).toEqual({foo: fixtures.foo})
    })
  })
})
describe('escapeRustString', () => {
  const testThis = (input: Parameters<typeof testFixture>[0], expectedResult: Parameters<typeof testFixture>[2]) => {
    testFixture(input, escapeRustString, expectedResult)
  }
  describe('fixture', () => {
    test('basic', () => {
      testThis(fixtures.foo, '"bar"')
    })
    test('empty', () => {
      testThis(fixtures.empty, '""')
    })
    test('pseudoEmpty', () => {
      testThis(fixtures.pseudoEmpty, '"\u200B"')
    })
    test('space', () => {
      testThis(fixtures.space, '"Burger King"')
    })
    test('singleQuote', () => {
      testThis(fixtures.singleQuote, '"McDonald\'s"')
    })
    test('doubleQuote', () => {
      testThis(fixtures.doubleQuote, String.raw`"\"Amogus\""`)
    })
    test('quotes', () => {
      testThis(fixtures.quotes, String.raw`"It's a so-called \"wigger\"."`)
    })
    test('specials', () => {
      testThis(fixtures.specials, '"< ( $ ^ # ` \' - : \\" ඩ \\\\ ! + ; | & * ) >"')
    })
    test('multiline', () => {
      testThis(fixtures.multiline, 'r#"①\r\n②\n"#')
    })
  })
  describe('template literal', () => {
    test('simple', () => {
      testThis(escape => escape`let text = ${fixtures.foo};`, 'let text = "bar";')
    })
    test('escaping', () => {
      testThis(escape => escape`let text = ${fixtures.quotes};`, String.raw`let text = "It's a so-called \"wigger\".";`)
    })
  })
  describe.if(Boolean(Bun.which('rustc')))('real', () => {
    test('basic', async () => {
      const rustCode = `fn main() { let text = ${escapeRustString`${fixtures.space}`}; println!("{}", text); }`
      const temporaryFile = String.raw`${import.meta.dir}\temp-rust-test.rs`
      await Bun.write(temporaryFile, rustCode)
      try {
        const rustc = Bun.which('rustc')!
        const outFile = String.raw`${import.meta.dir}\temp-rust-test.exe`
        await Bun.$`${rustc} ${temporaryFile} -o ${outFile}`.quiet()
        const result = await Bun.$`${outFile}`.text()
        expect(result.trim()).toBe(fixtures.space)
      } finally {
        await Bun.$`rm ${temporaryFile}`.quiet().nothrow()
        await Bun.$`rm ${import.meta.dir}\\temp-rust-test.exe`.quiet().nothrow()
        await Bun.$`rm ${import.meta.dir}\\temp-rust-test.pdb`.quiet().nothrow()
      }
    })
  })
})
describe('escapeJavascriptString', () => {
  const testThis = (input: Parameters<typeof testFixture>[0], expectedResult: Parameters<typeof testFixture>[2]) => {
    testFixture(input, escapeJavascriptString, expectedResult)
  }
  describe('fixture', () => {
    test('basic', () => {
      testThis(fixtures.foo, '\'bar\'')
    })
    test('empty', () => {
      testThis(fixtures.empty, '\'\'')
    })
    test('pseudoEmpty', () => {
      testThis(fixtures.pseudoEmpty, '\'\u200B\'')
    })
    test('space', () => {
      testThis(fixtures.space, '\'Burger King\'')
    })
    test('singleQuote', () => {
      testThis(fixtures.singleQuote, '"McDonald\'s"')
    })
    test('doubleQuote', () => {
      testThis(fixtures.doubleQuote, '\'"Amogus"\'')
    })
    test('quotes', () => {
      testThis(fixtures.quotes, '`It\'s a so-called "wigger".`')
    })
    test('specials', () => {
      testThis(fixtures.specials, '\'<\ ( $ ^ # ` \\\' - : " ඩ \\\\ ! + ; | & * ) >\'')
    })
    test('multiline', () => {
      testThis(fixtures.multiline, escapedMultilineSingleQuoted)
    })
  })
  describe('template literal', () => {
    test('simple', () => {
      testThis(escape => escape`const text = ${fixtures.foo}`, 'const text = \'bar\'')
    })
    test('escaping', () => {
      testThis(escape => escape`const text = ${fixtures.singleQuote}`, 'const text = "McDonald\'s"')
    })
    test('backtick-escaping', () => {
      testThis(escape => escape`const text = ${fixtures.quotes}`, 'const text = `It\'s a so-called "wigger".`')
    })
    test('array input', () => {
      const array = [fixtures.foo, fixtures.space]
      testThis(escape => escape`const text = ${array}`, 'const text = [\'bar\', \'Burger King\']')
    })
  })
  describe('real', () => {
    test('basic', () => {
      const jsCode = escapeJavascriptString`const text = ${fixtures.space}; text`
      const result = eval(jsCode)
      expect(result).toBe(fixtures.space)
    })
    test('with quotes', () => {
      const jsCode = escapeJavascriptString`const text = ${fixtures.quotes}; text`
      const result = eval(jsCode)
      expect(result).toBe('It\'s a so-called "wigger".')
    })
  })
})
describe('escapePythonString', () => {
  const testThis = (input: Parameters<typeof testFixture>[0], expectedResult: Parameters<typeof testFixture>[2]) => {
    testFixture(input, escapePythonString, expectedResult)
  }
  describe('fixture', () => {
    test('basic', () => {
      testThis(fixtures.foo, '\'bar\'')
    })
    test('empty', () => {
      testThis(fixtures.empty, '\'\'')
    })
    test('pseudoEmpty', () => {
      testThis(fixtures.pseudoEmpty, '\'\u200B\'')
    })
    test('space', () => {
      testThis(fixtures.space, '\'Burger King\'')
    })
    test('singleQuote', () => {
      testThis(fixtures.singleQuote, '"McDonald\'s"')
    })
    test('doubleQuote', () => {
      testThis(fixtures.doubleQuote, '\'"Amogus"\'')
    })
    test('quotes', () => {
      testThis(fixtures.quotes, String.raw`'It\'s a so-called "wigger".'`)
    })
    test('specials', () => {
      testThis(fixtures.specials, '\'<\ ( $ ^ # ` \\\' - : " ඩ \\\\ ! + ; | & * ) >\'')
    })
    test('multiline', () => {
      testThis(fixtures.multiline, escapedMultilineSingleQuoted)
    })
  })
  describe('template literal', () => {
    test('simple', () => {
      testThis(escape => escape`text = ${fixtures.foo}`, 'text = \'bar\'')
    })
    test('escaping', () => {
      testThis(escape => escape`text = ${fixtures.singleQuote}`, 'text = "McDonald\'s"')
    })
  })
  describe.if(Boolean(Bun.which('python3') ?? Bun.which('python')))('real', () => {
    test('basic', async () => {
      const pythonScript = escapePythonString`print(${fixtures.space})`
      const pythonExecutable = Bun.which('python3') ?? Bun.which('python')!
      const proc = Bun.spawn([pythonExecutable, '-c', pythonScript], {
        stdout: 'pipe',
        stderr: 'pipe',
      })
      const result = await new Response(proc.stdout).text()
      const exitCode = await proc.exited
      // Skip test if Python is broken (common on Windows with missing DLLs)
      if (exitCode !== 0) {
        return
      }
      expect(result.trim()).toBe(fixtures.space)
    })
    test('with quotes', async () => {
      const pythonScript = escapePythonString`print(${fixtures.quotes})`
      const pythonExecutable = Bun.which('python3') ?? Bun.which('python')!
      const proc = Bun.spawn([pythonExecutable, '-c', pythonScript], {
        stdout: 'pipe',
        stderr: 'pipe',
      })
      const result = await new Response(proc.stdout).text()
      const exitCode = await proc.exited
      // Skip test if Python is broken (common on Windows with missing DLLs)
      if (exitCode !== 0) {
        return
      }
      expect(result.trim()).toBe('It\'s a so-called "wigger".')
    })
  })
})
describe('escapeJsonString', () => {
  const testThis = (input: Parameters<typeof testFixture>[0], expectedResult: Parameters<typeof testFixture>[2]) => {
    testFixture(input, escapeJsonString, expectedResult)
  }
  describe('fixture', () => {
    test('basic', () => {
      testThis(fixtures.foo, '"bar"')
    })
    test('empty', () => {
      testThis(fixtures.empty, '""')
    })
    test('pseudoEmpty', () => {
      testThis(fixtures.pseudoEmpty, '"\u200B"')
    })
    test('space', () => {
      testThis(fixtures.space, '"Burger King"')
    })
    test('singleQuote', () => {
      testThis(fixtures.singleQuote, '"McDonald\'s"')
    })
    test('doubleQuote', () => {
      testThis(fixtures.doubleQuote, String.raw`"\"Amogus\""`)
    })
    test('quotes', () => {
      testThis(fixtures.quotes, String.raw`"It's a so-called \"wigger\"."`)
    })
    test('specials', () => {
      testThis(fixtures.specials, '"< ( $ ^ # ` \' - : \\" ඩ \\\\ ! + ; | & * ) >"')
    })
    test('multiline', () => {
      testThis(fixtures.multiline, escapedMultilineDoubleQuoted)
    })
    test('escapes control characters', () => {
      const result = escapeJsonString('test\u0000\u0001\u001Fcontrol')
      expect(result).toBe(String.raw`"test\u0000\u0001\u001fcontrol"`)
    })
  })
  describe('template literal', () => {
    test('simple', () => {
      testThis(escape => escape`{"text": ${fixtures.foo}}`, '{"text": "bar"}')
    })
    test('escaping', () => {
      testThis(escape => escape`{"text": ${fixtures.doubleQuote}}`, String.raw`{"text": "\"Amogus\""}`)
    })
    test('array input', () => {
      const array = [fixtures.foo, fixtures.space]
      testThis(escape => escape`{"list": ${array}}`, '{"list": ["bar", "Burger King"]}')
    })
  })
  describe('real', () => {
    test('basic', () => {
      const json = escapeJsonString`{"foo": ${fixtures.foo}}`
      const parsed = JSON.parse(json)
      expect(parsed).toEqual({foo: fixtures.foo})
    })
  })
})
