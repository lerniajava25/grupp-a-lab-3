import type { View } from '../types'

type HeaderProps = {
    activeView: View
    onViewChange: (view: View) => void
}

export function Header({ activeView, onViewChange }: HeaderProps) {
    return (
        <header className="topbar">
            <a className="brand" href="/" aria-label="Snöröjning, startsida">
                <span className="brand-mark" aria-hidden="true">❄</span>
                <span>Snöröjning</span>
            </a>

            <nav className="view-navigation" aria-label="Välj användarvy">
                <button
                    type="button"
                    className={activeView === 'customer' ? 'nav-button active' : 'nav-button'}
                    aria-pressed={activeView === 'customer'}
                    onClick={() => onViewChange('customer')}
                >
                    Beställare
                </button>

                <button
                    type="button"
                    className={activeView === 'contractor' ? 'nav-button active' : 'nav-button'}
                    aria-pressed={activeView === 'contractor'}
                    onClick={() => onViewChange('contractor')}
                >
                    Snöröjare
                </button>
            </nav>
        </header>
    )
}




