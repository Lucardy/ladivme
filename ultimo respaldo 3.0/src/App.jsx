import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar/Navbar'
import Hero from './components/Hero/Hero'
import Catalog from './components/Catalog/Catalog'
import Contact from './components/Contact/Contact'
import Login from './components/Login/Login'
import FeaturedProducts from './components/FeaturedProducts/FeaturedProducts'
import WhatsAppButton from './components/WhatsAppButton/WhatsAppButton'
import './App.css'

function App() {
  return (
    <Router>
      <div className="App">
        <div className="sparkle-bg">
          {Array.from({ length: 100 }).map((_, index) => (
            <span key={index} className="star" style={{
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 10}s`,
              width: `${12 + Math.random() * 22}px`,
              height: `${12 + Math.random() * 22}px`
            }} />
          ))}
        </div>
        <Navbar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={
              <>
                <Hero />
                <FeaturedProducts />
                <Contact />
              </>
            } />
            <Route path="/catalogo" element={<Catalog />} />
            <Route path="/contacto" element={<Contact />} />
            <Route path="/login" element={<Login />} />
          </Routes>
        </main>
        <WhatsAppButton />
      </div>
    </Router>
  )
}

export default App
