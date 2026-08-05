import { useState, useEffect } from 'react';
import { perform_calculation, create_calculation, get_settings } from '../api-client';
import type { Settings } from '../types';

export default function CalculatorPage() {
  const [display, setDisplay] = useState('0');
  const [operand1, setOperand1] = useState<number | null>(null);
  const [operator, setOperator] = useState<string | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState(false);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const data = await get_settings();
        setSettings(data);
      } catch (error) {
        console.error('Failed to load settings:', error);
      }
    };
    loadSettings();
  }, []);

  useEffect(() => {
    if (toast) {
      const timeout = setTimeout(() => setToast(null), settings?.result_timeout || 3000);
      return () => clearTimeout(timeout);
    }
  }, [toast, settings]);

  const inputDigit = (digit: string) => {
    if (waitingForOperand) {
      setDisplay(String(digit));
      setWaitingForOperand(false);
    } else {
      setDisplay(display === '0' ? String(digit) : display + digit);
    }
  };

  const inputOperator = (nextOperator: string) => {
    const inputValue = parseFloat(display);

    if (operand1 === null) {
      setOperand1(inputValue);
    } else if (operator) {
      const currentValue = operand1 || 0;
      const newValue = calculate(currentValue, inputValue, operator);
      
      if (newValue !== null) {
        setDisplay(String(newValue));
        setOperand1(newValue);
      }
    }

    setWaitingForOperand(true);
    setOperator(nextOperator);
  };

  const calculate = (firstOperand: number, secondOperand: number, operator: string) => {
    switch (operator) {
      case '+':
        return firstOperand + secondOperand;
      case '-':
        return firstOperand - secondOperand;
      case '*':
        return firstOperand * secondOperand;
      case '/':
        return secondOperand !== 0 ? firstOperand / secondOperand : null;
      default:
        return secondOperand;
    }
  };

  const performCalculation = async () => {
    if (operand1 === null || operator === null) return;

    const inputValue = parseFloat(display);
    setLoading(true);

    try {
      const result = await perform_calculation({
        operand1,
        operator: operator as '+' | '-' | '*' | '/',
        operand2: inputValue,
      });

      if (result.error) {
        setToast(result.error);
        setDisplay('Error');
      } else {
        setDisplay(result.formatted_result);
        
        // Save to history
        await create_calculation({
          operand1,
          operator: operator as '+' | '-' | '*' | '/',
          operand2: inputValue,
          result: result.result,
          formatted_result: result.formatted_result,
          error_message: null,
        });
      }
    } catch (error) {
      setToast((error as Error).message);
      setDisplay('Error');
    } finally {
      setOperand1(null);
      setOperator(null);
      setWaitingForOperand(true);
      setLoading(false);
    }
  };

  const clear = () => {
    setDisplay('0');
    setOperand1(null);
    setOperator(null);
    setWaitingForOperand(false);
  };

  const backspace = () => {
    if (display.length > 1) {
      setDisplay(display.slice(0, -1));
    } else {
      setDisplay('0');
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Calculator</h1>
        <p className="page-subtitle">Perform arithmetic calculations</p>
      </div>

      <div className="calculator card">
        <div className="calculator-display">
          {loading ? 'Calculating...' : display}
        </div>

        <div className="calculator-buttons">
          <button className="calculator-btn clear" onClick={clear}>C</button>
          <button className="calculator-btn function" onClick={backspace}>←</button>
          <button className="calculator-btn function">±</button>
          <button className="calculator-btn operator" onClick={() => inputOperator('/')}>÷</button>

          <button className="calculator-btn number" onClick={() => inputDigit('7')}>7</button>
          <button className="calculator-btn number" onClick={() => inputDigit('8')}>8</button>
          <button className="calculator-btn number" onClick={() => inputDigit('9')}>9</button>
          <button className="calculator-btn operator" onClick={() => inputOperator('*')}>×</button>

          <button className="calculator-btn number" onClick={() => inputDigit('4')}>4</button>
          <button className="calculator-btn number" onClick={() => inputDigit('5')}>5</button>
          <button className="calculator-btn number" onClick={() => inputDigit('6')}>6</button>
          <button className="calculator-btn operator" onClick={() => inputOperator('-')}>-</button>

          <button className="calculator-btn number" onClick={() => inputDigit('1')}>1</button>
          <button className="calculator-btn number" onClick={() => inputDigit('2')}>2</button>
          <button className="calculator-btn number" onClick={() => inputDigit('3')}>3</button>
          <button className="calculator-btn operator" onClick={() => inputOperator('+')}>+</button>

          <button className="calculator-btn number" onClick={() => inputDigit('0')} style={{gridColumn: 'span 2'}}>0</button>
          <button className="calculator-btn number" onClick={() => inputDigit('.')}>.</button>
          <button className="calculator-btn equals" onClick={performCalculation} disabled={loading}>=</button>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}