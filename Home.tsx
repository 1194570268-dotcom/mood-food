// ===================================================
// 心情决定吃什么 - 主页
// Design: Kawaii Food Paradise
// Layout: Full-screen step wizard with animated transitions
// ===================================================

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MEAL_TIME_OPTIONS, MOOD_OPTIONS, DIET_TYPE_OPTIONS,
  ALLERGEN_OPTIONS, DISLIKE_OPTIONS, PRICE_OPTIONS,
  getRecommendations, getDiningFortune, getDiningQuote,
  type MealTime, type Mood, type DietType,
  type Allergen, type Dislike, type PriceRange,
  type UserPreferences, type FoodItem, type DiningFortune, type DiningQuote,
} from '@/lib/foodData';

// ===== Confetti Component =====
function ConfettiEffect() {
  const [pieces, setPieces] = useState<Array<{id: number; x: number; color: string; size: number; duration: number; delay: number}>>([]);

  useEffect(() => {
    const colors = ['#FF6B6B', '#FFE66D', '#4ECDC4', '#45B7D1', '#FF8E53', '#A29BFE', '#FD79A8'];
    const newPieces = Array.from({ length: 60 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: Math.random() * 8 + 6,
      duration: Math.random() * 2 + 2,
      delay: Math.random() * 1.5,
    }));
    setPieces(newPieces);
    const timer = setTimeout(() => setPieces([]), 4000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {pieces.map(p => (
        <div
          key={p.id}
          className="confetti-piece absolute"
          style={{
            left: `${p.x}%`,
            top: '-20px',
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            borderRadius: Math.random() > 0.5 ? '50%' : '2px',
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

// ===== Floating Food Background =====
function FloatingFoods() {
  const foods = ['🍜', '🍱', '🥟', '🍣', '🍗', '🥗', '🍛', '🥘', '🍲', '🥩', '🍤', '🥮'];
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      {foods.map((food, i) => (
        <div
          key={i}
          className={i % 2 === 0 ? 'animate-float' : 'animate-float-delayed'}
          style={{
            position: 'absolute',
            left: `${(i * 8.5 + 3) % 95}%`,
            top: `${(i * 13 + 5) % 85}%`,
            fontSize: `${1.2 + (i % 3) * 0.4}rem`,
            opacity: 0.12,
            animationDelay: `${i * 0.7}s`,
          }}
        >
          {food}
        </div>
      ))}
    </div>
  );
}

// ===== Progress Bar =====
function ProgressBar({ current, total }: { current: number; total: number }) {
  const pct = Math.round((current / total) * 100);
  return (
    <div className="w-full max-w-lg mx-auto px-4">
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm font-nunito font-semibold text-orange-500">
          步骤 {current} / {total}
        </span>
        <span className="text-sm font-nunito text-gray-400">{pct}%</span>
      </div>
      <div className="progress-kawaii">
        <div className="progress-kawaii-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// ===== Step Wrapper =====
function StepWrapper({ children, stepKey }: { children: React.ReactNode; stepKey: string }) {
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={stepKey}
        initial={{ opacity: 0, y: 40, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -30, scale: 0.97 }}
        transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}
        className="w-full"
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

// ===== Option Card =====
function OptionCard({
  emoji, label, desc, selected, onClick, color
}: {
  emoji: string; label: string; desc?: string; selected: boolean; onClick: () => void; color?: string;
}) {
  return (
    <motion.div
      whileHover={{ scale: 1.04, y: -3 }}
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className={`option-card ${selected ? 'selected' : ''}`}
      style={selected && color ? { borderColor: color, background: `${color}18` } : {}}
    >
      <div className="text-3xl mb-2 text-center">{emoji}</div>
      <div className="text-center font-kawaii text-base text-gray-800">{label}</div>
      {desc && <div className="text-center text-xs text-gray-400 mt-1 font-nunito">{desc}</div>}
    </motion.div>
  );
}

// ===== Multi-Select Tag =====
function TagOption({
  emoji, label, selected, onClick
}: {
  emoji: string; label: string; selected: boolean; onClick: () => void;
}) {
  return (
    <motion.button
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.94 }}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-nunito font-semibold transition-all duration-150 border-2 ${
        selected
          ? 'bg-orange-500 text-white border-orange-500 shadow-md shadow-orange-200'
          : 'bg-white text-gray-600 border-gray-200 hover:border-orange-300'
      }`}
    >
      <span>{emoji}</span>
      <span>{label}</span>
    </motion.button>
  );
}

// ===== Fortune Badge =====
function FortuneBadge({ level }: { level: string }) {
  const configs = {
    excellent: { bg: 'from-yellow-400 to-orange-400', text: '大吉', textColor: 'text-white' },
    good: { bg: 'from-green-400 to-teal-400', text: '吉', textColor: 'text-white' },
    normal: { bg: 'from-blue-300 to-indigo-300', text: '平', textColor: 'text-white' },
    bad: { bg: 'from-gray-300 to-gray-400', text: '小凶', textColor: 'text-white' },
  };
  const c = configs[level as keyof typeof configs] || configs.normal;
  return (
    <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br ${c.bg} shadow-lg`}>
      <span className={`font-kawaii text-xl ${c.textColor}`}>{c.text}</span>
    </div>
  );
}

// ===== Main Component =====
export default function Home() {
  const TOTAL_STEPS = 7;
  const [step, setStep] = useState(0); // 0 = landing
  const [showResult, setShowResult] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  // User preferences
  const [mealTime, setMealTime] = useState<MealTime | null>(null);
  const [mood, setMood] = useState<Mood | null>(null);
  const [dietType, setDietType] = useState<DietType>('none');
  const [allergens, setAllergens] = useState<Allergen[]>([]);
  const [dislikes, setDislikes] = useState<Dislike[]>([]);
  const [priceRange, setPriceRange] = useState<PriceRange | null>(null);

  // Results
  const [recommendations, setRecommendations] = useState<FoodItem[]>([]);
  const [fortune, setFortune] = useState<DiningFortune | null>(null);
  const [quote, setQuote] = useState<DiningQuote | null>(null);
  const [featuredIndex, setFeaturedIndex] = useState(0);

  const toggleAllergen = useCallback((a: Allergen) => {
    setAllergens(prev => prev.includes(a) ? prev.filter(x => x !== a) : [...prev, a]);
  }, []);

  const toggleDislike = useCallback((d: Dislike) => {
    setDislikes(prev => prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d]);
  }, []);

  const canProceed = useCallback(() => {
    switch (step) {
      case 1: return mealTime !== null;
      case 2: return mood !== null;
      case 3: return true; // dietType has default
      case 4: return true; // allergens optional
      case 5: return priceRange !== null;
      case 6: return true; // dislikes optional
      default: return true;
    }
  }, [step, mealTime, mood, priceRange]);

  const handleGenerate = useCallback(() => {
    const prefs: UserPreferences = { mealTime, mood, dietType, allergens, dislikes, priceRange };
    const recs = getRecommendations(prefs);
    const fort = getDiningFortune(mood);
    const q = getDiningQuote(mood);

    setRecommendations(recs);
    setFortune(fort);
    setQuote(q);
    setFeaturedIndex(0);
    setShowResult(true);
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 4000);
  }, [mealTime, mood, dietType, allergens, dislikes, priceRange]);

  const handleReset = useCallback(() => {
    setStep(0);
    setShowResult(false);
    setMealTime(null);
    setMood(null);
    setDietType('none');
    setAllergens([]);
    setDislikes([]);
    setPriceRange(null);
    setRecommendations([]);
    setFortune(null);
    setQuote(null);
  }, []);

  const handleNext = useCallback(() => {
    if (step < TOTAL_STEPS) {
      setStep(s => s + 1);
    } else {
      handleGenerate();
    }
  }, [step, handleGenerate]);

  const handleBack = useCallback(() => {
    if (step > 1) setStep(s => s - 1);
    else setStep(0);
  }, [step]);

  // ===== Landing Page =====
  if (step === 0 && !showResult) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <FloatingFoods />
        {/* Hero Section */}
        <div className="relative z-10 min-h-screen flex flex-col">
          {/* Hero Image */}
          <div className="relative h-72 md:h-96 overflow-hidden">
            <img
              src="https://d2xsxph8kpxj0f.cloudfront.net/310519663755826803/c8esMVxqcBxTEi7HA8b45M/hero-banner-2tQGqhoCqjb3xUrMXrR5Uv.webp"
              alt="可爱食物乐园"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-orange-50/90" />
            {/* Title overlay */}
            <div className="absolute bottom-6 left-0 right-0 text-center">
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.6 }}
                className="font-kawaii text-4xl md:text-5xl text-gray-800 drop-shadow-lg"
              >
                心情决定吃什么 🍜
              </motion.h1>
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 bg-gradient-to-b from-orange-50 to-yellow-50">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.6 }}
              className="text-center max-w-lg"
            >
              <p className="text-gray-600 text-lg font-nunito mb-2">
                不知道今天吃什么？
              </p>
              <p className="text-gray-500 text-base font-nunito mb-8">
                告诉我你的心情和喜好，我来帮你决定！还有专属干饭运势和干饭语录等你来领取 ✨
              </p>

              {/* Feature Pills */}
              <div className="flex flex-wrap justify-center gap-2 mb-8">
                {['🕐 用餐时段', '😊 心情感知', '🥗 饮食偏好', '⚠️ 过敏原筛查', '💰 价格范围', '🚫 不接受食物', '🌟 干饭运势'].map((f, i) => (
                  <motion.span
                    key={f}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.5 + i * 0.08 }}
                    className="px-3 py-1.5 bg-white rounded-full text-sm font-nunito text-gray-600 shadow-sm border border-orange-100"
                  >
                    {f}
                  </motion.span>
                ))}
              </div>

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setStep(1)}
                className="animate-pulse-glow px-10 py-4 bg-gradient-to-r from-orange-400 to-red-400 text-white rounded-full font-kawaii text-xl shadow-xl shadow-orange-200 hover:shadow-orange-300 transition-all duration-200"
              >
                开始决定吃什么！🎯
              </motion.button>

              <p className="text-gray-400 text-sm mt-4 font-nunito">只需 2 分钟，找到今天最适合你的美食</p>
            </motion.div>
          </div>
        </div>
      </div>
    );
  }

  // ===== Result Page =====
  if (showResult) {
    const featured = recommendations[featuredIndex];
    return (
      <div className="min-h-screen relative overflow-hidden">
        {showConfetti && <ConfettiEffect />}
        <FloatingFoods />

        {/* Result Header */}
        <div className="relative z-10">
          <div className="relative h-48 overflow-hidden">
            <img
              src="https://d2xsxph8kpxj0f.cloudfront.net/310519663755826803/c8esMVxqcBxTEi7HA8b45M/result-bg-U5ncYQyBv3W5tYPTUCvtwm.webp"
              alt="推荐结果"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/20 to-orange-50/95" />
            <div className="absolute inset-0 flex items-center justify-center">
              <motion.h1
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="font-kawaii text-3xl md:text-4xl text-white drop-shadow-xl"
              >
                🎉 今天就吃这个！
              </motion.h1>
            </div>
          </div>

          <div className="bg-gradient-to-b from-orange-50 to-yellow-50 min-h-screen px-4 py-6">
            <div className="max-w-2xl mx-auto space-y-6">

              {/* Fortune Card */}
              {fortune && (
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="kawaii-card p-6"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0">
                      <FortuneBadge level={fortune.level} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-2xl">{fortune.emoji}</span>
                        <h2 className="font-kawaii text-xl text-gray-800">今日干饭运势</h2>
                      </div>
                      <h3 className="font-kawaii text-lg text-orange-500 mb-2">{fortune.title}</h3>
                      <p className="text-gray-600 text-sm font-nunito leading-relaxed">{fortune.description}</p>
                      <div className="flex flex-wrap gap-3 mt-3">
                        <span className="text-xs bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full font-nunito">
                          🍀 幸运食物：{fortune.luckyFood}
                        </span>
                        <span className="text-xs bg-pink-100 text-pink-700 px-3 py-1 rounded-full font-nunito">
                          🎨 幸运色：{fortune.luckyColor}
                        </span>
                        <span className="text-xs bg-blue-100 text-blue-700 px-3 py-1 rounded-full font-nunito">
                          🔢 幸运数：{fortune.luckyNumber}
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Quote Card */}
              {quote && (
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="kawaii-card p-6 bg-gradient-to-br from-orange-50 to-yellow-50"
                >
                  <div className="flex items-start gap-3">
                    <span className="text-3xl flex-shrink-0">💬</span>
                    <div>
                      <p className="font-handwrite text-xl text-gray-700 leading-relaxed mb-2">
                        "{quote.text}"
                      </p>
                      <p className="text-sm text-gray-400 font-nunito">—— {quote.author}</p>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Recommendations */}
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                <h2 className="font-kawaii text-2xl text-gray-800 mb-4 flex items-center gap-2">
                  <span>🍽️</span> 为你推荐的美食
                </h2>

                {recommendations.length === 0 ? (
                  <div className="kawaii-card p-8 text-center">
                    <div className="text-5xl mb-4">😅</div>
                    <p className="font-kawaii text-lg text-gray-600">哎呀，根据你的条件没找到合适的菜...</p>
                    <p className="text-sm text-gray-400 mt-2 font-nunito">试试放宽一些限制条件吧！</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Featured Card */}
                    {featured && (
                      <motion.div
                        key={featured.id}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="kawaii-card p-6 border-2 border-orange-200 bg-gradient-to-br from-orange-50 to-yellow-50"
                      >
                        <div className="flex items-start gap-4">
                          <div className="text-6xl flex-shrink-0">{featured.emoji}</div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-kawaii text-2xl text-gray-800">{featured.name}</h3>
                              <span className="text-xs bg-orange-500 text-white px-2 py-0.5 rounded-full font-nunito">推荐 #1</span>
                            </div>
                            <p className="text-gray-600 text-sm font-nunito leading-relaxed mb-3">{featured.description}</p>
                            <div className="flex flex-wrap gap-2">
                              <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-nunito">
                                📍 {featured.origin}
                              </span>
                              <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-nunito">
                                ⏱️ {featured.cookingTime}
                              </span>
                              <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full font-nunito">
                                🔥 {featured.calories}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {featured.tags.map(tag => (
                                <span key={tag} className="text-xs bg-orange-100 text-orange-600 px-2 py-0.5 rounded-full font-nunito">
                                  #{tag}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {/* Other Recommendations */}
                    {recommendations.length > 1 && (
                      <div>
                        <p className="text-sm text-gray-500 font-nunito mb-3">其他推荐：</p>
                        <div className="grid grid-cols-2 gap-3">
                          {recommendations.slice(1).map((food, i) => (
                            <motion.div
                              key={food.id}
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: 0.1 * (i + 1) }}
                              onClick={() => setFeaturedIndex(i + 1)}
                              className="kawaii-card p-4 cursor-pointer hover:border-orange-200 border-2 border-transparent"
                            >
                              <div className="text-3xl text-center mb-2">{food.emoji}</div>
                              <div className="font-kawaii text-sm text-center text-gray-700">{food.name}</div>
                              <div className="text-xs text-center text-gray-400 mt-1 font-nunito">{food.origin}</div>
                            </motion.div>
                          ))}
                        </div>
                        <p className="text-xs text-gray-400 text-center mt-2 font-nunito">点击查看详情</p>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>

              {/* Action Buttons */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="flex flex-col sm:flex-row gap-3 pb-8"
              >
                <button
                  onClick={() => {
                    const prefs: UserPreferences = { mealTime, mood, dietType, allergens, dislikes, priceRange };
                    const recs = getRecommendations(prefs);
                    const fort = getDiningFortune(mood);
                    const q = getDiningQuote(mood);
                    setRecommendations(recs);
                    setFortune(fort);
                    setQuote(q);
                    setFeaturedIndex(0);
                    setShowConfetti(true);
                    setTimeout(() => setShowConfetti(false), 4000);
                  }}
                  className="flex-1 py-3 bg-gradient-to-r from-orange-400 to-red-400 text-white rounded-full font-kawaii text-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105 active:scale-95"
                >
                  🎲 换一批推荐
                </button>
                <button
                  onClick={handleReset}
                  className="flex-1 py-3 bg-white text-gray-600 rounded-full font-kawaii text-lg border-2 border-gray-200 hover:border-orange-300 transition-all duration-200 hover:scale-105 active:scale-95"
                >
                  🔄 重新选择
                </button>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ===== Step Pages =====
  const stepTitles = [
    '', // 0 = landing
    '你现在想吃哪顿？',
    '你现在的心情如何？',
    '有特殊饮食要求吗？',
    '有食物过敏吗？',
    '你的预算大概是？',
    '有不接受的食材吗？',
    '一切准备就绪！',
  ];

  const stepEmojis = ['', '🕐', '😊', '🥗', '⚠️', '💰', '🚫', '✨'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-yellow-50 to-pink-50 relative overflow-hidden">
      <FloatingFoods />

      {/* Background Pattern */}
      <div
        className="fixed inset-0 opacity-5 pointer-events-none z-0"
        style={{
          backgroundImage: `url(https://d2xsxph8kpxj0f.cloudfront.net/310519663755826803/c8esMVxqcBxTEi7HA8b45M/food-pattern-4yDJVaGjfFMHV66Nms624c.webp)`,
          backgroundSize: '300px',
        }}
      />

      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Header */}
        <header className="pt-6 pb-4 px-4">
          <div className="max-w-lg mx-auto">
            <div className="flex items-center justify-between mb-4">
              <button
                onClick={handleBack}
                className="flex items-center gap-1 text-gray-400 hover:text-orange-500 transition-colors font-nunito text-sm"
              >
                ← 返回
              </button>
              <h1 className="font-kawaii text-xl text-gray-700">心情决定吃什么 🍜</h1>
              <div className="w-12" />
            </div>
            <ProgressBar current={step} total={TOTAL_STEPS} />
          </div>
        </header>

        {/* Step Content */}
        <main className="flex-1 flex items-start justify-center px-4 py-6">
          <div className="w-full max-w-lg">
            <StepWrapper stepKey={`step-${step}`}>
              {/* Step Title */}
              <div className="text-center mb-6">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                  className="text-5xl mb-3"
                >
                  {stepEmojis[step]}
                </motion.div>
                <h2 className="font-kawaii text-2xl md:text-3xl text-gray-800">{stepTitles[step]}</h2>
              </div>

              {/* Step 1: Meal Time */}
              {step === 1 && (
                <div className="grid grid-cols-2 gap-3">
                  {MEAL_TIME_OPTIONS.map(opt => (
                    <OptionCard
                      key={opt.value}
                      emoji={opt.emoji}
                      label={opt.label}
                      desc={opt.desc}
                      selected={mealTime === opt.value}
                      onClick={() => setMealTime(opt.value)}
                    />
                  ))}
                </div>
              )}

              {/* Step 2: Mood */}
              {step === 2 && (
                <div className="grid grid-cols-2 gap-3">
                  {MOOD_OPTIONS.map(opt => (
                    <OptionCard
                      key={opt.value}
                      emoji={opt.emoji}
                      label={opt.label}
                      desc={opt.desc}
                      selected={mood === opt.value}
                      onClick={() => setMood(opt.value)}
                      color={opt.color}
                    />
                  ))}
                </div>
              )}

              {/* Step 3: Diet Type */}
              {step === 3 && (
                <div className="grid grid-cols-2 gap-3">
                  {DIET_TYPE_OPTIONS.map(opt => (
                    <OptionCard
                      key={opt.value}
                      emoji={opt.emoji}
                      label={opt.label}
                      desc={opt.desc}
                      selected={dietType === opt.value}
                      onClick={() => setDietType(opt.value)}
                    />
                  ))}
                </div>
              )}

              {/* Step 4: Allergens */}
              {step === 4 && (
                <div>
                  <p className="text-center text-gray-500 font-nunito text-sm mb-4">
                    选择你的过敏原（可多选，没有则跳过）
                  </p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {ALLERGEN_OPTIONS.map(opt => (
                      <TagOption
                        key={opt.value}
                        emoji={opt.emoji}
                        label={opt.label}
                        selected={allergens.includes(opt.value)}
                        onClick={() => toggleAllergen(opt.value)}
                      />
                    ))}
                  </div>
                  {allergens.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-4 p-3 bg-orange-50 rounded-2xl text-center"
                    >
                      <p className="text-sm text-orange-600 font-nunito">
                        ✅ 已选择 {allergens.length} 项过敏原，将自动过滤相关食物
                      </p>
                    </motion.div>
                  )}
                </div>
              )}

              {/* Step 5: Price Range */}
              {step === 5 && (
                <div className="grid grid-cols-1 gap-3">
                  {PRICE_OPTIONS.map(opt => (
                    <motion.div
                      key={opt.value}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setPriceRange(opt.value)}
                      className={`option-card flex items-center gap-4 ${priceRange === opt.value ? 'selected' : ''}`}
                    >
                      <span className="text-3xl">{opt.emoji}</span>
                      <div>
                        <div className="font-kawaii text-lg text-gray-800">{opt.label}</div>
                        <div className="text-sm text-gray-400 font-nunito">{opt.desc}</div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}

              {/* Step 6: Dislikes */}
              {step === 6 && (
                <div>
                  <p className="text-center text-gray-500 font-nunito text-sm mb-4">
                    选择你不接受的食材（可多选，没有则跳过）
                  </p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {DISLIKE_OPTIONS.map(opt => (
                      <TagOption
                        key={opt.value}
                        emoji={opt.emoji}
                        label={opt.label}
                        selected={dislikes.includes(opt.value)}
                        onClick={() => toggleDislike(opt.value)}
                      />
                    ))}
                  </div>
                  {dislikes.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-4 p-3 bg-red-50 rounded-2xl text-center"
                    >
                      <p className="text-sm text-red-500 font-nunito">
                        🚫 已排除 {dislikes.length} 种不接受食材
                      </p>
                    </motion.div>
                  )}
                </div>
              )}

              {/* Step 7: Confirm */}
              {step === 7 && (
                <div className="space-y-4">
                  <div className="kawaii-card p-5">
                    <h3 className="font-kawaii text-lg text-gray-700 mb-3">📋 你的选择摘要</h3>
                    <div className="space-y-2">
                      {[
                        { label: '用餐时段', value: MEAL_TIME_OPTIONS.find(o => o.value === mealTime)?.label, emoji: '🕐' },
                        { label: '当前心情', value: MOOD_OPTIONS.find(o => o.value === mood)?.label, emoji: '😊' },
                        { label: '饮食类型', value: DIET_TYPE_OPTIONS.find(o => o.value === dietType)?.label, emoji: '🥗' },
                        { label: '过敏原', value: allergens.length > 0 ? `${allergens.length}项` : '无', emoji: '⚠️' },
                        { label: '预算范围', value: PRICE_OPTIONS.find(o => o.value === priceRange)?.label, emoji: '💰' },
                        { label: '不接受食材', value: dislikes.length > 0 ? `${dislikes.length}种` : '无', emoji: '🚫' },
                      ].map(item => (
                        <div key={item.label} className="flex justify-between items-center py-1.5 border-b border-gray-100 last:border-0">
                          <span className="text-sm text-gray-500 font-nunito">{item.emoji} {item.label}</span>
                          <span className="text-sm font-semibold text-gray-700 font-nunito">{item.value || '未选'}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="text-center">
                    <p className="text-gray-500 font-nunito text-sm">确认无误后，点击下方按钮生成你的专属推荐！</p>
                  </div>
                </div>
              )}
            </StepWrapper>

            {/* Navigation Buttons */}
            <div className="mt-8 flex flex-col gap-3">
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleNext}
                disabled={!canProceed()}
                className={`w-full py-4 rounded-full font-kawaii text-xl shadow-lg transition-all duration-200 ${
                  canProceed()
                    ? 'bg-gradient-to-r from-orange-400 to-red-400 text-white shadow-orange-200 hover:shadow-orange-300'
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                }`}
              >
                {step === 7 ? '🎯 生成我的专属推荐！' : step === 4 || step === 6 ? '跳过 →' : '下一步 →'}
              </motion.button>

              {(step === 4 || step === 6) && (
                <button
                  onClick={handleNext}
                  className="w-full py-3 text-gray-400 font-nunito text-sm hover:text-orange-500 transition-colors"
                >
                  没有需要排除的，直接下一步
                </button>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
