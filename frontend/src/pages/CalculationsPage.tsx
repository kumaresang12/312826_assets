import { useState } from 'react';
import { create_calculation } from '../api-client';
import type { CalculationRequest } from '../types';

export default function CalculationsPage() {
  const [display, setDisplay] = useState('0');
  const [operand1, setOperand1] = useState<number | null>(null);
  const [operation, setOperation] = useState<string | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const inputDigit = (digit: string) => {
    if (waitingForOperand) {
      setDisplay(digit);
      setWaitingForOperand(false);
    } else {
      setDisplay(display === '0' ? digit : display + digit);
    }
  };

  const inputDot = () => {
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

  const backspace = () => {
    const value = display.slice(0, -1) || '0';
    setDisplay(value);
  };

  const performOperation = (nextOperation: string) => {
    const inputValue = parseFloat(display);

    if (operand1 === null) {
      setOperand1(inputValue);
    } else if (operation) {
      const currentValue = operand1 || 0;
      const result = calculate(currentValue, inputValue, operation);
      
      setDisplay(String(result));
      setOperand1(result);
    }

    setWaitingForOperand(true);
    setOperation(nextOperation);
  };

  const calculate = (firstOperand: number, secondOperand: number, operation: string): number => {
    switch (operation) {
      case '+':
        return firstOperand + secondOperand;
      case '-':
        return firstOperand - secondOperand;
      case '×':
        return firstOperand * secondOperand;
      case '÷':
        return secondOperand !== 0 ? firstOperand / secondOperand : 0;
      default:
        return secondOperand;
    }
  };

  const performCalculation = async () => {
    if (operand1 !== null && operation) {
      const inputValue = parseFloat(display);
      const result = calculate(operand1, inputValue, operation);
      
      const operationTypeMap: Record<string, 'addition' | 'subtraction' | 'multiplication' | 'division'> = {
        '+': 'addition',
        '-': 'subtraction',
        '×': 'multiplication',
        '÷': 'division'
      };

      const calculationData: CalculationRequest = {
        operand1: operand1,
        operand2: inputValue,
        operation_type: operationTypeMap[operation],
        expression: `${operand1} ${operation} ${inputValue}`,
        result: result,
        error_message: operation === '÷' && inputValue === 0 ? 'Division by zero' : null
      };

      try {
        await create_calculation(calculationData);
        setToast('Calculation saved to history');
        setTimeout(() => setToast(null), 3000);
      } catch (e) {
        setToast((e as Error).message);
        setTimeout(() => setToast(null), 3000);
      }

      setDisplay(String(result));
      setOperand1(null);
      setOperation(null);
      setWaitingForOperand(true);
    }
  };

  const buttons = [
    ['C', '⌫', '', '÷'],
    ['7', '8', '9', '×'],
    ['4', '5', '6', '-'],
    ['1', '2', '3', '+'],
    ['0', '', '.', '=']
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Calculator</h1>
        <p className="page-subtitle">Perform calculations with automatic history tracking</p>
      </div>

      <div className="calculator">
        <div className="calculator-display">
          {display}
        </div>
        
        <div className="calculator-grid">
          {buttons.flat().map((btn, index) => {
            if (btn === '') return <div key={index}></div>;
            
            const handleClick = () => {
              if (btn === 'C') {
                clear();
              } else if (btn === '⌫') {
                backspace();
              } else if (btn === '=') {
                performCalculation();
              } else if (['+', '-', '×', '÷'].includes(btn)) {
                performOperation(btn);
              } else if (btn === '.') {
                inputDot();
              } else {
                inputDigit(btn);
              }
            };

            let className = 'calc-button';
            if (['+', '-', '×', '÷'].includes(btn)) {
              className += ' operator';
            } else if (btn === 'C') {
              className += ' clear';
            } else if (btn === '=') {
              className += ' equals';
            }

            return (
              <button key={index} className={className} onClick={handleClick}>
                {btn}
              </button>
            );
          })}
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'error' : ''}`}>
          {toast}
        </div>
      )}
    </div>
  );
}