import { Link } from '@tanstack/react-router'
import { Hexagon } from '@phosphor-icons/react'
import { SiteNavbar, type ShellNavigationItem } from '@theme-tools/ui/platform-shell'
import { useOptionalAuthenticatedApi } from '../AuthContext'
import { useGatekeeperApps } from '../useGatekeeperApps'
import { useSiteName } from '../ServerConfigContext'
import UserMenu from './UserMenu'
import TopBarNotice from '../TopBarNotice'
import SiteLogo from './SiteLogo'

const navLinkClass = 'text-sm px-3 py-1.5 rounded-md transition-colors text-kumo-subtle'
const navLinkActiveClass = 'text-sm font-medium px-3 py-1.5 rounded-md transition-colors text-kumo-default bg-kumo-tint'

export default function Header() {
  const auth = useOptionalAuthenticatedApi()
  const gatekeeperApps = useGatekeeperApps()
  const siteName = useSiteName()
  const primaryItems: ShellNavigationItem[] = [
    { id: 'home', label: 'Home', href: '/' },
    { id: 'gatekeepers', label: 'Gatekeepers', href: '/gatekeepers' },
    { id: 'explore', label: 'Explore', href: '/explore' },
    ...gatekeeperApps.map((app) => ({ id: `app:${app.id}`, label: app.title, href: `/gatekeepers/${app.id}` })),
  ]

  const renderNavigationItem = (item: ShellNavigationItem) => {
    if (item.id.startsWith('app:')) {
      return (
        <Link
          to="/gatekeepers/$appId/$"
          params={{ appId: item.id.slice(4), _splat: '' }}
          className={navLinkClass}
          activeProps={{ className: navLinkActiveClass }}
        >
          {item.label}
        </Link>
      )
    }
    const to = item.href as '/' | '/gatekeepers' | '/explore'
    return (
      <Link
        to={to}
        className={navLinkClass}
        activeProps={{ className: navLinkActiveClass }}
        activeOptions={to === '/' || to === '/gatekeepers' ? { exact: true } : undefined}
      >
        {item.label}
      </Link>
    )
  }

  const mobileAccount = auth ? (
    <div className="flex flex-col gap-1 border-t border-kumo-line pt-2">
      <Link to="/profile" className={navLinkClass} activeProps={{ className: navLinkActiveClass }}>Profile</Link>
      <Link to="/providers" className={navLinkClass} activeProps={{ className: navLinkActiveClass }}>Providers</Link>
      {auth.isAdmin ? <Link to="/admin" className={navLinkClass} activeProps={{ className: navLinkActiveClass }}>Admin</Link> : null}
      <button onClick={() => auth.logout()} className="text-left text-sm px-3 py-1.5 rounded-md text-kumo-danger hover:bg-kumo-tint transition-colors">Sign out</button>
    </div>
  ) : null

  return (
    <SiteNavbar
      className="app-header sticky top-0 z-50 min-h-14 px-4 sm:px-6 backdrop-blur-md border-b border-kumo-line"
      headerProps={{
        style: { backgroundColor: 'color-mix(in srgb, var(--color-kumo-base) 80%, transparent)' },
      }}
      brand={(
        <>
          <TopBarNotice />
          <Link
            to="/"
            className="flex items-center gap-2"
            title="Double-click to preview the public homepage"
            onDoubleClick={(e) => {
              e.preventDefault()
              window.dispatchEvent(new CustomEvent('mb:preview-home'))
            }}
          >
            <SiteLogo size={22} className="shrink-0">
              <Hexagon size={22} className="text-kumo-brand" weight="bold" />
            </SiteLogo>
            <span className="text-base font-semibold tracking-tight text-kumo-default">{siteName}</span>
          </Link>
        </>
      )}
      primaryItems={primaryItems}
      renderNavigationItem={renderNavigationItem}
      utilityContent={auth ? <div className="hidden sm:block"><UserMenu /></div> : null}
      mobileUtilityContent={mobileAccount}
    />
  )
}
