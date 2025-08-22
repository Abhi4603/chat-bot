import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import './Chatbot.css'; // We will update this file next

const Chatbot = () => {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const messagesEndRef = useRef(null);

    // Function to scroll to the bottom of the messages container
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    // Fetch chat history when the component mounts
    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const response = await axios.get('http://localhost:5000/api/history');
                setMessages(response.data);
            } catch (error) {
                console.error("Error fetching chat history", error);
            }
        };
        fetchHistory();
    }, []);

    // Scroll to bottom whenever messages change
    useEffect(() => {
        scrollToBottom();
    }, [messages, isTyping]);


    const handleSend = async () => {
        if (input.trim() === '') return;

        const userMessage = { text: input, sender: 'user' };
        setMessages(prevMessages => [...prevMessages, userMessage]);
        setIsTyping(true);
        setInput('');

        try {
            const response = await axios.post('http://localhost:5000/api/chat', {
                message: input,
            });

            const botMessage = { text: response.data.reply, sender: 'bot' };
            setMessages(prevMessages => [...prevMessages, botMessage]);

        } catch (error) {
            console.error("Error communicating with the server", error);
            const errorMessage = { text: "I'm having trouble connecting. Please try again later.", sender: 'bot' };
            setMessages(prevMessages => [...prevMessages, errorMessage]);
        } finally {
            setIsTyping(false);
        }
    };

    const handleKeyPress = (event) => {
        if (event.key === 'Enter') {
            handleSend();
        }
    };

    return (
        <div className="chatbot-container">
            <div className="chatbot-header">
                <h2>AI Assistant</h2>
            </div>
            <div className="chatbot-messages">
                {messages.map((message, index) => (
                    <div key={index} className={`message ${message.sender}`}>
                        {message.text}
                    </div>
                ))}
                {isTyping && (
                    <div className="message bot typing-indicator">
                        <span></span>
                        <span></span>
                        <span></span>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>
            <div className="chatbot-input">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Type a message..."
                    disabled={isTyping}
                />
                <button onClick={handleSend} disabled={isTyping}>Send</button>
            </div>
        </div>
    );
};

export default Chatbot;