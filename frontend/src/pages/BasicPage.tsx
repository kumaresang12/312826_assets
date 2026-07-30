import { useState, useEffect } from 'react';
import { perform_basic_calculation, get_memory, update_memory, clear_memory } from '../api-client';
import type { MemoryResponse } from '../types';

export default function BasicPage() {
  const [display, setDisplay] = useState('0');
  const [expression, setExpression] = useState('');
  const [memory, setMemory] = useState<MemoryResponse | null>(null);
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

  const handleOperator = (op: string) => {
    setExpression(prev => prev + display + ' ' + op + ' ');
    setDisplay('0');
  };

  const handleClear = () => {
    setDisplay('0');
  };

  const handleAllClear = () => {
    setDisplay('0');
    setExpression('');
  };

  const handleEquals = async () => {
    const fullExpr = expression + display;
    if (!fullExpr.trim()) return;
    setLoading(true);
    try {
      const res = await perform_basic_calculation({ expression: fullExpr });
      setDisplay(String(res.result));
      setExpression('');
      setToast('Calculation saved');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handlePercent = async () => {
    const val = parseFloat(display);
    if (isNaN(val)) return;
    const result = val / 100;
    setDisplay(String(result));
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
        <h1 className="page-title">Basic Calculator</h1>
        <p className="page-subtitle">Perform basic arithmetic operations</p>
      </div>
      <div className="calculator-container">
        <div className="calculator-display">
          <div style={{ display: 'flex', alignItems: 'center' }}>
            {memory?.has_value && <span className="memory-indicator">M</span>}
            <span className="display-expression">{expression || '\u00A0'}</span>
          </div>
          <div className="display-result">{display}</div>
        </div>
        <div className="calculator-keypad">
          <button className="calc-btn memory" onClick={handleMemoryClear}>MC</button>
          <button className="calc-btn memory" onClick={handleMemoryRecall}>MR</button>
          <button className="calc-btn memory" onClick={handleMemorySubtract}>M-</button>
          <button className="calc-btn memory" onClick={handleMemoryAdd}>M+</button>
          <button className="calc-btn function" onClick={handleAllClear}>AC</button>
          <button className="calc-btn function" onClick={handleClear}>C</button>
          <button className="calc-btn function" onClick={handlePercent}>%</button>
          <button className="calc-btn operator" onClick={() => handleOperator('/')}>÷</button>
          <button className="calc-btn" onClick={() => handleNumber('7')}>7</button>
          <button className="calc-btn" onClick={() => handleNumber('8')}>8</button>
          <button className="calc-btn" onClick={() => handleNumber('9')}>9</button>
          <button className="calc-btn operator" onClick={() => handleOperator('*')}>×</button>
          <button className="calc-btn" onClick={() => handleNumber('4')}>4</button>
          <button className="calc-btn" onClick={() => handleNumber('5')}>5</button>
          <button className="calc-btn" onClick={() => handleNumber('6')}>6</button>
          <button className="calc-btn operator" onClick={() => handleOperator('-')}>−</button>
          <button className="calc-btn" onClick={() => handleNumber('1')}>1</button>
          <button className="calc-btn" onClick={() => handleNumber('2')}>2</button>
          <button className="calc-btn" onClick={() => handleNumber('3')}>3</button>
          <button className="calc-btn operator" onClick={() => handleOperator('+')}>+</button>
          <button className="calc-btn span-2" onClick={() => handleNumber('0')}>0</button>
          <button className="calc-btn" onClick={() => handleNumber('.')}>.</button>
          <button className="calc-btn equals" onClick={handleEquals} disabled={loading}>
            {loading ? '...' : '='}
          </button>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}