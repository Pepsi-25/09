import React, { useState, useEffect } from 'react';
import { Trophy, Clock, RefreshCw, Star, Users, Play, Copy, Check } from 'lucide-react';

const AutobusCompleteGame = () => {
  const [gameMode, setGameMode] = useState(null); // 'solo' or 'online'
  const [roomCode, setRoomCode] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [isHost, setIsHost] = useState(false);
  const [players, setPlayers] = useState([]);
  const [currentLetter, setCurrentLetter] = useState('');
  const [timeLeft, setTimeLeft] = useState(60);
  const [isPlaying, setIsPlaying] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [myScore, setMyScore] = useState(0);
  const [copied, setCopied] = useState(false);
  
  const [answers, setAnswers] = useState({
    boy: '',
    girl: '',
    animal: '',
    plant: '',
    thing: '',
    country: '',
    food: '',
    profession: ''
  });

  const categories = [
    { key: 'boy', label: 'اسم ولد', placeholder: 'مثال: أحمد', emoji: '👦' },
    { key: 'girl', label: 'اسم بنت', placeholder: 'مثال: فاطمة', emoji: '👧' },
    { key: 'animal', label: 'حيوان', placeholder: 'مثال: أسد', emoji: '🦁' },
    { key: 'plant', label: 'نبات', placeholder: 'مثال: تفاح', emoji: '🌱' },
    { key: 'thing', label: 'جماد', placeholder: 'مثال: باب', emoji: '📦' },
    { key: 'country', label: 'بلد', placeholder: 'مثال: مصر', emoji: '🌍' },
    { key: 'food', label: 'طعام', placeholder: 'مثال: أرز', emoji: '🍽️' },
    { key: 'profession', label: 'مهنة', placeholder: 'مثال: طبيب', emoji: '👨‍💼' }
  ];

  const arabicLetters = [
    'ا', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز', 'س', 'ش',
    'ص', 'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ك', 'ل', 'م', 'ن', 'ه', 'و', 'ي'
  ];

  const generateRoomCode = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  };

  const getRandomLetter = () => {
    return arabicLetters[Math.floor(Math.random() * arabicLetters.length)];
  };

  // Load and save game data
  useEffect(() => {
    loadGameData();
  }, [roomCode]);

  const loadGameData = async () => {
    if (!roomCode) return;
    
    try {
      const gameData = await window.storage.get(`game:${roomCode}`, true);
      if (gameData) {
        const data = JSON.parse(gameData.value);
        setPlayers(data.players || []);
        setCurrentLetter(data.currentLetter || '');
        setIsPlaying(data.isPlaying || false);
        setTimeLeft(data.timeLeft || 60);
      }
    } catch (error) {
      console.log('No existing game data');
    }
  };

  const saveGameData = async (data) => {
    if (!roomCode) return;
    
    try {
      await window.storage.set(`game:${roomCode}`, JSON.stringify(data), true);
    } catch (error) {
      console.error('Error saving game data:', error);
    }
  };

  const createRoom = () => {
    if (!playerName.trim()) {
      alert('من فضلك أدخل اسمك');
      return;
    }
    
    const code = generateRoomCode();
    setRoomCode(code);
    setIsHost(true);
    setGameMode('online');
    
    const newPlayer = {
      name: playerName,
      score: 0,
      id: Date.now().toString(),
      isHost: true
    };
    
    setPlayers([newPlayer]);
    
    saveGameData({
      players: [newPlayer],
      currentLetter: '',
      isPlaying: false,
      timeLeft: 60,
      hostId: newPlayer.id
    });
  };

  const joinRoom = async () => {
    if (!playerName.trim() || !roomCode.trim()) {
      alert('من فضلك أدخل اسمك وكود الغرفة');
      return;
    }
    
    try {
      const gameData = await window.storage.get(`game:${roomCode}`, true);
      
      if (!gameData) {
        alert('الغرفة غير موجودة');
        return;
      }
      
      const data = JSON.parse(gameData.value);
      const newPlayer = {
        name: playerName,
        score: 0,
        id: Date.now().toString(),
        isHost: false
      };
      
      const updatedPlayers = [...data.players, newPlayer];
      setPlayers(updatedPlayers);
      setGameMode('online');
      
      await saveGameData({
        ...data,
        players: updatedPlayers
      });
      
      // Start polling for updates
      startPolling();
    } catch (error) {
      alert('حدث خطأ في الانضمام للغرفة');
      console.error(error);
    }
  };

  const startPolling = () => {
    const interval = setInterval(async () => {
      await loadGameData();
    }, 2000);
    
    return () => clearInterval(interval);
  };

  const startOnlineGame = async () => {
    if (!isHost) return;
    
    const letter = getRandomLetter();
    setCurrentLetter(letter);
    setTimeLeft(60);
    setIsPlaying(true);
    setGameOver(false);
    
    await saveGameData({
      players,
      currentLetter: letter,
      isPlaying: true,
      timeLeft: 60,
      gameStartTime: Date.now()
    });
  };

  const startSoloGame = () => {
    setGameMode('solo');
    setCurrentLetter(getRandomLetter());
    setTimeLeft(60);
    setIsPlaying(true);
    setGameOver(false);
    setMyScore(0);
    setAnswers({
      boy: '',
      girl: '',
      animal: '',
      plant: '',
      thing: '',
      country: '',
      food: '',
      profession: ''
    });
  };

  useEffect(() => {
    let timer;
    if (isPlaying && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isPlaying) {
      endGame();
    }
    return () => clearInterval(timer);
  }, [isPlaying, timeLeft]);

  const handleInputChange = (category, value) => {
    setAnswers(prev => ({
      ...prev,
      [category]: value
    }));
  };

  const normalizeArabicChar = (char) => {
    const alefVariants = ['أ', 'إ', 'آ', 'ا'];
    if (alefVariants.includes(char)) return 'ا';
    return char;
  };

  const checkAnswer = (text) => {
    if (!text || !text.trim()) return false;
    const firstChar = text.trim()[0];
    return normalizeArabicChar(firstChar) === normalizeArabicChar(currentLetter);
  };

  const endGame = async () => {
    setIsPlaying(false);
    setGameOver(true);
    
    let score = 0;
    let correctAnswers = 0;
    
    Object.values(answers).forEach(answer => {
      if (answer.trim() && checkAnswer(answer)) {
        score += 10;
        correctAnswers++;
      }
    });

    if (correctAnswers === Object.keys(answers).length) {
      score += 20;
    }

    if (timeLeft > 0) {
      score += Math.floor(timeLeft / 10);
    }

    setMyScore(score);

    if (gameMode === 'online') {
      const updatedPlayers = players.map(p => 
        p.name === playerName ? { ...p, score: p.score + score } : p
      );
      setPlayers(updatedPlayers);
      
      await saveGameData({
        players: updatedPlayers,
        currentLetter,
        isPlaying: false,
        timeLeft: 0
      });
    }
  };

  const copyRoomCode = () => {
    navigator.clipboard.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getCompletionPercentage = () => {
    const filled = Object.values(answers).filter(a => a.trim()).length;
    return Math.round((filled / Object.keys(answers).length) * 100);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 p-4" dir="rtl">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="text-center mb-6 mt-4">
          <h1 className="text-5xl md:text-6xl font-bold text-white mb-3 drop-shadow-2xl">
            🚌 أتوبيس كومبليت 🚌
          </h1>
          <p className="text-xl text-white/95 font-semibold">
            العب بمفردك أو مع أصدقائك أونلاين!
          </p>
        </div>

        {/* Mode Selection Screen */}
        {!gameMode && !isPlaying && (
          <div className="bg-white rounded-3xl shadow-2xl p-8 md:p-12">
            <div className="text-center mb-8">
              <div className="text-6xl mb-4">🎮</div>
              <h2 className="text-3xl font-bold text-gray-800 mb-3">
                اختر طريقة اللعب
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <button
                onClick={startSoloGame}
                className="bg-gradient-to-br from-blue-400 to-indigo-500 text-white p-10 rounded-2xl hover:scale-105 transform transition shadow-xl"
              >
                <div className="text-5xl mb-3">🎯</div>
                <h3 className="text-2xl font-bold mb-2">لعب فردي</h3>
                <p className="text-white/90">العب بمفردك وتحدى نفسك</p>
              </button>

              <div
                className="bg-gradient-to-br from-green-400 to-emerald-500 text-white p-10 rounded-2xl cursor-pointer hover:scale-105 transform transition shadow-xl"
                onClick={() => setGameMode('setup')}
              >
                <div className="text-5xl mb-3">👥</div>
                <h3 className="text-2xl font-bold mb-2">لعب أونلاين</h3>
                <p className="text-white/90">العب مع أصدقائك</p>
              </div>
            </div>
          </div>
        )}

        {/* Online Setup Screen */}
        {gameMode === 'setup' && !isPlaying && (
          <div className="bg-white rounded-3xl shadow-2xl p-8 md:p-12">
            <div className="text-center mb-8">
              <div className="text-6xl mb-4">🌐</div>
              <h2 className="text-3xl font-bold text-gray-800 mb-3">
                اللعب الجماعي أونلاين
              </h2>
            </div>

            <div className="max-w-md mx-auto space-y-6">
              <div>
                <label className="block text-lg font-bold text-gray-700 mb-2">
                  اسمك:
                </label>
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="أدخل اسمك"
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-purple-500 focus:outline-none text-lg"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  onClick={createRoom}
                  className="bg-gradient-to-r from-green-500 to-emerald-600 text-white px-6 py-4 rounded-xl text-lg font-bold hover:scale-105 transform transition shadow-lg"
                >
                  إنشاء غرفة جديدة
                </button>

                <button
                  onClick={() => setGameMode('join')}
                  className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-6 py-4 rounded-xl text-lg font-bold hover:scale-105 transform transition shadow-lg"
                >
                  الانضمام لغرفة
                </button>
              </div>

              <button
                onClick={() => setGameMode(null)}
                className="w-full bg-gray-300 text-gray-700 px-6 py-3 rounded-xl text-lg font-bold hover:bg-gray-400 transition"
              >
                رجوع
              </button>
            </div>
          </div>
        )}

        {/* Join Room Screen */}
        {gameMode === 'join' && !roomCode && (
          <div className="bg-white rounded-3xl shadow-2xl p-8 md:p-12">
            <div className="text-center mb-8">
              <div className="text-6xl mb-4">🔑</div>
              <h2 className="text-3xl font-bold text-gray-800 mb-3">
                الانضمام لغرفة
              </h2>
            </div>

            <div className="max-w-md mx-auto space-y-6">
              <div>
                <label className="block text-lg font-bold text-gray-700 mb-2">
                  كود الغرفة:
                </label>
                <input
                  type="text"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  placeholder="أدخل كود الغرفة"
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-purple-500 focus:outline-none text-lg text-center font-bold"
                  maxLength={6}
                />
              </div>

              <button
                onClick={joinRoom}
                className="w-full bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-6 py-4 rounded-xl text-lg font-bold hover:scale-105 transform transition shadow-lg"
              >
                انضم الآن
              </button>

              <button
                onClick={() => setGameMode('setup')}
                className="w-full bg-gray-300 text-gray-700 px-6 py-3 rounded-xl text-lg font-bold hover:bg-gray-400 transition"
              >
                رجوع
              </button>
            </div>
          </div>
        )}

        {/* Waiting Room */}
        {gameMode === 'online' && !isPlaying && !gameOver && roomCode && (
          <div className="bg-white rounded-3xl shadow-2xl p-8 md:p-12">
            <div className="text-center mb-8">
              <div className="text-6xl mb-4">🎪</div>
              <h2 className="text-3xl font-bold text-gray-800 mb-3">
                غرفة اللعب
              </h2>
              <div className="bg-gradient-to-r from-purple-100 to-pink-100 rounded-xl p-4 inline-flex items-center gap-3">
                <span className="text-2xl font-bold text-purple-600">
                  كود الغرفة: {roomCode}
                </span>
                <button
                  onClick={copyRoomCode}
                  className="bg-white p-2 rounded-lg hover:bg-gray-100 transition"
                >
                  {copied ? <Check size={20} className="text-green-500" /> : <Copy size={20} />}
                </button>
              </div>
            </div>

            <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl p-6 mb-8">
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Users size={24} />
                اللاعبون ({players.length}):
              </h3>
              <div className="space-y-3">
                {players.map((player, index) => (
                  <div key={player.id} className="bg-white rounded-xl p-4 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <div className="text-2xl">
                        {index === 0 ? '👑' : '👤'}
                      </div>
                      <div>
                        <p className="font-bold text-gray-800">{player.name}</p>
                        {player.isHost && <p className="text-sm text-purple-600">المضيف</p>}
                      </div>
                    </div>
                    <div className="text-xl font-bold text-blue-600">
                      {player.score} نقطة
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {isHost ? (
              <button
                onClick={startOnlineGame}
                className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white px-8 py-4 rounded-xl text-xl font-bold hover:scale-105 transform transition shadow-lg flex items-center justify-center gap-3"
              >
                <Play size={28} />
                ابدأ اللعبة
              </button>
            ) : (
              <div className="text-center text-xl text-gray-600">
                ⏳ في انتظار بدء المضيف للعبة...
              </div>
            )}

            <button
              onClick={() => {
                setGameMode(null);
                setRoomCode('');
                setPlayers([]);
              }}
              className="w-full mt-4 bg-gray-300 text-gray-700 px-6 py-3 rounded-xl text-lg font-bold hover:bg-gray-400 transition"
            >
              مغادرة الغرفة
            </button>
          </div>
        )}

        {/* Game Playing Screen */}
        {isPlaying && (
          <div className="space-y-5">
            {/* Status Bar */}
            <div className="bg-white rounded-2xl shadow-xl p-4 md:p-6">
              <div className="flex justify-between items-center flex-wrap gap-4">
                <div className="flex items-center gap-3">
                  <Clock className={timeLeft <= 20 ? 'text-red-500' : 'text-blue-500'} size={32} />
                  <div>
                    <p className="text-sm text-gray-600">الوقت</p>
                    <p className={`text-3xl font-bold ${timeLeft <= 20 ? 'text-red-500 animate-pulse' : 'text-blue-600'}`}>
                      {timeLeft}
                    </p>
                  </div>
                </div>
                
                <div className="text-center">
                  <p className="text-sm text-gray-600 mb-2">الحرف</p>
                  <div className="bg-gradient-to-r from-yellow-400 to-orange-500 text-white w-20 h-20 md:w-24 md:h-24 rounded-2xl flex items-center justify-center text-5xl md:text-6xl font-bold shadow-lg">
                    {currentLetter}
                  </div>
                </div>

                {gameMode === 'online' && (
                  <div className="text-center">
                    <p className="text-sm text-gray-600 mb-2">اللاعبون</p>
                    <div className="text-2xl font-bold text-purple-600">
                      {players.length} 👥
                    </div>
                  </div>
                )}

                <div className="text-center">
                  <p className="text-sm text-gray-600 mb-2">التقدم</p>
                  <div className="text-3xl font-bold text-green-600">
                    {getCompletionPercentage()}%
                  </div>
                </div>

                <button
                  onClick={endGame}
                  className="bg-gradient-to-r from-green-500 to-emerald-600 text-white px-6 py-3 rounded-xl font-bold hover:scale-105 transform transition shadow-lg"
                >
                  إنهاء
                </button>
              </div>
            </div>

            {/* Input Fields */}
            <div className="bg-white rounded-2xl shadow-xl p-6 md:p-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {categories.map(({ key, label, placeholder, emoji }) => (
                  <div key={key} className="space-y-2">
                    <label className="block text-lg font-bold text-gray-700 flex items-center gap-2">
                      <span className="text-2xl">{emoji}</span>
                      {label}
                    </label>
                    <input
                      type="text"
                      value={answers[key]}
                      onChange={(e) => handleInputChange(key, e.target.value)}
                      placeholder={placeholder}
                      className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none text-lg transition ${
                        answers[key] && checkAnswer(answers[key])
                          ? 'border-green-500 bg-green-50'
                          : 'border-gray-300 focus:border-purple-500'
                      }`}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Game Over Screen */}
        {gameOver && (
          <div className="bg-white rounded-3xl shadow-2xl p-8 md:p-12">
            <div className="text-center mb-6">
              <div className="text-7xl mb-4">
                {myScore >= 80 ? '🏆' : myScore >= 60 ? '🎉' : myScore >= 40 ? '👏' : '😊'}
              </div>
              <h2 className="text-4xl font-bold text-gray-800 mb-2">انتهت الجولة!</h2>
            </div>
            
            <div className="bg-gradient-to-r from-yellow-400 to-orange-500 rounded-2xl p-8 mb-6 text-center">
              <p className="text-white text-xl mb-2">نقاطك في هذه الجولة</p>
              <p className="text-white text-7xl font-bold">{myScore}</p>
            </div>

            {gameMode === 'online' && (
              <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl p-6 mb-6">
                <h3 className="text-2xl font-bold text-gray-800 mb-4 text-center">
                  🏆 ترتيب اللاعبين
                </h3>
                <div className="space-y-3">
                  {players.sort((a, b) => b.score - a.score).map((player, index) => (
                    <div key={player.id} className={`rounded-xl p-4 flex justify-between items-center ${
                      index === 0 ? 'bg-gradient-to-r from-yellow-100 to-orange-100' :
                      index === 1 ? 'bg-gradient-to-r from-gray-100 to-gray-200' :
                      index === 2 ? 'bg-gradient-to-r from-orange-100 to-yellow-100' :
                      'bg-white'
                    }`}>
                      <div className="flex items-center gap-3">
                        <div className="text-2xl">
                          {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`}
                        </div>
                        <p className="font-bold text-gray-800">{player.name}</p>
                      </div>
                      <div className="text-2xl font-bold text-blue-600">
                        {player.score}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Review Answers */}
            <div className="bg-gray-50 rounded-2xl p-6 mb-6">
              <h3 className="text-xl font-bold text-gray-800 mb-4 text-center">
                📋 مراجعة إجاباتك
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {categories.map(({ key, label, emoji }) => {
                  const isCorrect = answers[key] && checkAnswer(answers[key]);
                  return (
                    <div key={key} className={`flex items-center justify-between p-3 rounded-lg ${
                      isCorrect ? 'bg-green-100' : answers[key] ? 'bg-red-100' : 'bg-gray-100'
                    }`}>
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{emoji}</span>
                        <span className="font-bold text-gray-700">{label}:</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-lg">
                          {answers[key] || <span className="text-gray-400 text-sm">لم تجب</span>}
                        </span>
                        <span className="text-xl">
                          {isCorrect ? '✅' : answers[key] ? '❌' : '⚪'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-4 justify-center flex-wrap">
              {gameMode === 'online' && isHost && (
                <button
                  onClick={() => {
                    setGameOver(false);
                    setAnswers({
                      boy: '',
                      girl: '',
                      animal: '',
                      plant: '',
                      thing: '',
                      country: '',
                      food: '',
                      profession: ''
                    });
                    startOnlineGame();
                  }}
                  className="bg-gradient-to-r from-green-500 to-emerald-600 text-white px-8 py-4 rounded-full text-lg font-bold hover:scale-105 transform transition shadow-lg flex items-center gap-2"
                >
                  <RefreshCw size={20} />
                  جولة جديدة
                </button>
              )}
              
              {gameMode === 'solo' && (
                <button
                  onClick={startSoloGame}
                  className="bg-gradient-to-r from-green-500 to-emerald-600 text-white px-8 py-4 rounded-full text-lg font-bold hover:scale-105 transform transition shadow-lg flex items-center gap-2"
                >
                  <RefreshCw size={20} />
                  جولة جديدة
                </button>
              )}
              
              <button
                onClick={() => {
                  setGameMode(null);
                  setRoomCode('');
                  setIsPlaying(false);
                  setGameOver(false);
                  setPlayers([]);
                }}
                className="bg-gradient-to-r from-gray-500 to-gray-700 text-white px-8 py-4 rounded-full text-lg font-bold hover:scale-105 transform transition shadow-lg"
              >
                القائمة الرئيسية
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AutobusCompleteGame;