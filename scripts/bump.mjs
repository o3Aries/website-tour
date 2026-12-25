import { execFileSync } from 'node:child_process'
import { createInterface } from 'node:readline/promises'
import { parseArgs } from 'node:util'
import { packages, pickPackages, selectPackages } from './workspace.mjs'

const usage = `pnpm bump                                     交互选择包和版本
pnpm bump patch arrow core --dry-run          预览两个包的升级
pnpm bump 0.2.0 mask                          指定单个包的版本
pnpm bump patch                               升级全部子包`

function bump(names, version, options, preview) {
  if (!version || version.startsWith('-')) throw new Error('请提供有效的版本号或升级类型。')
  const filters = names.flatMap(name => ['--filter', name])
  const args = [...filters, '-r', 'version', '--no-git-tag-version', '--allow-same-version', version]
  if (options.preid) args.push('--preid', options.preid)
  if (preview) args.push('--dry-run')
  execFileSync('pnpm', args, { stdio: 'inherit' })
}

async function main() {
  const { values, positionals: [version, ...names] } = parseArgs({
    allowPositionals: true,
    options: {
      'dry-run': { type: 'boolean' },
      preid: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (values.help) return console.log(usage)
  if (!packages.length) throw new Error('没有找到工作区子包。')
  if (version !== undefined) {
    const targets = names.length ? selectPackages(names.join(' ')) : packages.map(pkg => pkg.name)
    return bump(targets, version, values, values['dry-run'])
  }

  if (!process.stdin.isTTY) throw new Error(usage)
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  try {
    const targets = await pickPackages(rl)
    if (!targets.length) return
    const inputVersion = await rl.question('输入 patch、minor、major 或目标版本 [patch] > ')
    const next = inputVersion.trim() || 'patch'
    bump(targets, next, values, true)
    if (values['dry-run']) return
    const answer = await rl.question('按以上计划修改版本？[y/N] ')
    if (/^y(es)?$/i.test(answer.trim())) bump(targets, next, values, false)
  } finally {
    rl.close()
  }
}

main().catch(error => {
  if (error.status == null) console.error(error.message)
  process.exitCode = error.status || 1
})
