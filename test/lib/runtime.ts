import {expect, test} from 'bun:test'

const windows = process.platform === 'win32'
export const bash = windows ? Bun.which(`${process.env.ProgramFiles ?? 'C:/Program Files'}/Git/bin/bash.exe`) : Bun.which('bash')
export const python = Bun.which(windows ? 'python' : 'python3')
export const powershell = Bun.which('pwsh')
export const rustc = Bun.which('rustc')

if (process.env.CI) {
  test('CI provides every integration runtime', () => {
    for (const [name, executable] of Object.entries({
      bash,
      python,
      powershell,
      rustc,
    })) {
      expect(executable, name).toBeTruthy()
    }
  })
}

export const run = async (command: Array<string>, input?: string) => {
  const child = Bun.spawn(command, {
    stdin: input === undefined ? 'ignore' : new Blob([input]),
    stdout: 'pipe',
    stderr: 'pipe',
    timeout: 15_000,
  })
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ])
  expect(exitCode, stderr).toBe(0)
  expect(stderr).toBe('')
  return stdout
}
