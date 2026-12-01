import { OFFICIAL_SITE } from '../content.js'
import '../sections/story/story.css'

/**
 * Chapter cover: a muted looping <video> (webm first) that sections/story
 * plays only while it's on screen. preload="none" + a poster, so nothing
 * downloads until the cover is reached. `placeholder` shows the styled
 * "play" card until the video actually has frames (chapter 2 has no clip
 * yet: dropping story-ch2.mp4 into public/assets is all it takes).
 */
function Cover({ id, label, sources, poster, placeholder = false, vignette = false, line = false, corners = [] }) {
  return (
    <figure className={`cover cover--${id}`} data-cover={id} style={{ margin: 0 }}>
      <div className="cover__frame" data-cover-frame>
        <video
          className="cover__video"
          muted
          loop
          playsInline
          preload="none"
          poster={poster}
          aria-label={label}
          data-cover-video
          disablePictureInPicture
        >
          {sources.map(([src, type]) => (
            <source key={src} src={src} type={type} />
          ))}
        </video>
        {placeholder && (
          <div className="cover__placeholder" aria-hidden="true">
            <span className="cover__play">
              <svg width="20" height="22" viewBox="0 0 14 16" aria-hidden="true">
                <path d="M1 0l13 8-13 8z" />
              </svg>
            </span>
            <span className="cover__note">Cover · video loop · 16:9 · muted</span>
          </div>
        )}
        {vignette && <div className="cover__vignette" aria-hidden="true" />}
      </div>
      {line && <span className="cover__line" aria-hidden="true" />}
      {corners.map((c) => (
        <span key={c} className={`cover__corner cover__corner--${c}`} aria-hidden="true" />
      ))}
    </figure>
  )
}

