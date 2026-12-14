import React, { useEffect, useState } from 'react';
import { Target, Gamepad2 } from 'lucide-react';
import { sound } from '../utils/sound';

export default function RoundIntroOverlay({ round, quota, onFinish }) {
  const [step, setStep] = useState(3); // 3 -> 2 -> 1 -> 0 ('BẮT ĐẦU!')

  useEffect(() => {
    setStep(3);
    sound.countdownTick(3);

    const t1 = setTimeout(() => {
      setStep(2);
      sound.countdownTick(2);
    }, 950);

    const t2 = setTimeout(() => {
      setStep(1);
      sound.countdownTick(1);
    }, 1900);

    const t3 = setTimeout(() => {
      setStep(0);
      sound.countdownGo();
    }, 2850);

    const t4 = setTimeout(() => {
      onFinish();
    }, 3450);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [round.id, onFinish]);

  const numColor =
    step === 3 ? '#ff8a3d' : step === 2 ? '#34d399' : step === 1 ? '#fbbf24' : '#38bdf8';

  return (
    <div className="round-intro-backdrop" role="dialog" aria-label={`Chuẩn bị Vòng ${round.id}: ${round.name}`}>
      <div className="glass-panel-orange round-intro-card">
        {/* Top Row: VÒNG X / 5 + Quota */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <span
            className="badge mono"
            style={{
              background: 'linear-gradient(135deg, #ff7b24, #f95716)',
              color: '#ffffff',
              fontSize: '0.78rem',
              padding: '5px 14px',
              fontWeight: 900,
              boxShadow: '0 0 16px rgba(255, 107, 26, 0.45)',
            }}
          >
            VÒNG {round.id} / 6
          </span>

          <span
            className="badge badge-emerald-solid mono"
            style={{
              fontSize: '0.78rem',
              padding: '5px 14px',
              fontWeight: 900,
              boxShadow: '0 0 16px rgba(132, 204, 22, 0.35)',
            }}
          >
            Quota: {quota} người
          </span>
        </div>

        {/* Round Title */}
        <h2
          className="round-intro-title"
          style={{
            color: round.accent || '#38bdf8',
            textShadow: `0 0 24px ${round.accent || '#38bdf8'}66`,
          }}
        >
          {round.name}
        </h2>

        {/* Animated Countdown Number (3 -> 2 -> 1 -> BẮT ĐẦU!) */}
        <div className="round-intro-count-wrap">
          {step > 0 ? (
            <>
              <div
                key={step}
                className="round-intro-number mono"
                style={{
                  color: numColor,
                  textShadow: `0 0 34px ${numColor}88`,
                }}
              >
                {step}
              </div>
              <div key={`ring-${step}`} className="round-intro-ring" style={{ borderColor: numColor }} />
            </>
          ) : (
            <>
              <div key="go" className="round-intro-go">
                BẮT ĐẦU!
              </div>
              <div key="ring-go" className="round-intro-ring is-go-ring" />
            </>
          )}
        </div>

        {/* Objective & Controls Info Box */}
        <div className="round-intro-info">
          <div className="round-intro-row">
            <Target size={16} color="#ff6b1a" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Mục tiêu:</strong> {round.shortDesc}
            </div>
          </div>
          <div className="round-intro-row">
            <Gamepad2 size={16} color="#818cf8" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Điều khiển:</strong> {round.introControls}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
