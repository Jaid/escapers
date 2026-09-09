import {expect} from 'bun:test'

const findRuntime = (candidates: Array<string>, probe: Array<string>) => {
  for (const candidate of candidates) {
    const executable = Bun.which(candidate)
    if (!executable) {
      continue
    }
    const result = Bun.spawnSync([executable, ...probe], {
      stdin: 'ignore',
      stdout: 'pipe',
      stderr: 'pipe',
      timeout: 5000,
    })
    if (result.exitCode === 0 && result.stdout.toString() === 'escapers-ready') {
      return executable
    }
  }
}

export const bash = findRuntime([
  ...process.platform === 'win32' ? [`${process.env.ProgramFiles ?? 'C:/Program Files'}/Git/bin/bash.exe`] : [],
  'bash',
], ['--noprofile', '--norc', '-c', "printf '%s' escapers-ready"])

export const python = findRuntime(process.platform === 'win32' ? ['python', 'python3'] : ['python3', 'python'], ['-c', 'import sys; sys.stdout.write("escapers-ready")'])

export const powershell = findRuntime(['pwsh', 'powershell'], ['-NoProfile', '-NonInteractive', '-Command', "[Console]::Write('escapers-ready')"])

export const run = async (arguments_: Array<string>, input?: string) => {
  const child = Bun.spawn(arguments_, {
    env: {
      ...process.env,
      PYTHONUTF8: '1',
    },
    stdin: input === undefined ? 'ignore' : new Blob([input]),
    stdout: 'pipe',
    stderr: 'pipe',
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

export const runPowershell = (script: string) => {
  const source = `$ErrorActionPreference = 'Stop'; [Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false); ${script}`
  return run([powershell!, '-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(source, 'utf16le').toString('base64')])
}
