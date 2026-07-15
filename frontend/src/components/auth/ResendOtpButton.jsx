import React, { useState, useEffect } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';

const ResendOtpButton = ({ 
  onResend, 
  initialCooldown = 60,
  className = ''
}) => {
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let timer;
    if (cooldown > 0) {
      timer = setInterval(() => {
        setCooldown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleResend = async () => {
    if (cooldown > 0 || loading) return;
    
    setLoading(true);
    try {
      await onResend();
      setCooldown(initialCooldown);
    } catch (error) {
      if (error?.response?.status === 429) {
        // Backend cooldown
        const message = error?.response?.data?.message || '';
        // try to extract seconds from message if possible, or default to 60
        const secondsMatch = message.match(/(\d+)\s*seconds?/i);
        if (secondsMatch && secondsMatch[1]) {
          setCooldown(parseInt(secondsMatch[1], 10));
        } else {
          setCooldown(initialCooldown);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleResend}
      disabled={cooldown > 0 || loading}
      className={`text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
        cooldown > 0 
          ? 'text-slate-400 cursor-not-allowed' 
          : 'text-primary-600 hover:text-primary-700'
      } ${className}`}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <RefreshCw className={`w-4 h-4 ${cooldown > 0 ? '' : 'hover:rotate-180 transition-transform duration-500'}`} />
      )}
      {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend Code'}
    </button>
  );
};

export default ResendOtpButton;
