/**
 * Update selected package versions from the workspace root.
 * Interactive mode previews changes and asks for confirmation. Passing a version
 * writes immediately unless --dry-run is set. Omitting package names in that
 * mode selects every child package. This command never publishes or tags Git.
 *
 * @example pnpm bump
 * @example pnpm bump patch arrow core --dry-run
 * @example pnpm bump prerelease arrow --preid beta --dry-run
 */
import { execFileSync } from 'node:child_process'
import { createInterface } from 'node:readline/promises'
import { parseArgs } from 'node:util'
import { packages, pickPackages, selectPackages } from './workspace.mjs'

const usage = `在仓库根目录运行 pnpm bump [版本或升级类型] [包名...] [选项]

  pnpm bump                                          交互选包，默认 patch，预览后确认
  pnpm bump patch arrow core --dry-run               预览两个包的补丁版本
  pnpm bump 0.2.0 mask                               将 mask 改为 0.2.0
  pnpm bump prerelease arrow --preid beta --dry-run  预览 beta 预发布版本
  pnpm bump minor                                    所有子包升级次版本

可用 patch、minor、major、prerelease 或具体版本号。--preid 指定预发布标识。
包名支持短名和全名，例如 core 或 @website-tour/core。交互时可输入编号或 all。
指定版本后会直接写入，省略包名会更新全部子包。加 --dry-run 只预览。
不会提交 Git、创建标签或发布到 npm。用 -h 或 --help 查看帮助。`

/**
 * Run pnpm version once for the selected workspace packages.
 * @param {string[]} names Full package names used as exact pnpm filters.
 * @param {string} version An explicit version or an increment such as "patch".
 * @param {object} options Parsed command-line options.
 * @param {string} [options.preid] Prerelease identifier, e.g. "beta".
 * @param {boolean} [preview] Pass true to print the plan without writing files.
 */
function bump(names, version, options, preview) {
  if (!version || version.startsWith('-')) throw new Error('请提供有效的版本号或升级类型。')
  const filters = names.flatMap(name => ['--filter', name])
  const args = [...filters, '-r', 'version', '--no-git-tag-version', '--allow-same-version', version]
  if (options.preid) args.push('--preid', options.preid)
  if (preview) args.push('--dry-run')
  execFileSync('pnpm', args, { stdio: 'inherit' })
}

/** Use the supplied version directly or prompt for a selection and a version. */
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
