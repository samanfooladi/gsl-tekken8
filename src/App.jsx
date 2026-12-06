import Hero from './components/Hero.jsx'
import Story from './components/Story.jsx'
import Fighters from './components/Fighters.jsx'
import Modes from './components/Modes.jsx'
import Gameplay from './components/Gameplay.jsx'
import Editions from './components/Editions.jsx'
import SiteFooter from './components/SiteFooter.jsx'

export default function App() {
  return (
    <>
      <main>
        <Hero />
        <Story />
        <Fighters />
        <Modes />
        <Gameplay />
        <Editions />
      </main>
      <SiteFooter />
    </>
  )
}
