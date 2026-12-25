import { execFileSync } from 'node:child_process'
import { createInterface } from 'node:readline/promises'
import { parseArgs } from 'node:util'
import { packages, pickPackages, selectPackages } from './workspace.mjs'

const registry = 'https://registry.npmjs.org/'
const usage = `pnpm release                           交互选包，确认后暂存并批量审批
pnpm release --dry-run                 预览全部子包，不上传
pnpm release arrow core --dry-run      预览选中的包，不上传
pnpm release --all                     选择全部子包，跳过已发布的版本
pnpm release arrow core --stage-only   仅暂存，稍后在 npm 审批
pnpm release core --tag beta           指定发布标签，默认 latest`

function run(...args) {
  execFileSync('pnpm', args, { stdio: 'inherit' })
}

function stage(names, tag, { preview = false } = {}) {
  // Include dependencies in the preview only. Never upload an unselected dependency.
  const filters = names.flatMap(name => ['--filter', preview ? name + '...' : name])
  const args = [...filters, '-r', 'stage', 'publish', '--access', 'public', '--tag', tag,
    '--registry', registry, '--json', '--reporter=silent']
  if (preview) args.push('--dry-run', '--no-git-checks')
  try {
    const output = execFileSync('pnpm', args, { encoding: 'utf8', stdio: ['inherit', 'pipe', 'inherit'] })
    return JSON.parse(output)
  } catch (error) {
    if (error.stdout) console.error(error.stdout.trim())
    throw error
  }
}

function checkDependencies(plan, targets) {
  const selected = new Set(targets.map(pkg => pkg.name))
  const missing = new Set()
  for (const pkg of targets) {
    for (const name of Object.keys(pkg.dependencies ?? {})) {
      if (plan[name] && !selected.has(name)) missing.add(plan[name].id)
    }
  }
  if (missing.size) throw new Error(`还有未发布的工作区依赖，请一起选择或先发布：${[...missing].join(', ')}`)
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      all: { type: 'boolean' },
      'dry-run': { type: 'boolean' },
      'stage-only': { type: 'boolean' },
      tag: { type: 'string', default: 'latest' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (values.help) return console.log(usage)
  if (!packages.length) throw new Error('没有找到工作区子包。')
  if (values.all && positionals.length) throw new Error('请在 --all 和指定包名之间选择一种。')
  if (!values.tag.trim() || values.tag.startsWith('-')) throw new Error('请提供有效的发布标签。')
  const preview = values['dry-run']
  const stageOnly = values['stage-only']
  if (!preview && !process.stdin.isTTY) throw new Error('发布需要在终端确认。只预览请加 --dry-run。')

  const rl = createInterface({ input: process.stdin, output: process.stdout })
  let targets
  try {
    let names
    if (positionals.length) names = selectPackages(positionals.join(' '))
    else if (values.all || preview) names = packages.map(pkg => pkg.name)
    else names = await pickPackages(rl)
    if (!names.length) return
    const selected = packages.filter(pkg => names.includes(pkg.name))
    if (selected.some(pkg => pkg.private)) throw new Error('选中了 private 子包，已停止发布。')

    run('test:all')
    run('build')
    console.log('正在检查 npm 上的版本…')
    const plan = stage(names, values.tag, { preview: true })
    targets = selected.filter(pkg => plan[pkg.name])
    if (!targets.length) return console.log('没有需要发布的新版本。')
    console.log(`公开发布到 ${registry}，标签 ${values.tag}`)
    for (const pkg of targets) console.log(`  ${pkg.name}@${pkg.version}`)
    checkDependencies(plan, targets)
    if (preview) return console.log('预览结束，未上传。')
    if (values.tag === 'latest' && targets.some(pkg => pkg.version.includes('-'))) {
      throw new Error('预发布版本请指定其他标签，例如 --tag beta。')
    }
    const action = stageOnly ? '仅暂存' : '暂存并批量审批发布'
    const answer = await rl.question(`确认${action}以上 ${targets.length} 个包？[y/N] `)
    if (!/^y(es)?$/i.test(answer.trim())) return console.log('已取消，未上传。')
  } finally {
    rl.close()
  }

  // Let pnpm own the terminal for 2FA. Only approve IDs returned by this upload.
  console.log('正在提交暂存版本…')
  try {
    const staged = stage(targets.map(pkg => pkg.name), values.tag)
    const ids = targets.map(({ name, version }) => {
      const entry = staged[name]
      if (entry?.name !== name || entry.version !== version || !/^\w[\w-]*$/.test(entry.stageId ?? '')) {
        throw new Error(`未收到 ${name}@${version} 对应的暂存编号，已停止自动审批。`)
      }
      console.log(`${entry.id}  ${entry.stageId}`)
      return entry.stageId
    })
    if (stageOnly) return console.log('已暂存，请在 npm 的 Staged Packages 页面批量审批。')
    run('stage', 'approve', ...ids, '--registry', registry)
  } catch (error) {
    console.error(`请先用 pnpm stage list --registry=${registry} 核对待审版本，再继续操作。`)
    throw error
  }
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = error.status || 1
})
