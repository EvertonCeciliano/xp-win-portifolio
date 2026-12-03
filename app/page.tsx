import CRTScreen from "@/components/CRTScreen";
import XPDesktop from "@/components/XPDesktop";

// O que estiver dentro de data-framer-name="Main" aparece no monitor, curvado pelo vidro.
// A tela é uma área de trabalho no estilo Windows XP (components/XPDesktop.tsx).
export default function Home() {
  return (
    <>
      <div className="crt-camada">
        <CRTScreen />
      </div>

      <div id="main">
        <div>
          <main data-framer-name="Main" className="tela">
            <section data-framer-name="Section - Desktop" className="tela-secao">
              <div data-framer-name="Fill Screen (Don’t change layer name)" className="tela-preencher" />
              <XPDesktop />
            </section>
          </main>
        </div>
      </div>
    </>
  );
}
