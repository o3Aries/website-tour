import { globSync, readFileSync } from 'node:fs'

export const packages = globSync('packages/*/package.json').sort().map(file => {
  const manifest = JSON.parse(readFileSync(file, 'utf8'))
  return { ...manifest, shortName: manifest.name.split('/').at(-1) }
})

export function selectPackages(input) {
  const selected = new Set()
  for (const token of input.split(/[\s,，]+/).filter(Boolean)) {
    const pkg = packages.find(({ name, shortName }, i) =>
      token === name || token === shortName || token === String(i + 1))
    if (!pkg) throw new Error(`找不到子包「${token}」。可选包名：${packages.map(p => p.shortName).join(', ')}`)
    selected.add(pkg.name)
  }
  if (!selected.size) throw new Error('没有选中任何包。')
  return [...selected]
}

export async function pickPackages(rl) {
  packages.forEach((pkg, i) => console.log(`${i + 1}. ${pkg.name}  ${pkg.version}`))
  const input = (await rl.question('选择包编号或名称，空格或逗号分隔，all 全选，直接回车取消 > ')).trim()
  if (!input) return []
  return input === 'all' ? packages.map(pkg => pkg.name) : selectPackages(input)
}
