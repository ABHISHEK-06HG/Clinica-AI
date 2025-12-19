import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Bot, User, Loader2, AlertCircle } from 'lucide-react';
import { chatWithMedicalAssistant } from '../services/geminiService';
import { Card } from '../components/Card';

interface Message {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
}

export const MedicalAssistant: React.FC = () => {
    const [messages, setMessages] = useState<Message[]>([
        {
            id: '1',
            role: 'assistant',
            content: 'Hello, I am your Medical Information Assistant. I can help explain medical conditions, provide preventive health guidance, and clarify medical terms. Please note that I cannot diagnose conditions or prescribe medications. How can I help you today?',
            timestamp: new Date()
        }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSendMessage = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!input.trim() || isLoading) return;

        const userMsg: Message = {
            id: Date.now().toString(),
            role: 'user',
            content: input.trim(),
            timestamp: new Date()
        };

        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setIsLoading(true);

        try {
            // Prepare history for API (exclude the initial greeting if desired, or keep it)
            const history = messages.map(m => ({
                role: m.role,
                content: m.content
            }));

            const responseText = await chatWithMedicalAssistant(userMsg.content, history);

            const botMsg: Message = {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: responseText,
                timestamp: new Date()
            };

            setMessages(prev => [...prev, botMsg]);
        } catch (error) {
            console.error("Chat Error:", error);
            const errorMsg: Message = {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: "I apologize, but I encountered an error. Please try again.",
                timestamp: new Date()
            };
            setMessages(prev => [...prev, errorMsg]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="max-w-4xl mx-auto h-[calc(100vh-140px)] flex flex-col pt-2"
        >
            <header className="mb-6 flex-none">
                <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
                    <div className="bg-teal-100 p-2 rounded-xl">
                        <Bot className="w-8 h-8 text-teal-600" />
                    </div>
                    Medical Assistant
                </h1>
                <p className="text-slate-500 mt-2 ml-14">
                    AI-powered medical information and health guidance
                </p>
            </header>

            <Card className="flex-1 flex flex-col overflow-hidden border-0 shadow-lg bg-white/80 backdrop-blur-sm">
                <div className="flex-1 overflow-y-auto p-4 space-y-6">
                    <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-blue-600 flex-none mt-0.5" />
                        <p className="text-sm text-blue-800">
                            <strong>Disclaimer:</strong> This AI assistant is for educational purposes only and does not replace professional medical advice.
                            Always consult a qualified healthcare provider for diagnosis and treatment. In emergencies, seek immediate medical care.
                        </p>
                    </div>

                    {messages.map((msg) => (
                        <motion.div
                            key={msg.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                        >
                            <div
                                className={`max-w-[80%] rounded-2xl p-4 shadow-sm ${msg.role === 'user'
                                        ? 'bg-teal-600 text-white rounded-br-none'
                                        : 'bg-white border border-slate-100 text-slate-700 rounded-bl-none'
                                    }`}
                            >
                                <div className="flex items-center gap-2 mb-1 opacity-70">
                                    {msg.role === 'user' ? (
                                        <User className="w-3 h-3" />
                                    ) : (
                                        <Bot className="w-3 h-3" />
                                    )}
                                    <span className="text-xs uppercase font-bold tracking-wider">
                                        {msg.role === 'user' ? 'You' : 'Assistant'}
                                    </span>
                                </div>
                                <div className="whitespace-pre-wrap leading-relaxed">
                                    {msg.content}
                                </div>
                            </div>
                        </motion.div>
                    ))}
                    {isLoading && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="flex justify-start"
                        >
                            <div className="bg-white border border-slate-100 rounded-2xl rounded-bl-none p-4 shadow-sm flex items-center gap-3">
                                <Loader2 className="w-4 h-4 text-teal-600 animate-spin" />
                                <span className="text-sm text-slate-500">Thinking...</span>
                            </div>
                        </motion.div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                <div className="p-4 bg-slate-50 border-t border-slate-100 flex-none">
                    <form onSubmit={handleSendMessage} className="flex gap-2">
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Ask a medical question..."
                            className="flex-1 px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent bg-white shadow-sm"
                            disabled={isLoading}
                        />
                        <button
                            type="submit"
                            disabled={isLoading || !input.trim()}
                            className="bg-teal-600 text-white p-3 rounded-xl hover:bg-teal-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-teal-600/20"
                        >
                            <Send className="w-5 h-5" />
                        </button>
                    </form>
                </div>
            </Card>
        </motion.div>
    );
};
