import { useState, useCallback } from 'react';
import './App.css';

// 商品の型定義
interface Drink {
  id: string;
  name: string;
  price: number;
  emoji: string;
}

// 100円・200円・300円のわかりやすいラインナップ
const DRINKS: Drink[] = [
  { id: 'water', name: 'おみず', price: 100, emoji: '💧' },
  { id: 'orange', name: 'オレンジ', price: 200, emoji: '🍊' },
  { id: 'grape', name: 'ぶどう', price: 300, emoji: '🍇' },
];

export function App() {
  const [insertedCoins, setInsertedCoins] = useState<number>(0); // 投入した100円玉の枚数（最大3枚）
  const [purchasedDrink, setPurchasedDrink] = useState<Drink | null>(null);
  const [showCelebration, setShowCelebration] = useState<boolean>(false);

  const currentAmount = insertedCoins * 100;

  // Web Audio API を使った効果音（外部ファイル不要）
  const playSound = useCallback((type: 'coin' | 'buy' | 'return') => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      const now = ctx.currentTime;

      if (type === 'coin') {
        // 「チャリン！」という高い金属音
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1200, now);
        osc.frequency.setValueAtTime(1600, now + 0.08);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
        osc.start(now);
        osc.stop(now + 0.35);
      } else if (type === 'buy') {
        // 「ピンポンパンポン♪」というお祝い音
        const notes = [523.25, 659.25, 783.99, 1046.5]; // ド・ミ・ソ・ド
        notes.forEach((freq, i) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.connect(g);
          g.connect(ctx.destination);
          o.type = 'triangle';
          o.frequency.setValueAtTime(freq, now + i * 0.12);
          g.gain.setValueAtTime(0.3, now + i * 0.12);
          g.gain.exponentialRampToValueAtTime(0.01, now + i * 0.12 + 0.3);
          o.start(now + i * 0.12);
          o.stop(now + i * 0.12 + 0.3);
        });
      } else if (type === 'return') {
        // コインが戻る音
        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.exponentialRampToValueAtTime(300, now + 0.2);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
      }
    } catch {
      // 音声再生がブロックされた場合は無視
    }
  }, []);

  // 100円玉を入れる
  const handleInsertCoin = () => {
    if (insertedCoins >= 3 || purchasedDrink) return;
    playSound('coin');
    setInsertedCoins((prev) => prev + 1);
  };

  // お金を戻す
  const handleReturnCoins = () => {
    if (insertedCoins === 0) return;
    playSound('return');
    setInsertedCoins(0);
  };

  // ジュースを買う
  const handleBuyDrink = (drink: Drink) => {
    if (currentAmount < drink.price) return;
    playSound('buy');
    setInsertedCoins(0);
    setPurchasedDrink(drink);

    // ジュースが落ちるアニメーションを見せた後、お祝い画面を表示
    setTimeout(() => {
      setShowCelebration(true);
    }, 600);
  };

  // 次の練習へリセット
  const handleReset = () => {
    setPurchasedDrink(null);
    setShowCelebration(false);
    setInsertedCoins(0);
  };

  return (
    <div className="app-container">
      {/* 自動販売機エリア */}
      <main className="vending-machine">
        {/* 金額表示＆100円玉スロットの視覚ガイド */}
        <div className="machine-header">
          <div className="inserted-amount">{currentAmount} 円</div>
          <div className="coin-slots-visual" aria-label="投入された100円玉の枚数">
            {[1, 2, 3].map((slot) => (
              <div
                key={slot}
                className={`slot-circle ${insertedCoins >= slot ? 'filled' : ''}`}
              >
                {insertedCoins >= slot ? '100' : ''}
              </div>
            ))}
          </div>
        </div>

        {/* ジュース陳列棚 */}
        <div className="drink-shelf">
          {DRINKS.map((drink) => {
            const canBuy = currentAmount >= drink.price && !purchasedDrink;
            return (
              <div key={drink.id} className="drink-item">
                <div className="drink-emoji" role="img" aria-label={drink.name}>
                  {drink.emoji}
                </div>
                <div className="drink-name">{drink.name}</div>
                <button
                  type="button"
                  className={`buy-button ${canBuy ? 'available' : ''}`}
                  disabled={!canBuy}
                  onClick={() => handleBuyDrink(drink)}
                >
                  {drink.price}円
                </button>
              </div>
            );
          })}
        </div>

        {/* ジュースの取り出し口 */}
        <div className="pickup-slot">
          {purchasedDrink ? (
            <div className="dispensed-drink">{purchasedDrink.emoji}</div>
          ) : (
            <span className="pickup-placeholder">ここに ジュースが でるよ</span>
          )}
        </div>
      </main>

      {/* お財布（操作エリア） */}
      <section className="wallet-area">
        <p className="wallet-guide">
          100えんだまを タップして いれてね！
        </p>
        <div className="coin-controls">
          <button
            type="button"
            className="coin-100-btn"
            onClick={handleInsertCoin}
            disabled={insertedCoins >= 3 || Boolean(purchasedDrink)}
          >
            <span>100</span>
            <span style={{ fontSize: '0.9rem' }}>えん</span>
          </button>

          {insertedCoins > 0 && !purchasedDrink && (
            <button
              type="button"
              className="return-btn"
              onClick={handleReturnCoins}
            >
              もどす
            </button>
          )}
        </div>
      </section>

      {/* 購入完了のお祝い画面 */}
      {showCelebration && purchasedDrink && (
        <div className="celebration-overlay">
          <div className="celebration-card">
            <div style={{ fontSize: '2.5rem' }}>🎉 💮 🎉</div>
            <div className="celebration-emoji">{purchasedDrink.emoji}</div>
            <h2 className="celebration-title">かえたね！すごい！</h2>
            <p style={{ fontSize: '1.2rem', margin: 0 }}>
              {purchasedDrink.name} を かったよ！
            </p>
            <button type="button" className="next-btn" onClick={handleReset}>
              もういっかい あそぶ
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
