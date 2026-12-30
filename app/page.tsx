import { Hero } from '@/components/sections/Hero';
import { About } from '@/components/sections/About';
import { Journey } from '@/components/sections/Journey';
import { Skills } from '@/components/sections/Skills';
import { Projects } from '@/components/sections/Projects';
import { Contact } from '@/components/sections/Contact';
import { JsonLd } from '@/components/seo/JsonLd';
import { PauseOffscreen } from '@/components/ui/backgrounds/PauseOffscreen';
import { SpiralSplash } from '@/components/ui/backgrounds/SpiralSplash';
import { PageStarfield } from '@/components/ui/backgrounds/PageStarfield';
import { MotionPreference } from '@/components/a11y/MotionPreference';
import { personSchema } from '@/lib/seo';
import './home.css';

export default function HomePage() {
  return (
    <MotionPreference>
      <SpiralSplash />
      <PageStarfield />
      <PauseOffscreen />
      <JsonLd data={personSchema()} />
      <Hero />
      <About />
      <Projects />
      <Journey />
      <Skills />
      <Contact />
    </MotionPreference>
  );
}
