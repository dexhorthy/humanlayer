import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

import { expect, test } from 'vitest'

const exec = promisify(execFile)

async function unitTasks(filters: string[] = []): Promise<string[]> {
	const { stdout } = await exec('bun', [
		'run',
		'test:ci:unit',
		'--dry=json',
		...filters.map((filter) => `--filter=${filter}`),
	])
	const { tasks } = JSON.parse(stdout) as { tasks: { taskId: string; command: string }[] }
	return tasks.filter(({ command }) => command).map(({ taskId }) => taskId)
}

test('CI unit shards run every unit task exactly once', async () => {
	const { stdout } = await exec('bun', [
		'-e',
		"const workflow = Bun.YAML.parse(await Bun.file('.github/workflows/ci.yml').text()); console.log(JSON.stringify(workflow.jobs['test-unit'].strategy.matrix.include))",
	])
	const matrix = JSON.parse(stdout) as { filters: string }[]
	const [all, ...shards] = await Promise.all([
		unitTasks(),
		...matrix.map(({ filters }) => unitTasks(filters.split(' '))),
	])
	expect(shards.flat().sort()).toEqual(all.sort())
})
