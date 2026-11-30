// Brand + link constants shared by the shell (env-driven, with defaults).
export const SITE = {
  name: import.meta.env.VITE_SITE_NAME || 'Binary Minds',
  house: import.meta.env.VITE_SITE_HOUSE || 'Kaziranga House',
  logoPath: import.meta.env.VITE_BRAND_LOGO || '/binary-minds-logo.jpg',
}

export const JOIN_URL = 'https://forms.gle/9o3EBp7mH5Hq6BpGA'
export const KAZIRANGA_URL = 'https://kaziranga.iitmbs.org/'
export const KAZIRANGA_LOGO = '/logo.png'

const DEFAULT_SOCIALS = [
  { label: 'YouTube', icon: 'yt', url: 'https://www.youtube.com/@KazirangaHouse' },
  { label: 'Instagram', icon: 'ig', url: 'https://www.instagram.com/kaziranga_iitm/' },
  { label: 'LinkedIn', icon: 'li', url: 'https://www.linkedin.com/company/kaziranga-iitm' },
]

function parseSocials() {
  try {
    const parsed = JSON.parse(import.meta.env.VITE_SOCIALS || 'null')
    return Array.isArray(parsed) && parsed.length ? parsed : DEFAULT_SOCIALS
  } catch {
    return DEFAULT_SOCIALS
  }
}

export const SOCIALS = parseSocials()

export const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/minds', label: 'Minds' },
  { to: '/events', label: 'Events' },
  { to: '/build-in-public', label: 'Build in Public' },
]
