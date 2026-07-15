import React, { useState, useRef, useEffect } from 'react';

const OtpInput = ({ length = 6, value = '', onChange, onSubmit }) => {
  const [otp, setOtp] = useState(new Array(length).fill(''));
  const inputRefs = useRef([]);

  useEffect(() => {
    const valueStr = value || '';
    const newOtp = new Array(length).fill('');
    const chars = valueStr.split('').slice(0, length);
    for (let i = 0; i < chars.length; i++) {
      newOtp[i] = chars[i];
    }
    setOtp(newOtp);
  }, [value, length]);

  const handleChange = (e, index) => {
    const val = e.target.value;
    if (isNaN(val)) return;

    const newOtp = [...otp];
    // allow only one digit per input box
    newOtp[index] = val.substring(val.length - 1);
    setOtp(newOtp);

    const otpString = newOtp.join('');
    onChange(otpString);

    if (val && index < length - 1) {
      inputRefs.current[index + 1].focus();
    }

    if (otpString.length === length && onSubmit) {
      onSubmit(otpString);
    }
  };

  const handleKeyDown = (e, index) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1].focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text/plain').replace(/\D/g, '').slice(0, length);
    if (!pastedData) return;

    const newOtp = [...otp];
    for (let i = 0; i < pastedData.length; i++) {
      newOtp[i] = pastedData[i];
    }
    setOtp(newOtp);
    const otpString = newOtp.join('');
    onChange(otpString);

    const nextIndex = Math.min(pastedData.length, length - 1);
    if (inputRefs.current[nextIndex]) {
        inputRefs.current[nextIndex].focus();
    }
    
    if (otpString.length === length && onSubmit) {
      onSubmit(otpString);
    }
  };

  return (
    <div className="flex justify-between items-center gap-2" onPaste={handlePaste}>
      {otp.map((data, index) => (
        <input
          key={index}
          type="text"
          inputMode="numeric"
          maxLength={1}
          ref={(ref) => (inputRefs.current[index] = ref)}
          value={data}
          onChange={(e) => handleChange(e, index)}
          onKeyDown={(e) => handleKeyDown(e, index)}
          className="w-10 h-12 sm:w-12 sm:h-14 text-center text-xl font-bold rounded-xl border border-slate-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 outline-none transition-all bg-white"
          aria-label={`Digit ${index + 1}`}
        />
      ))}
    </div>
  );
};

export default OtpInput;
