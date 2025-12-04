import React, { useState, useEffect, useCallback } from 'react';
import './App.css';

const BOARD_SIZE = 8;
const BLACK = 1;
const WHITE = 2;
const EMPTY = 0;

const DIRECTIONS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1]
];

function App() {
  const [board, setBoard] = useState(() => initializeBoard());
  const [currentPlayer, setCurrentPlayer] = useState(BLACK);
  const [gameMode, setGameMode] = useState(null); // null, 'human', 'ai'
  const [validMoves, setValidMoves] = useState([]);
  const [gameOver, setGameOver] = useState(false);
  const [startTime, setStartTime] = useState(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [passCount, setPassCount] = useState(0);

  function initializeBoard() {
    const board = Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(EMPTY));
    board[3][3] = WHITE;
    board[3][4] = BLACK;
    board[4][3] = BLACK;
    board[4][4] = WHITE;
    return board;
  }

  function isValidMove(board, row, col, player) {
    if (board[row][col] !== EMPTY) return false;

    const opponent = player === BLACK ? WHITE : BLACK;
    let hasFlip = false;

    for (const [dx, dy] of DIRECTIONS) {
      let x = row + dx;
      let y = col + dy;
      let foundOpponent = false;

      while (x >= 0 && x < BOARD_SIZE && y >= 0 && y < BOARD_SIZE) {
        if (board[x][y] === EMPTY) break;
        if (board[x][y] === opponent) {
          foundOpponent = true;
        } else if (board[x][y] === player) {
          if (foundOpponent) {
            hasFlip = true;
            break;
          }
          break;
        }
        x += dx;
        y += dy;
      }
    }

    return hasFlip;
  }

  function getValidMoves(board, player) {
    const moves = [];
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        if (isValidMove(board, row, col, player)) {
          moves.push([row, col]);
        }
      }
    }
    return moves;
  }

  function flipPieces(board, row, col, player) {
    const newBoard = board.map(r => [...r]);
    newBoard[row][col] = player;

    const opponent = player === BLACK ? WHITE : BLACK;

    for (const [dx, dy] of DIRECTIONS) {
      let x = row + dx;
      let y = col + dy;
      const toFlip = [];

      while (x >= 0 && x < BOARD_SIZE && y >= 0 && y < BOARD_SIZE) {
        if (newBoard[x][y] === EMPTY) break;
        if (newBoard[x][y] === opponent) {
          toFlip.push([x, y]);
        } else if (newBoard[x][y] === player) {
          for (const [fx, fy] of toFlip) {
            newBoard[fx][fy] = player;
          }
          break;
        }
        x += dx;
        y += dy;
      }
    }

    return newBoard;
  }

  function getScore(board) {
    let black = 0;
    let white = 0;
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        if (board[row][col] === BLACK) black++;
        if (board[row][col] === WHITE) white++;
      }
    }
    return { black, white };
  }

  function getBestMove(board, player) {
    const moves = getValidMoves(board, player);
    if (moves.length === 0) return null;

    // Simple AI: prioritize corners, then edges, then maximize flips
    const cornerBonus = 100;
    const edgeBonus = 10;

    let bestMove = moves[0];
    let bestScore = -Infinity;

    for (const [row, col] of moves) {
      let score = 0;

      // Corner bonus
      if ((row === 0 || row === 7) && (col === 0 || col === 7)) {
        score += cornerBonus;
      }
      // Edge bonus
      else if (row === 0 || row === 7 || col === 0 || col === 7) {
        score += edgeBonus;
      }

      // Count flips
      const newBoard = flipPieces(board, row, col, player);
      const { black, white } = getScore(newBoard);
      score += (player === BLACK ? black : white);

      if (score > bestScore) {
        bestScore = score;
        bestMove = [row, col];
      }
    }

    return bestMove;
  }

  const makeMove = useCallback((row, col) => {
    if (!gameMode || gameOver) return;
    if (!isValidMove(board, row, col, currentPlayer)) return;

    const newBoard = flipPieces(board, row, col, currentPlayer);
    setBoard(newBoard);
    setPassCount(0);

    const nextPlayer = currentPlayer === BLACK ? WHITE : BLACK;
    const nextMoves = getValidMoves(newBoard, nextPlayer);

    if (nextMoves.length === 0) {
      const currentMoves = getValidMoves(newBoard, currentPlayer);
      if (currentMoves.length === 0) {
        setGameOver(true);
        return;
      } else {
        setPassCount(1);
      }
    }

    setCurrentPlayer(nextPlayer);
  }, [board, currentPlayer, gameMode, gameOver]);

  useEffect(() => {
    if (!gameMode || gameOver) return;

    const moves = getValidMoves(board, currentPlayer);
    setValidMoves(moves);

    if (moves.length === 0) {
      const opponent = currentPlayer === BLACK ? WHITE : BLACK;
      const opponentMoves = getValidMoves(board, opponent);

      if (opponentMoves.length === 0) {
        setGameOver(true);
      } else {
        if (passCount >= 1) {
          setGameOver(true);
        } else {
          setTimeout(() => {
            setCurrentPlayer(opponent);
            setPassCount(prev => prev + 1);
          }, 500);
        }
      }
      return;
    }

    if (gameMode === 'ai' && currentPlayer === WHITE) {
      const timer = setTimeout(() => {
        const move = getBestMove(board, WHITE);
        if (move) {
          makeMove(move[0], move[1]);
        }
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [board, currentPlayer, gameMode, gameOver, makeMove, passCount]);

  useEffect(() => {
    if (gameMode && !gameOver) {
      const interval = setInterval(() => {
        setElapsedTime(Date.now() - startTime);
      }, 100);
      return () => clearInterval(interval);
    }
  }, [gameMode, gameOver, startTime]);

  function startGame(mode) {
    setGameMode(mode);
    setBoard(initializeBoard());
    setCurrentPlayer(BLACK);
    setGameOver(false);
    setStartTime(Date.now());
    setElapsedTime(0);
    setPassCount(0);
  }

  function resetGame() {
    setGameMode(null);
    setBoard(initializeBoard());
    setCurrentPlayer(BLACK);
    setGameOver(false);
    setElapsedTime(0);
    setPassCount(0);
  }

  function formatTime(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  const { black, white } = getScore(board);

  if (!gameMode) {
    return (
      <div className="app">
        <div className="menu">
          <h1>リバーシ</h1>
          <p>対戦相手を選択してください</p>
          <div className="menu-buttons">
            <button onClick={() => startGame('human')} className="menu-button">
              人間と対戦
            </button>
            <button onClick={() => startGame('ai')} className="menu-button">
              AIと対戦
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <div className="game-container">
        <div className="header">
          <h1>リバーシ</h1>
          <div className="timer">
            ⏱️ {formatTime(elapsedTime)}
          </div>
        </div>

        <div className="score-board">
          <div className={`score ${currentPlayer === BLACK && !gameOver ? 'active' : ''}`}>
            <div className="piece black"></div>
            <span className="score-value">{black}</span>
          </div>
          <div className={`score ${currentPlayer === WHITE && !gameOver ? 'active' : ''}`}>
            <div className="piece white"></div>
            <span className="score-value">{white}</span>
          </div>
        </div>

        {gameOver && (
          <div className="game-over">
            <h2>ゲーム終了!</h2>
            <p className="winner">
              {black > white ? '黒の勝ち!' : black < white ? '白の勝ち!' : '引き分け!'}
            </p>
            <p className="final-score">
              黒: {black} - 白: {white}
            </p>
            <p className="final-time">
              プレイ時間: {formatTime(elapsedTime)}
            </p>
          </div>
        )}

        <div className="board">
          {board.map((row, rowIndex) => (
            <div key={rowIndex} className="board-row">
              {row.map((cell, colIndex) => {
                const isValid = validMoves.some(([r, c]) => r === rowIndex && c === colIndex);
                return (
                  <div
                    key={colIndex}
                    className={`cell ${isValid && !gameOver ? 'valid' : ''}`}
                    onClick={() => makeMove(rowIndex, colIndex)}
                  >
                    {cell === BLACK && <div className="piece black"></div>}
                    {cell === WHITE && <div className="piece white"></div>}
                    {isValid && !gameOver && <div className="valid-hint"></div>}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        <div className="controls">
          <button onClick={resetGame} className="control-button">
            メニューに戻る
          </button>
        </div>
      </div>
    </div>
  );
}

export default App;
