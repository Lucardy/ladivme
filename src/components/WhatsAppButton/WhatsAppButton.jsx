import React, { useState, useRef, useEffect } from 'react';
import { WhatsappLogo, ChatCircle } from '@phosphor-icons/react';
import './WhatsAppButton.css';

const WhatsAppButton = () => {
    const [isHovered, setIsHovered] = useState(false);
    const [isChatVisible, setIsChatVisible] = useState(false);
    const chatRef = useRef(null);
    const buttonRef = useRef(null);
    const containerRef = useRef(null);
    const phoneNumber = '5493541761280';
    const message = 'Hola, me gustaría obtener más información sobre San Luis Aparts.';
    
    const handleClick = () => {
        const url = `https://api.whatsapp.com/send/?phone=${phoneNumber}`;
        window.open(url, '_blank');
    };

    // Manejar la visibilidad del chat
    useEffect(() => {
        const handleMouseEnter = () => {
            setIsHovered(true);
            setIsChatVisible(true);
        };

        const handleMouseLeave = (e) => {
            // Verificar si el mouse está sobre el botón o el chat
            if (buttonRef.current && chatRef.current) {
                const buttonRect = buttonRef.current.getBoundingClientRect();
                const chatRect = chatRef.current.getBoundingClientRect();
                
                // Crear un área más grande que incluya tanto el botón como el chat
                const combinedArea = {
                    top: Math.min(buttonRect.top, chatRect.top) - 10,
                    right: Math.max(buttonRect.right, chatRect.right) + 10,
                    bottom: Math.max(buttonRect.bottom, chatRect.bottom) + 10,
                    left: Math.min(buttonRect.left, chatRect.left) - 10
                };
                
                // Verificar si el mouse está dentro de esta área
                if (
                    e.clientX >= combinedArea.left &&
                    e.clientX <= combinedArea.right &&
                    e.clientY >= combinedArea.top &&
                    e.clientY <= combinedArea.bottom
                ) {
                    return; // No ocultar si está dentro del área
                }
            }
            
            setIsHovered(false);
            // Usar un temporizador para dar tiempo a mover el mouse al chat
            setTimeout(() => {
                if (!isHovered) {
                    setIsChatVisible(false);
                }
            }, 300);
        };

        // Añadir un evento global para detectar cuando el mouse sale de la ventana
        const handleGlobalMouseLeave = () => {
            setIsHovered(false);
            setIsChatVisible(false);
        };

        const button = buttonRef.current;
        if (button) {
            button.addEventListener('mouseenter', handleMouseEnter);
            button.addEventListener('mouseleave', handleMouseLeave);
        }

        // Añadir evento al documento para detectar clics fuera del componente
        document.addEventListener('click', (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setIsHovered(false);
                setIsChatVisible(false);
            }
        });

        // Añadir evento para detectar cuando el mouse sale de la ventana
        document.addEventListener('mouseleave', handleGlobalMouseLeave);

        return () => {
            if (button) {
                button.removeEventListener('mouseenter', handleMouseEnter);
                button.removeEventListener('mouseleave', handleMouseLeave);
            }
            document.removeEventListener('click', handleGlobalMouseLeave);
            document.removeEventListener('mouseleave', handleGlobalMouseLeave);
        };
    }, [isHovered]);

    return (
        <div className="whatsapp-container" ref={containerRef}>
            {isChatVisible && (
                <div 
                    className="chat-bubble"
                    ref={chatRef}
                    onMouseEnter={() => setIsHovered(true)}
                    onMouseLeave={() => {
                        setIsHovered(false);
                        setTimeout(() => {
                            if (!isHovered) {
                                setIsChatVisible(false);
                            }
                        }, 300);
                    }}
                >
                    <div className="chat-header">
                        <div className="chat-avatar">
                            <span>M</span>
                        </div>
                        <div className="chat-info">
                            <h4>Mónica</h4>
                            <span className="chat-status">En línea</span>
                        </div>
                    </div>
                    <div className="chat-message">
                        <p>✨ ¡Hola! Soy Mónica, ¿en qué puedo ayudarte hoy? 💖</p>
                    </div>
                    <div className="chat-action">
                        <button onClick={handleClick}>
                            <WhatsappLogo size={20} weight="fill" />
                            <span>Chatear por WhatsApp</span>
                        </button>
                    </div>
                </div>
            )}
            <button 
                className="whatsapp-button"
                onClick={handleClick}
                aria-label="Contactar por WhatsApp"
                ref={buttonRef}
            >
                <div className="button-content">
                    <WhatsappLogo size={28} weight="fill" />
                    <span className="button-text">✨ Chatear ✨</span>
                </div>
            </button>
        </div>
    );
};

export default WhatsAppButton; 