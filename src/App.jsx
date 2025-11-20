import { useState, useEffect } from 'react';
import { Book, Trophy, Users, ChevronRight, RotateCcw, Home } from 'lucide-react';
import { characters, scenes, initialProgress } from './data/gameData';

// 進捗をlocalStorageから読み込み
const loadProgress = () => {
  const saved = localStorage.getItem('aiKingdomProgress');
  return saved ? JSON.parse(saved) : initialProgress;
};

// 進捗をlocalStorageに保存
const saveProgress = (progress) => {
  localStorage.setItem('aiKingdomProgress', JSON.stringify(progress));
};

function App() {
  const [progress, setProgress] = useState(loadProgress);
  const [currentScene, setCurrentScene] = useState(null);
  const [dialogueIndex, setDialogueIndex] = useState(0);
  const [showQuiz, setShowQuiz] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [quizScore, setQuizScore] = useState({ correct: 0, total: 0 });
  const [gameScreen, setGameScreen] = useState('title'); // title, game, companions, results

  // 進捗が変わったら保存
  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  // ゲーム開始
  const startGame = () => {
    const scene = scenes.find(s => s.id === progress.currentScene) || scenes[0];
    setCurrentScene(scene);
    setDialogueIndex(0);
    setShowQuiz(false);
    setGameScreen('game');
  };

  // 最初からやり直し
  const resetGame = () => {
    setProgress(initialProgress);
    setCurrentScene(scenes[0]);
    setDialogueIndex(0);
    setShowQuiz(false);
    setQuizIndex(0);
    setQuizScore({ correct: 0, total: 0 });
    setGameScreen('title');
  };

  // 次の会話へ
  const nextDialogue = () => {
    if (!currentScene) return;

    if (dialogueIndex < currentScene.content.length - 1) {
      setDialogueIndex(dialogueIndex + 1);
    } else if (currentScene.quiz || currentScene.bossQuiz) {
      setShowQuiz(true);
      setQuizIndex(0);
      setQuizScore({ correct: 0, total: 0 });
    } else {
      goToNextScene();
    }
  };

  // 次のシーンへ
  const goToNextScene = () => {
    if (!currentScene) return;

    // 現在のシーンを完了として記録
    const newCompletedScenes = [...progress.completedScenes];
    if (!newCompletedScenes.includes(currentScene.id)) {
      newCompletedScenes.push(currentScene.id);
    }

    // キャラクターを仲間に追加
    const newCompanions = [...progress.companions];
    if (currentScene.character && !newCompanions.includes(currentScene.character)) {
      newCompanions.push(currentScene.character);
    }

    // 進捗更新
    const newProgress = {
      ...progress,
      completedScenes: newCompletedScenes,
      companions: newCompanions,
      currentScene: currentScene.nextScene || currentScene.id + 1
    };

    // エンディングの場合
    if (currentScene.type === 'ending') {
      newProgress.bossDefeated = true;
      if (currentScene.rewards) {
        currentScene.rewards.companions.forEach(c => {
          if (!newProgress.companions.includes(c)) {
            newProgress.companions.push(c);
          }
        });
      }
    }

    setProgress(newProgress);

    // 次のシーンへ
    const nextScene = scenes.find(s => s.id === (currentScene.nextScene || currentScene.id + 1));
    if (nextScene) {
      setCurrentScene(nextScene);
      setDialogueIndex(0);
      setShowQuiz(false);
    } else {
      setGameScreen('results');
    }
  };

  // クイズ回答
  const answerQuiz = (answerIndex) => {
    setSelectedAnswer(answerIndex);
    setShowExplanation(true);

    const quiz = currentScene.bossQuiz || currentScene.quiz;
    const isCorrect = answerIndex === quiz[quizIndex].correct;

    if (isCorrect) {
      setQuizScore(prev => ({ ...prev, correct: prev.correct + 1, total: prev.total + 1 }));
    } else {
      setQuizScore(prev => ({ ...prev, total: prev.total + 1 }));
    }

    // 進捗に記録
    setProgress(prev => ({
      ...prev,
      quizResults: {
        ...prev.quizResults,
        total: prev.quizResults.total + 1,
        correct: prev.quizResults.correct + (isCorrect ? 1 : 0)
      }
    }));
  };

  // 次のクイズへ
  const nextQuizQuestion = () => {
    const quiz = currentScene.bossQuiz || currentScene.quiz;

    if (quizIndex < quiz.length - 1) {
      setQuizIndex(quizIndex + 1);
      setSelectedAnswer(null);
      setShowExplanation(false);
    } else {
      setShowQuiz(false);
      goToNextScene();
    }
  };

  // タイトル画面
  if (gameScreen === 'title') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-dark to-gray-900 text-white p-4">
        <div className="max-w-2xl mx-auto pt-12">
          {/* タイトル */}
          <div className="text-center mb-12 animate-fade-in">
            <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              AIキーワード王国物語
            </h1>
            <p className="text-xl text-gray-300">〜 序章 〜</p>
            <p className="text-sm text-gray-400 mt-2">G検定学習用RPGゲーム</p>
          </div>

          {/* メニュー */}
          <div className="space-y-4 animate-slide-up">
            <button onClick={startGame} className="rpg-button w-full text-lg">
              {progress.currentScene > 1 ? '続きから始める' : '冒険を始める'}
            </button>

            {progress.currentScene > 1 && (
              <button onClick={resetGame} className="rpg-button-secondary w-full">
                最初からやり直す
              </button>
            )}

            <button
              onClick={() => setGameScreen('companions')}
              className="w-full p-4 bg-darkLight border border-gray-600 rounded-lg hover:border-primary transition-colors"
            >
              <Users className="inline-block mr-2" size={20} />
              仲間一覧 ({progress.companions.length}/4)
            </button>
          </div>

          {/* 進捗表示 */}
          {progress.quizResults.total > 0 && (
            <div className="mt-8 rpg-box p-4 animate-fade-in">
              <h3 className="font-bold mb-2 flex items-center">
                <Trophy className="mr-2 text-yellow-400" size={20} />
                これまでの成績
              </h3>
              <p className="text-gray-300">
                正解率: {Math.round((progress.quizResults.correct / progress.quizResults.total) * 100)}%
                ({progress.quizResults.correct}/{progress.quizResults.total})
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 仲間一覧画面
  if (gameScreen === 'companions') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-dark to-gray-900 text-white p-4">
        <div className="max-w-2xl mx-auto pt-8">
          <button
            onClick={() => setGameScreen('title')}
            className="mb-6 flex items-center text-gray-400 hover:text-white"
          >
            <Home className="mr-2" size={20} />
            タイトルに戻る
          </button>

          <h2 className="text-2xl font-bold mb-6 flex items-center">
            <Users className="mr-2 text-primary" />
            仲間一覧
          </h2>

          <div className="grid grid-cols-2 gap-4">
            {Object.values(characters).map(char => {
              const isCompanion = progress.companions.includes(char.id);
              return (
                <div
                  key={char.id}
                  className={`character-card ${isCompanion ? '' : 'opacity-50'}`}
                  style={{ borderColor: isCompanion ? char.color : '#4B5563' }}
                >
                  <div className="text-4xl mb-2">{char.emoji}</div>
                  <h3 className="font-bold" style={{ color: isCompanion ? char.color : '#9CA3AF' }}>
                    {char.name}
                  </h3>
                  <p className="text-xs text-gray-400">{char.title}</p>
                  {isCompanion ? (
                    <p className="text-xs text-gray-300 mt-2">{char.personality}</p>
                  ) : (
                    <p className="text-xs text-gray-500 mt-2">???</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 結果画面
  if (gameScreen === 'results') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-dark to-gray-900 text-white p-4">
        <div className="max-w-2xl mx-auto pt-12 text-center">
          <div className="text-6xl mb-4">🎉</div>
          <h2 className="text-3xl font-bold mb-4 text-primary">序章クリア！</h2>

          <div className="rpg-box p-6 mb-6 text-left">
            <h3 className="font-bold mb-4 text-lg">獲得した報酬</h3>

            <div className="mb-4">
              <p className="text-gray-400 mb-2">仲間になったキャラクター:</p>
              <div className="flex flex-wrap gap-2">
                {progress.companions.map(id => (
                  <span key={id} className="text-2xl">{characters[id]?.emoji}</span>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <p className="text-gray-400 mb-2">クイズ成績:</p>
              <p className="text-xl font-bold text-primary">
                {Math.round((progress.quizResults.correct / progress.quizResults.total) * 100)}%
                正解
              </p>
            </div>
          </div>

          <div className="rpg-box p-6 mb-6 text-left">
            <h3 className="font-bold mb-4 text-lg">次章予告: 機械学習の森</h3>
            <p className="text-gray-300 text-sm mb-4">
              3つの学習方法（教師あり学習、教師なし学習、強化学習）を学びます。
            </p>
            <p className="text-gray-400 text-sm">Coming Soon...</p>
          </div>

          <button onClick={resetGame} className="rpg-button">
            <RotateCcw className="inline-block mr-2" size={20} />
            もう一度プレイする
          </button>
        </div>
      </div>
    );
  }

  // ゲーム画面
  if (!currentScene) return null;

  const currentChar = currentScene.character ? characters[currentScene.character] : null;
  const currentContent = currentScene.content[dialogueIndex];
  const quiz = currentScene.bossQuiz || currentScene.quiz;

  return (
    <div className="min-h-screen bg-gradient-to-b from-dark to-gray-900 text-white p-4">
      <div className="max-w-3xl mx-auto">
        {/* ヘッダー */}
        <div className="flex justify-between items-center mb-4">
          <button
            onClick={() => setGameScreen('title')}
            className="text-gray-400 hover:text-white"
          >
            <Home size={24} />
          </button>
          <div className="text-sm text-gray-400">
            シーン {currentScene.id}/7
          </div>
        </div>

        {/* 進捗バー */}
        <div className="progress-bar mb-6">
          <div
            className="progress-bar-fill"
            style={{ width: `${(currentScene.id / 7) * 100}%` }}
          />
        </div>

        {/* シーンタイトル */}
        <div className="text-center mb-6">
          <h2 className="text-lg font-bold text-primary">{currentScene.title}</h2>
        </div>

        {/* クイズモード */}
        {showQuiz && quiz && (
          <div className="rpg-box p-6 animate-scale-in">
            <div className="mb-4 flex justify-between items-center">
              <span className="text-sm text-gray-400">
                問題 {quizIndex + 1}/{quiz.length}
              </span>
              {currentScene.type === 'boss' && (
                <span className="text-sm px-2 py-1 bg-danger/30 rounded">
                  ボス戦
                </span>
              )}
            </div>

            <h3 className="text-lg font-bold mb-4">{quiz[quizIndex].question}</h3>

            <div className="space-y-3 mb-4">
              {quiz[quizIndex].options.map((option, idx) => {
                let className = 'quiz-option';
                if (showExplanation) {
                  if (idx === quiz[quizIndex].correct) {
                    className += ' quiz-option-correct';
                  } else if (idx === selectedAnswer) {
                    className += ' quiz-option-incorrect';
                  }
                } else if (selectedAnswer === idx) {
                  className += ' quiz-option-selected';
                }

                return (
                  <button
                    key={idx}
                    onClick={() => !showExplanation && answerQuiz(idx)}
                    className={className}
                    disabled={showExplanation}
                  >
                    {option}
                  </button>
                );
              })}
            </div>

            {showExplanation && (
              <div className="learning-point">
                <p className="font-bold mb-2">
                  {selectedAnswer === quiz[quizIndex].correct ? '✅ 正解！' : '❌ 不正解'}
                </p>
                <p className="text-sm text-gray-300">{quiz[quizIndex].explanation}</p>
              </div>
            )}

            {showExplanation && (
              <button onClick={nextQuizQuestion} className="rpg-button w-full mt-4">
                {quizIndex < quiz.length - 1 ? '次の問題へ' : 'クイズ終了'}
                <ChevronRight className="inline-block ml-2" size={20} />
              </button>
            )}

            {/* スコア表示 */}
            <div className="mt-4 text-center text-sm text-gray-400">
              正解: {quizScore.correct}/{quizScore.total}
            </div>
          </div>
        )}

        {/* 会話モード */}
        {!showQuiz && (
          <div className="animate-fade-in">
            {/* キャラクター表示 */}
            {currentChar && currentContent?.type === 'dialogue' && (
              <div className="flex items-center mb-4">
                <div
                  className="w-16 h-16 rounded-full flex items-center justify-center text-3xl mr-4"
                  style={{ backgroundColor: `${currentChar.color}30`, border: `2px solid ${currentChar.color}` }}
                >
                  {currentChar.emoji}
                </div>
                <div>
                  <p className="font-bold" style={{ color: currentChar.color }}>{currentChar.name}</p>
                  <p className="text-xs text-gray-400">{currentChar.title}</p>
                </div>
              </div>
            )}

            {/* ボス戦の特別表示 */}
            {currentScene.type === 'boss' && currentContent?.speaker === 'boss' && (
              <div className="flex items-center mb-4">
                <div className="w-16 h-16 rounded-full flex items-center justify-center text-3xl mr-4 bg-danger/30 border-2 border-danger">
                  ⚔️
                </div>
                <div>
                  <p className="font-bold text-danger">試練の番人</p>
                  <p className="text-xs text-gray-400">最後の関門</p>
                </div>
              </div>
            )}

            {/* コンテンツ表示 */}
            <div className="rpg-box p-6 min-h-[200px]">
              {currentContent?.type === 'narration' && (
                <p className="text-gray-200 leading-relaxed italic">{currentContent.text}</p>
              )}

              {currentContent?.type === 'dialogue' && (
                <p className="text-gray-200 leading-relaxed">「{currentContent.text}」</p>
              )}

              {currentContent?.type === 'learning' && (
                <div className="learning-point">
                  <h4 className="font-bold mb-3 flex items-center">
                    <span className="mr-2">{currentContent.icon}</span>
                    {currentContent.title}
                  </h4>
                  <div className="text-sm text-gray-300 space-y-1">
                    {currentContent.content.map((line, idx) => (
                      <p key={idx} className={line.startsWith('**') ? 'font-bold text-white mt-2' : ''}>
                        {line.replace(/\*\*/g, '')}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 次へボタン */}
            <button onClick={nextDialogue} className="rpg-button w-full mt-4">
              {dialogueIndex < currentScene.content.length - 1 ? (
                <>次へ <ChevronRight className="inline-block ml-2" size={20} /></>
              ) : currentScene.quiz || currentScene.bossQuiz ? (
                <>クイズに挑戦 <Book className="inline-block ml-2" size={20} /></>
              ) : currentScene.type === 'ending' ? (
                <>序章を終える <Trophy className="inline-block ml-2" size={20} /></>
              ) : (
                <>次のシーンへ <ChevronRight className="inline-block ml-2" size={20} /></>
              )}
            </button>

            {/* 進捗インジケーター */}
            <div className="flex justify-center mt-4 gap-1">
              {currentScene.content.map((_, idx) => (
                <div
                  key={idx}
                  className={`w-2 h-2 rounded-full ${idx <= dialogueIndex ? 'bg-primary' : 'bg-gray-600'}`}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
