import { useEffect, useState } from "react";
import { BoxBuilder, type BoxState } from "./components/BoxBuilder.tsx";
import { Flavors } from "./components/Flavors.tsx";
import { Hero } from "./components/Hero.tsx";
import { BottomBar, Nav } from "./components/Nav.tsx";
import { OrderDrawer } from "./components/OrderDrawer.tsx";
import { Receptionist } from "./components/Receptionist.tsx";
import { Christmas, EventCart, Footer, HowTo, Kitchen, More, useParallax } from "./components/Story.tsx";
import { ScrollTrigger, startSmoothScroll } from "./lib/motion.ts";
import { useStore } from "./store.tsx";

export function App() {
  const { t, lang } = useStore();
  const [box, setBox] = useState<BoxState>({ size: 6, slots: [] });

  useEffect(startSmoothScroll, []);
  useParallax(lang);
  // Text length and late images move everything below them.
  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh();
    document.fonts.ready.then(refresh);
    window.addEventListener("load", refresh);
    return () => window.removeEventListener("load", refresh);
  }, [lang]);

  const pick = (id: string) => setBox((b) => (b.slots.length < b.size ? { ...b, slots: [...b.slots, id] } : b));

  return (
    <>
      <a className="skip" href="#sabores">{t.skip}</a>
      <Nav />
      <main>
        <Hero box={box} onPick={pick} />
        <Flavors onPick={pick} />
        <BoxBuilder box={box} setBox={setBox} />
        <More />
        <Christmas />
        <Kitchen />
        <EventCart />
        <HowTo />
      </main>
      <Footer />
      <BottomBar />
      <Receptionist />
      <OrderDrawer />
    </>
  );
}
