import { afterEach, vi } from 'vitest'

vi.mock('@humanlayer/ai/generate-session-title', () => ({
	generateSessionTitle: async () => 'Generated session title',
}))

afterEach(async () => {
	const { waitForPendingSessionTitleGenerations } = await import('../../src/lib/session-title-generation')
	await waitForPendingSessionTitleGenerations()
})