export default function Story() {
  return (
    <section className="story" id="story" data-section="story" aria-label="Story">
      {/* ── PART A: one-shot timed intro (sections/story). Decorative, except Skip. ── */}
      <div className="story-intro" data-story-intro>
        {/* everything that shakes on the clash lives in the stage */}
        <div className="story-intro__stage" data-story-stage aria-hidden="true">
          <video
            className="story-intro__video"
            data-story-video
            muted
            playsInline
            preload="auto"
            disablePictureInPicture
            tabIndex={-1}
          >
            <source data-src="/assets/story-intro.webm" type="video/webm" />
            <source data-src="/assets/story-intro.mp4" type="video/mp4" />
          </video>
          <div className="story-intro__face" data-story-face>
            {/* phones get the portrait recomposition (Jin top, Kazuya bottom) */}
            <picture>
              <source media="(max-width: 767px)" data-srcset="/assets/story-faceoff-mobile.webp" type="image/webp" />
              <img className="story-intro__face-img" data-story-face-img data-src="/assets/story-faceoff.webp" alt="" />
            </picture>
            <div className="story-intro__face-shade" />
          </div>
          <div className="story-intro__clash" data-story-clash>
            <img className="story-intro__bolt" data-story-bolt="left" data-src="/assets/lightning-clash.webp" alt="" />
            <img className="story-intro__bolt" data-story-bolt="right" data-src="/assets/lightning-clash.webp" alt="" />
          </div>
          <div className="story-intro__flash" data-story-flash />
          <div className="story-intro__scan" />
          {/* Step 4 · title layout A "center stack" */}
          <div className="story-intro__stack" data-story-title>
            <span className="story-intro__kicker" data-story-word="kicker">
              The story
            </span>
            <span className="story-intro__word story-intro__word--father" data-story-word="father">
              Father
            </span>
            <span className="story-intro__word story-intro__word--vs" data-story-word="vs">
              <span className="story-intro__vs-flash" data-story-vs-pop />
              VS
            </span>
            <span className="story-intro__word story-intro__word--son" data-story-word="son">
              Son
            </span>
          </div>
          <div className="story-intro__plate story-intro__plate--jin" data-story-plate>
            <span className="plate plate--jin">Jin Kazama</span>
            <span className="story-intro__role">The son</span>
          </div>
          <div className="story-intro__plate story-intro__plate--kazuya" data-story-plate>
            <span className="plate plate--kazuya">Kazuya Mishima</span>
            <span className="story-intro__role">The father</span>
          </div>
        </div>
        <button type="button" className="story-intro__skip" data-story-skip>
          Skip <span aria-hidden="true">▸</span>
        </button>
      </div>

      {/* ── CHAPTERS ("Story" / "StoryMobile" artboards) ──────────────────── */}
      <div className="story-chapters" data-story-chapters>
        {/* ONE sticky full-viewport background behind all chapters */}
        <div className="story-bg" aria-hidden="true">
          <div className="story-bg__sticky" data-story-bg>
            <img className="story-bg__img" data-story-bg-img src="/assets/story-bg.webp" alt="" loading="lazy" decoding="async" />
            <div className="story-bg__fade" />
          </div>
        </div>

        {/* Chapter 1: the opening */}
        <article className="chapter chapter--open" data-chapter="1" aria-labelledby="story-title">
          <span className="chapter__label" data-ch-rise>
            The saga
          </span>
          <h2 className="chapter__title" id="story-title" data-ch-rise>
            Every fight tells
            <br />
            <span className="chapter__bar" data-ch-bar>
              <span className="chapter__bar-bg" data-ch-bar-bg aria-hidden="true" />
              <span className="chapter__bar-text" data-ch-bar-text>A story</span>
            </span>
          </h2>
          <p className="chapter__lead" data-ch-lead>
            TEKKEN 8 continues the tragic saga of the Mishima bloodline and its world-shaking father-and-son grudge
            matches. This latest saga begins with Jin Kazama facing off against Kazuya Mishima in a city-shattering
            face-to-face showdown.
          </p>
          <Cover
            id="ch1"
            label="Kazuya rages, then Jin attacks"
            sources={[
              ['/assets/story-ch1.webm', 'video/webm'],
              ['/assets/story-ch1.mp4', 'video/mp4'],
            ]}
            poster="/assets/story-ch1-poster.jpg"
            vignette
            line
            corners={['bl', 'br']}
          />
        </article>

        {/* Chapters 2–3, joined by the spine */}
        <div className="story-chapters__pair" data-story-pair>
          <span className="story-spine" data-story-spine aria-hidden="true" />

          <article className="chapter chapter--row chapter--right" data-chapter="2" aria-labelledby="ch2-title">
            <div className="chapter__text" data-ch-text>
              <span className="chapter__label">The conflict</span>
              <h2 className="chapter__title" id="ch2-title">
                Father <span className="chapter__accent">vs.</span> Son
              </h2>
              <p>
                After defeating his father, Heihachi Mishima, Kazuya continues his conquest for global domination,
                using the forces of G Corporation to wage war on the world.
              </p>
              <p>
                Jin is forced to face his fate head on as he is reunited with his long lost mother, and seeks to stop
                his father Kazuya&apos;s reign of terror.
              </p>
            </div>
            <Cover
              id="ch2"
              label="Father vs. Son story clip"
              sources={[
                ['/assets/story-ch2.webm', 'video/webm'],
                ['/assets/story-ch2.mp4', 'video/mp4'],
              ]}
              poster="/assets/story-ch2-poster.jpg"
              corners={['br']}
            />
          </article>

          <article className="chapter chapter--row chapter--left" data-chapter="3" aria-labelledby="ch3-title">
            <Cover
              id="ch3"
              label="Jun Kazama story clip"
              sources={[
                ['/assets/story-ch3.webm', 'video/webm'],
                ['/assets/story-ch3-web.mp4', 'video/mp4'],
              ]}
              poster="/assets/story-ch3-poster.jpg"
              corners={['tl']}
            />
            <div className="chapter__text" data-ch-text>
              <span className="chapter__label chapter__label--gold">The return</span>
              <h2 className="chapter__title" id="ch3-title">
                An epic <span className="chapter__accent">return</span>
              </h2>
              <p>Absent for over 25 years, Jun Kazama re-joins TEKKEN 8 as a playable character!</p>
              <span className="chapter__tag">Playable · Jun Kazama</span>
            </div>
          </article>
        </div>

        {/* Closing row */}
        <div className="story-close" data-story-close>
          <p className="story-close__record">
            <span className="story-close__num">#1</span>
            <span className="story-close__text">Guinness World Record · longest-running video game storyline</span>
          </p>
          <a className="btn btn--primary" href={OFFICIAL_SITE} target="_blank" rel="noopener noreferrer">
            Explore the full story <span className="btn__arrow" aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </section>
  )
}
