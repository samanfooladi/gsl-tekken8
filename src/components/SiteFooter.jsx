import { OFFICIAL_SITE } from '../content.js'

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>
        Unofficial redesign concept by Saman — part of <em>Make gaming sites look better</em>. Original site:{' '}
        <a href={OFFICIAL_SITE} target="_blank" rel="noopener noreferrer">
          tekken.com
        </a>
        . TEKKEN™ &amp; © Bandai Namco Entertainment Inc.
      </p>
    </footer>
  )
}
