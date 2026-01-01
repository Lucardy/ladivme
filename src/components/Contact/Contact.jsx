import React from 'react';
import './Contact.css';

const Contact = () => {
  return (
    <section className="contact" id="contact">
      <div className="contact-wrapper">
        <div className="contact-header">
          <h2 className="contact-title sparkle">✨ Contáctanos ✨</h2>
          <p className="contact-description">
            ¿Tenes alguna duda? 💖 ¡Estamos para ayudarte! Contactanos y sumate a esta experiencia divina.
          </p>
        </div>

        <div className="contact-grid">
          <div className="contact-info">
            <a href="https://api.whatsapp.com/send/?phone=5493541761280" target="_blank" rel="noreferrer" className="info-item glow-card phone-card">
              <div className="icon-box pulse">
                <i className="fas fa-phone-alt"></i>
              </div>
              <h3>Teléfono Principal</h3>
              <p>+54 9 3541 761280</p>
              <span>Lunes a Viernes: 9am - 6pm</span>
            </a>

            <a href="https://api.whatsapp.com/send/?phone=5493512123832" target="_blank" rel="noreferrer" className="info-item glow-card phone-card">
              <div className="icon-box pulse">
                <i className="fas fa-phone-alt"></i>
              </div>
              <h3>Teléfono Secundario</h3>
              <p>+54 9 351 2123832</p>
              <span>Lunes a Viernes: 9am - 6pm</span>
            </a>
          </div>

          <div className="social-section">
            <h3 className="sparkle">🌟 Seguinos 🌟</h3>
            <div className="social-icons">
              <a href="https://www.facebook.com/ladivme" target="_blank" rel="noreferrer" className="social-link bounce"><i className="fab fa-facebook-f"></i></a>
              <a href="https://www.instagram.com/ladivme" target="_blank" rel="noreferrer" className="social-link bounce"><i className="fab fa-instagram"></i></a>
              <a href="https://www.tiktok.com/@ladivme" target="_blank" rel="noreferrer" className="social-link bounce"><i className="fab fa-tiktok"></i></a>
              <a href="https://api.whatsapp.com/send/?phone=5493541761280" target="_blank" rel="noreferrer" className="social-link bounce"><i className="fab fa-whatsapp"></i></a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Contact;


