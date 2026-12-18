import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { GeneralSettingsPage } from './components/SettingsPages'
import MinimalistFrame from './MinimalistFrame'

vi.mock('@/hooks/use-minimalist-layout', () => ({ useToggleMinimalistLayout: () => vi.fn() }))
vi.mock('@/integrations/desktop/theme', () => ({ setWindowAppearance: vi.fn() }))
vi.mock('./components/BetaBanner', () => ({ BetaBanner: () => null }))
vi.mock('./components/SonnerToastBridge', () => ({ SonnerToastBridge: () => null }))
vi.mock('./components/TabShortcuts', () => ({ TabShortcuts: () => null }))
vi.mock('./components/TabStrip', () => ({ TabStrip: () => null }))
vi.mock('./components/UpdateNotices', () => ({ WiredUpdateNotices: () => null }))
vi.mock('./lib/batch-queue', () => ({ useBatchQueueDelivery: () => ({ batch: false, setBatch: vi.fn() }) }))

const storageKey = 'hl-min-chat-font-size'

function renderSettings() {
	return render(
		<MinimalistFrame>
			<GeneralSettingsPage />
		</MinimalistFrame>,
	)
}

function fontSizeControl() {
	return within(screen.getByRole('radiogroup', { name: 'Chat font size' }))
}

describe('chat font size', () => {
	beforeEach(() => {
		vi.stubGlobal('matchMedia', () => ({
			matches: false,
			addEventListener: vi.fn(),
			removeEventListener: vi.fn(),
		}))
	})

	afterEach(() => vi.unstubAllGlobals())

	it('uses Default with no stored preference', () => {
		renderSettings()

		expect(fontSizeControl().getByRole('radio', { name: 'Default', checked: true })).toBeInTheDocument()
		expect(screen.getByTestId('minimalist-interface')).toHaveAttribute('data-chat-font-size', 'default')
	})

	it('applies each size to the frame and restores the selected size on remount', () => {
		const settings = renderSettings()
		const control = fontSizeControl()

		for (const [label, value] of [
			['Small', 'small'],
			['Large', 'large'],
			['Default', 'default'],
			['Extra large', 'xlarge'],
		]) {
			fireEvent.click(control.getByRole('radio', { name: label, exact: true }))
			expect(control.getByRole('radio', { name: label, exact: true, checked: true })).toBeInTheDocument()
			expect(screen.getByTestId('minimalist-interface')).toHaveAttribute('data-chat-font-size', value)
			expect(localStorage.getItem(storageKey)).toBe(value)
		}

		settings.unmount()
		renderSettings()

		expect(fontSizeControl().getByRole('radio', { name: 'Extra large', checked: true })).toBeInTheDocument()
		expect(screen.getByTestId('minimalist-interface')).toHaveAttribute('data-chat-font-size', 'xlarge')
	})

	it('falls back to Default when storage contains an invalid size', () => {
		localStorage.setItem(storageKey, 'huge')
		renderSettings()

		expect(fontSizeControl().getByRole('radio', { name: 'Default', checked: true })).toBeInTheDocument()
		expect(screen.getByTestId('minimalist-interface')).toHaveAttribute('data-chat-font-size', 'default')
	})
})
