import { useState, useEffect } from 'react';
import { perform_scientific_calculation, get_memory, update_memory, clear_memory } from '../api-client';
import type { MemoryResponse, AngleMode, FunctionName } from '../types';
import { ANGLE_MODE_OPTIONS } from '../types';

export default function ScientificPage() {
  const [display, setDisplay] = useState('0');
  const [memory, setMemory] = useState<MemoryResponse | null>(null);
  const [angleMode, setAngleMode] = useState<AngleMode>('deg');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const loadMemory = async () => {
      try {
        const m = await get_memory();
        setMemory(m);
      } catch (e) {
        console.error(e);
      }
    };
    loadMemory();
  }, []);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleNumber = (num: string) => {
    if (display === '0' && num !== '.') {
      setDisplay(num);
    } else if (num === '.' && display.includes('.')) {
      return;
    } else {
      setDisplay(prev => prev + num);
    }
  };

  const handleClear = () => setDisplay('0');

  const handleFunction = async (fn: FunctionName, secondOp?: number) => {
    const val = parseFloat(display);
    if (isNaN(val)) return;
    setLoading(true);
    try {
      const res = await perform_scientific_calculation({
        function_name: fn,
        operand: val,
        second_operand: secondOp,
        angle_mode: angleMode
      });
      setDisplay(String(res.result));
      setToast('Calculation saved');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleConstant = (value: number) => {
    setDisplay(String(value));
  };

  const handleMemoryAdd = async () => {
    const val = parseFloat(display);
    if (isNaN(val)) return;
    try {
      const m = await update_memory({ operation: 'add', value: val });
      setMemory(m);
      setToast('Added to memory');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleMemorySubtract = async () => {
    const val = parseFloat(display);
    if (isNaN(val)) return;
    try {
      const m = await update_memory({ operation: 'subtract', value: val });
      setMemory(m);
      setToast('Subtracted from memory');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleMemoryRecall = async () => {
    try {
      const m = await get_memory();
      if (m.has_value) {
        setDisplay(String(m.value));
      }
      setMemory(m);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleMemoryClear = async () => {
    try {
      await clear_memory();
      setMemory(null);
      setToast('Memory cleared');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Scientific Calculator</h1>
        <p className="page-subtitle">Advanced mathematical functions</p>
      </div>
      <div className="calculator-container">
        <div className="angle-toggle">
          {ANGLE_MODE_OPTIONS.map(mode => (
            <button
              key={mode}
              className={`angle-btn ${angleMode === mode ? 'active' : ''}`}
              onClick={() => setAngleMode(mode)}
            >
              {mode.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="calculator-display">
          <div style={{ display: 'flex', alignItems: 'center' }}>
            {memory?.has_value && <span className="memory-indicator">M</span>}
            <span className="display-expression">{angleMode.toUpperCase()}</span>
          </div>
          <div className="display-result">{display}</div>
        </div>
        <div className="calculator-keypad scientific-keypad">
          <button className="calc-btn memory" onClick={handleMemoryClear}>MC</button>
          <button className="calc-btn memory" onClick={handleMemoryRecall}>MR</button>
          <button className="calc-btn memory" onClick={handleMemorySubtract}>M-</button>
          <button className="calc-btn memory" onClick={handleMemoryAdd}>M+</button>
          <button className="calc-btn function" onClick={handleClear}>C</button>
          <button className="calc-btn function" onClick={() => handleFunction('sin')} disabled={loading}>sin</button>
          <button className="calc-btn function" onClick={() => handleFunction('cos')} disabled={loading}>cos</button>
          <button className="calc-btn function" onClick={() => handleFunction('tan')} disabled={loading}>tan</button>
          <button className="calc-btn function" onClick={() => handleFunction('log')} disabled={loading}>log</button>
          <button className="calc-btn function" onClick={() => handleFunction('ln')} disabled={loading}>ln</button>
          <button className="calc-btn function" onClick={() => handleFunction('asin')} disabled={loading}>sin⁻¹</button>
          <button className="calc-btn function" onClick={() => handleFunction('acos')} disabled={loading}>cos⁻¹</button>
          <button className="calc-btn function" onClick={() => handleFunction('atan')} disabled={loading}>tan⁻¹</button>
          <button className="calc-btn function" onClick={() => handleFunction('exp')} disabled={loading}>eˣ</button>
          <button className="calc-btn function" onClick={() => handleFunction('sqrt')} disabled={loading}>√</button>
          <button className="calc-btn function" onClick={() => handleFunction('cbrt')} disabled={loading}>∛</button>
          <button className="calc-btn function" onClick={() => handleFunction('pow', 2)} disabled={loading}>x²</button>
          <button className="calc-btn function" onClick={() => handleFunction('pow', 3)} disabled={loading}>x³</button>
          <button className="calc-btn function" onClick={() => handleFunction('reciprocal')} disabled={loading}>1/x</button>
          <button className="calc-btn function" onClick={() => handleFunction('factorial')} disabled={loading}>n!</button>
          <button className="calc-btn" onClick={() => handleNumber('7')}>7</button>
          <button className="calc-btn" onClick={() => handleNumber('8')}>8</button>
          <button className="calc-btn" onClick={() => handleNumber('9')}>9</button>
          <button className="calc-btn function" onClick={() => handleConstant(Math.PI)}>π</button>
          <button className="calc-btn function" onClick={() => handleConstant(Math.E)}>e</button>
          <button className="calc-btn" onClick={() => handleNumber('4')}>4</button>
          <button className="calc-btn" onClick={() => handleNumber('5')}>5</button>
          <button className="calc-btn" onClick={() => handleNumber('6')}>6</button>
          <button className="calc-btn" onClick={() => handleNumber('1')}>1</button>
          <button className="calc-btn" onClick={() => handleNumber('2')}>2</button>
          <button className="calc-btn" onClick={() => handleNumber('3')}>3</button>
          <button className="calc-btn" onClick={() => handleNumber('0')}>0</button>
          <button className="calc-btn" onClick={() => handleNumber('.')}>.</button>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}