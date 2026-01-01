import React from 'react';
import './Hero.css';

const Hero = () => {
  return (
    <section className="hero-voucher">
      <div className="hero-card">
        <h1 className="hero-title">Descubrí Nuestra Colección</h1>
        <p className="hero-subtitle">Productos únicos y exclusivos para tus necesidades</p>
        <div className="hero-buttons">
          <button className="hero-btn gold" onClick={() => window.location.href = '/catalogo'}>Ver Catálogo</button>
          <button className="hero-btn outline" onClick={() => document.getElementById('contact').scrollIntoView({ behavior: 'smooth' })}>Contactanos</button>
        </div>
      </div>
    </section>
  );
};

export default Hero;



