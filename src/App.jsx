import Hero from './components/Hero.jsx'
import Story from './components/Story.jsx'
import Fighters from './components/Fighters.jsx'
import SiteFooter from './components/SiteFooter.jsx'

export default function App() {
  return (
    <>
      <main>
        <Hero />
        <Story />
        <Fighters />
      </main>
      <SiteFooter />
    </>
  )
}
