import { useState, useEffect } from 'react';

interface CountdownTimerProps {
  durationInMinutes: number;
}

export function CountdownTimer({ durationInMinutes }: CountdownTimerProps) {
  const [countdown, setCountdown] = useState(durationInMinutes * 60);
  const [isExpiring, setIsExpiring] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        if (prev <= 10) {
          setIsExpiring(true);
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const minutes = Math.floor(countdown / 60);
  const seconds = countdown % 60;

  if (countdown === 0) {
    return (
      <div className="inline-block bg-black px-5 py-2.5 rounded-xl mb-5 animate-slide-up">
        <span className="text-red-600 font-rajdhani text-2xl font-bold">Sale Ended!</span>
      </div>
    );
  }

  return (
    <div
      className={`inline-block bg-black px-5 py-2.5 rounded-xl mb-5 animate-slide-up ${
        isExpiring ? 'animate-flash' : 'animate-pulse-effect'
      }`}
    >
      <span className="text-red-600 font-rajdhani text-2xl font-bold">
        Sale Ends In:{' '}
        <span id="timer" className="font-orbitron">
          {minutes < 10 ? '0' : ''}
          {minutes}:{seconds < 10 ? '0' : ''}
          {seconds}
        </span>
      </span>
    </div>
  );
}
