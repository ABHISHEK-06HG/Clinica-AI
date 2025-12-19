import React from 'react';
import { useVitara } from '../context/VitaraContext';
import { X, CheckCircle, AlertCircle, Info, MessageSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const ToastContainer: React.FC = () => {
  const { notifications, removeNotification } = useVitara();

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
      <AnimatePresence>
        {notifications.map(notification => (
          <motion.div
            key={notification.id}
            initial={{ opacity: 0, x: 50, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 50, scale: 0.9 }}
            className="pointer-events-auto min-w-[300px] max-w-md bg-white rounded-xl shadow-lg border border-slate-100 overflow-hidden flex"
          >
            <div className={`w-2 ${
              notification.type === 'success' ? 'bg-green-500' :
              notification.type === 'error' ? 'bg-red-500' : 'bg-blue-500'
            }`} />
            
            <div className="p-4 flex-1">
              <div className="flex items-start gap-3">
                {notification.type === 'success' ? (
                   <MessageSquare className="w-5 h-5 text-green-500 mt-0.5" />
                ) : notification.type === 'error' ? (
                   <AlertCircle className="w-5 h-5 text-red-500 mt-0.5" />
                ) : (
                   <Info className="w-5 h-5 text-blue-500 mt-0.5" />
                )}
                <div className="flex-1">
                    <h4 className="text-sm font-bold text-slate-800 mb-1">
                        {notification.type === 'success' ? 'SMS Sent' : 'System Notification'}
                    </h4>
                    <p className="text-sm text-slate-600 leading-tight">{notification.message}</p>
                </div>
                <button 
                  onClick={() => removeNotification(notification.id)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};