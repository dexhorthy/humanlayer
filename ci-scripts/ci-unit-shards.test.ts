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

test('CI unit matrix covers every unit task with no missing or overlapping shards', async () => {
	const { stdout } = await exec('bun', [
		'-e',
		"const workflow = Bun.YAML.parse(await Bun.file('.github/workflows/ci.yml').text()); console.log(JSON.stringify(workflow.jobs['test-unit'].strategy.matrix.include))",
	])
	const matrix = JSON.parse(stdout) as { filters: string; shard?: string }[]
	const groups = Map.groupBy(matrix, ({ filters }) => filters)
	const [all, ...groupsOfTasks] = await Promise.all([
		unitTasks(),
		...Array.from(groups, async ([filters, rows]) => ({ rows, tasks: await unitTasks(filters.split(' ')) })),
	])
	expect(groupsOfTasks.flatMap(({ tasks }) => tasks).sort()).toEqual(all.sort())

	for (const { rows, tasks } of groupsOfTasks) {
		if (rows.length === 1) {
			expect(rows[0]?.shard).toBeUndefined()
		} else {
			expect(tasks).toEqual(['@humanlayer/riptide-ui#test'])
			expect(rows.map(({ shard }) => shard).sort()).toEqual(rows.map((_, i) => `${i + 1}/${rows.length}`).sort())
		}
	}
})
