import { useState, useEffect } from 'react';
import { get_preferences, create_calculation } from '../api-client';
import type { PreferencesResponse, CalculationRequest, Operation } from '../types';

export default function CalculationsPage() {
  const [display, setDisplay] = useState('0');
  const [operand1, setOperand1] = useState<number | null>(null);
  const [operation, setOperation] = useState<Operation | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState(false);
  const [preferences, setPreferences] = useState<PreferencesResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadPreferences = async () => {
      try {
        const prefs = await get_preferences();
        setPreferences(prefs);
      } catch (error) {
        console.error('Failed to load preferences:', error);
      }
    };
    loadPreferences();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const formatResult = (value: number): string => {
    const decimalPlaces = preferences?.decimal_places ?? 2;
    return value.toFixed(decimalPlaces).replace(/\.?0+$/, '');
  };

  const inputNumber = (num: string) => {
    if (waitingForOperand) {
      setDisplay(num);
      setWaitingForOperand(false);
    } else {
      setDisplay(display === '0' ? num : display + num);
    }
  };

  const inputDecimal = () => {
    if (waitingForOperand) {
      setDisplay('0.');
      setWaitingForOperand(false);
    } else if (display.indexOf('.') === -1) {
      setDisplay(display + '.');
    }
  };

  const clear = () => {
    setDisplay('0');
    setOperand1(null);
    setOperation(null);
    setWaitingForOperand(false);
  };

  const deleteLast = () => {
    if (display.length > 1) {
      setDisplay(display.slice(0, -1));
    } else {
      setDisplay('0');
    }
  };

  const performOperation = (nextOperation?: Operation) => {
    const inputValue = parseFloat(display);

    if (operand1 === null) {
      setOperand1(inputValue);
    } else if (operation) {
      const currentValue = operand1 || 0;
      let result = 0;
      let expression = '';

      switch (operation) {
        case 'add':
          result = currentValue + inputValue;
          expression = `${currentValue} + ${inputValue}`;
          break;
        case 'subtract':
          result = currentValue - inputValue;
          expression = `${currentValue} - ${inputValue}`;
          break;
        case 'multiply':
          result = currentValue * inputValue;
          expression = `${currentValue} × ${inputValue}`;
          break;
        case 'divide':
          if (inputValue === 0) {
            setToast('Cannot divide by zero');
            return;
          }
          result = currentValue / inputValue;
          expression = `${currentValue} ÷ ${inputValue}`;
          break;
      }

      const formattedResult = formatResult(result);
      setDisplay(formattedResult);
      setOperand1(result);

      if (!nextOperation) {
        saveCalculation({
          expression,
          result,
          operation,
          operand1: currentValue,
          operand2: inputValue,
        });
      }
    }

    setWaitingForOperand(true);
    setOperation(nextOperation || null);
  };

  const saveCalculation = async (calculation: CalculationRequest) => {
    if (loading) return;
    
    setLoading(true);
    try {
      await create_calculation(calculation);
      setToast('Calculation saved to history');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleOperation = (op: Operation) => {
    performOperation(op);
  };

  const handleEquals = () => {
    if (operation && operand1 !== null) {
      performOperation();
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Calculator</h1>
        <p className="page-description">Perform calculations with automatic history saving</p>
      </div>

      <div className="calculator-container">
        <div className="calculator">
          <div className="display">{display}</div>
          
          <div className="calculator-grid">
            <button className="calc-btn clear" onClick={clear}>
              C
            </button>
            <button className="calc-btn clear" onClick={deleteLast}>
              ⌫
            </button>
            <button className="calc-btn operation" onClick={() => handleOperation('divide')}>
              ÷
            </button>
            <button className="calc-btn operation" onClick={() => handleOperation('multiply')}>
              ×
            </button>

            <button className="calc-btn number" onClick={() => inputNumber('7')}>
              7
            </button>
            <button className="calc-btn number" onClick={() => inputNumber('8')}>
              8
            </button>
            <button className="calc-btn number" onClick={() => inputNumber('9')}>
              9
            </button>
            <button className="calc-btn operation" onClick={() => handleOperation('subtract')}>
              -
            </button>

            <button className="calc-btn number" onClick={() => inputNumber('4')}>
              4
            </button>
            <button className="calc-btn number" onClick={() => inputNumber('5')}>
              5
            </button>
            <button className="calc-btn number" onClick={() => inputNumber('6')}>
              6
            </button>
            <button className="calc-btn operation" onClick={() => handleOperation('add')}>
              +
            </button>

            <button className="calc-btn number" onClick={() => inputNumber('1')}>
              1
            </button>
            <button className="calc-btn number" onClick={() => inputNumber('2')}>
              2
            </button>
            <button className="calc-btn number" onClick={() => inputNumber('3')}>
              3
            </button>
            <button 
              className="calc-btn equals" 
              onClick={handleEquals}
              style={{ gridRow: 'span 2' }}
            >
              =
            </button>

            <button 
              className="calc-btn number" 
              onClick={() => inputNumber('0')}
              style={{ gridColumn: 'span 2' }}
            >
              0
            </button>
            <button className="calc-btn number" onClick={inputDecimal}>
              .
            </button>
          </div>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('Cannot') || toast.includes('Failed') ? 'error' : ''}`}>
          {toast}
        </div>
      )}
    </div>
  );
}