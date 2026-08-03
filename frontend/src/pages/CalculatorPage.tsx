import { useState, useEffect } from 'react';
import { create_calculation, get_memory, update_memory, clear_memory } from '../api-client';
import type { Operation } from '../types';
type CalcState = 'input1' | 'input2' | 'result';
export default function CalculatorPage() {
  const [display, setDisplay] = useState('0');
  const [expression, setExpression] = useState('');
  const [operand1, setOperand1] = useState<number | null>(null);
  const [operation, setOperation] = useState<Operation | null>(null);
  const [calcState, setCalcState] = useState<CalcState>('input1');
  const [memoryValue, setMemoryValue] = useState<number>(0);
  const [hasMemory, setHasMemory] = useState(false);
  const [isError, setIsError] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    const loadMemory = async () => {
      try {
        const mem = await get_memory();
        setMemoryValue(mem.value);
        setHasMemory(mem.value !== 0);
      } catch {
        setMemoryValue(0);
        setHasMemory(false);
      }
    };
    loadMemory();
  }, []);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
  };
  const handleDigit = (digit: string) => {
    if (isError) {
      setDisplay(digit);
      setIsError(false);
      setCalcState('input1');
      return;
    }
    if (calcState === 'result') {
      setDisplay(digit);
      setCalcState('input1');
      setExpression('');
      return;
    }
    if (display === '0' && digit !== '.') {
      setDisplay(digit);
    } else if (display.length < 12) {
      setDisplay(display + digit);
    }
  };
  const handleDecimal = () => {
    if (isError || calcState === 'result') {
      setDisplay('0.');
      setIsError(false);
      setCalcState('input1');
      return;
    }
    if (!display.includes('.')) {
      setDisplay(display + '.');
    }
  };
  const handleOperator = (op: Operation) => {
    if (isError) return;
    const currentValue = parseFloat(display);
    if (calcState === 'input2' && operand1 !== null && operation) {
      handleEquals();
      return;
    }
    setOperand1(currentValue);
    setOperation(op);
    const opSymbol = op === 'add' ? '+' : op === 'subtract' ? '−' : op === 'multiply' ? '×' : '÷';
    setExpression(`${currentValue} ${opSymbol}`);
    setCalcState('input2');
    setDisplay('0');
  };
  const handleEquals = async () => {
    if (isError || operand1 === null || operation === null) return;
    const operand2 = parseFloat(display);
    const opSymbol = operation === 'add' ? '+' : operation === 'subtract' ? '−' : operation === 'multiply' ? '×' : '÷';
    const fullExpression = `${operand1} ${opSymbol} ${operand2} =`;
    try {
      const result = await create_calculation({
        operand1,
        operand2,
        operation,
        expression: fullExpression,
      });
      if (result.is_error) {
        setDisplay('Error');
        setIsError(true);
        showToast(result.error_message || 'Calculation error', 'error');
      } else {
        setDisplay(String(result.result));
      }
      setExpression(fullExpression);
      setCalcState('result');
      setOperand1(null);
      setOperation(null);
    } catch (e) {
      setDisplay('Error');
      setIsError(true);
      showToast((e as Error).message, 'error');
    }
  };
  const handleClear = () => {
    setDisplay('0');
    setExpression('');
    setOperand1(null);
    setOperation(null);
    setCalcState('input1');
    setIsError(false);
  };
  const handleMemoryClear = async () => {
    try {
      await clear_memory();
      setMemoryValue(0);
      setHasMemory(false);
      showToast('Memory cleared', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleMemoryRecall = async () => {
    try {
      const mem = await get_memory();
      setDisplay(String(mem.value));
      setMemoryValue(mem.value);
      setHasMemory(mem.value !== 0);
      if (calcState === 'result') {
        setCalcState('input1');
        setExpression('');
      }
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleMemoryAdd = async () => {
    try {
      const currentValue = parseFloat(display);
      const newValue = memoryValue + currentValue;
      const mem = await update_memory({ value: newValue });
      setMemoryValue(mem.value);
      setHasMemory(true);
      showToast(`M+ ${currentValue}`, 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleMemorySubtract = async () => {
    try {
      const currentValue = parseFloat(display);
      const newValue = memoryValue - currentValue;
      const mem = await update_memory({ value: newValue });
      setMemoryValue(mem.value);
      setHasMemory(mem.value !== 0);
      showToast(`M- ${currentValue}`, 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Calculator</h1>
      </div>
      <div className="calculator-container">
        <div className="calculator">
          <div className="calc-display">
            {hasMemory && <div className="memory-indicator">M</div>}
            <div className="calc-expression">{expression}</div>
            <div className={`calc-value ${isError ? 'error' : ''}`}>{display}</div>
          </div>
          <div className="calc-keypad">
            <button className="calc-btn memory" onClick={handleMemoryClear}>MC</button>
            <button className="calc-btn memory" onClick={handleMemoryRecall}>MR</button>
            <button className="calc-btn memory" onClick={handleMemoryAdd}>M+</button>
            <button className="calc-btn memory" onClick={handleMemorySubtract}>M−</button>
            <button className="calc-btn clear" onClick={handleClear}>C</button>
            <button className="calc-btn" onClick={() => handleDigit('7')}>7</button>
            <button className="calc-btn" onClick={() => handleDigit('8')}>8</button>
            <button className="calc-btn" onClick={() => handleDigit('9')}>9</button>
            <button className="calc-btn operator" onClick={() => handleOperator('divide')}>÷</button>
            <button className="calc-btn" onClick={() => handleDigit('4')}>4</button>
            <button className="calc-btn" onClick={() => handleDigit('5')}>5</button>
            <button className="calc-btn" onClick={() => handleDigit('6')}>6</button>
            <button className="calc-btn operator" onClick={() => handleOperator('multiply')}>×</button>
            <button className="calc-btn" onClick={() => handleDigit('1')}>1</button>
            <button className="calc-btn" onClick={() => handleDigit('2')}>2</button>
            <button className="calc-btn" onClick={() => handleDigit('3')}>3</button>
            <button className="calc-btn operator" onClick={() => handleOperator('subtract')}>−</button>
            <button className="calc-btn" onClick={() => handleDigit('0')}>0</button>
            <button className="calc-btn" onClick={handleDecimal}>.</button>
            <button className="calc-btn equals" onClick={handleEquals}>=</button>
            <button className="calc-btn operator" onClick={() => handleOperator('add')}>+</button>
          </div>
        </div>
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}