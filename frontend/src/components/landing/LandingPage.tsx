import Navbar from "@/components/landing/Navbar"
import Hero from "@/components/landing/Hero"
import Services from "@/components/landing/Services"
import Doctors from "@/components/landing/Doctors"
import CtaBanner from "@/components/landing/CtaBanner"
import Footer from "@/components/landing/Footer"

export default function LandingPage() {
  return (
    <div className="flex min-h-svh flex-col">
      <Navbar />
      <main className="flex-1">
        <Hero />
        <Services />
        <Doctors />
        <CtaBanner />
      </main>
      <Footer />
    </div>
  )
}
