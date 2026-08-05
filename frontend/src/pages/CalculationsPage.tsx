import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { create_calculation, get_settings, update_settings } from '../api-client'
import type { CalculationCreate, Settings, CalculationType, AngleMode } from '../types'

function CalculationsPage() {
  const navigate = useNavigate();
  const [expression, setExpression] = useState('');
  const [result, setResult] = useState('0');
  const [lastResult, setLastResult] = useState('');
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadSettings();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadSettings = async () => {
    try {
      const data = await get_settings();
      setSettings(data);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const toggleAngleMode = async () => {
    if (!settings) return;
    setLoading(true);
    try {
      const newMode: AngleMode = settings.angle_mode === 'degrees' ? 'radians' : 'degrees';
      const updated = await update_settings({ angle_mode: newMode });
      setSettings(updated);
      setToast(`Angle mode: ${newMode}`);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const appendToExpression = (value: string) => {
    setExpression(prev => prev + value);
  };

  const clearExpression = () => {
    setExpression('');
    setResult('0');
  };

  const backspace = () => {
    setExpression(prev => prev.slice(0, -1));
  };

  const insertConstant = (value: number) => {
    appendToExpression(String(value));
  };

  const calculate = async () => {
    if (!expression.trim()) return;

    setLoading(true);
    try {
      const calcResult = evaluateExpression(expression, settings?.angle_mode || 'degrees');
      setResult(String(calcResult));
      setLastResult(result);

      const calculationType = determineCalculationType(expression);
      const calculationData: CalculationCreate = {
        expression,
        result: String(calcResult),
        calculation_type: calculationType,
        angle_mode: settings?.angle_mode || 'degrees',
        error_message: null
      };

      await create_calculation(calculationData);
      setToast('Calculation saved to history');
    } catch (error) {
      const errorMsg = (error as Error).message;
      setResult('Error');
      setToast(errorMsg);

      const calculationType = determineCalculationType(expression);
      const calculationData: CalculationCreate = {
        expression,
        result: 'Error',
        calculation_type: calculationType,
        angle_mode: settings?.angle_mode || 'degrees',
        error_message: errorMsg
      };

      try {
        await create_calculation(calculationData);
      } catch (saveError) {
        console.error('Failed to save error calculation:', saveError);
      }
    } finally {
      setLoading(false);
    }
  };

  const evaluateExpression = (expr: string, angleMode: AngleMode): number => {
    let cleanExpr = expr.replace(/\s/g, '');
    
    if (angleMode === 'degrees') {
      cleanExpr = cleanExpr.replace(/sin\(/g, 'Math.sin(Math.PI/180*');
      cleanExpr = cleanExpr.replace(/cos\(/g, 'Math.cos(Math.PI/180*');
      cleanExpr = cleanExpr.replace(/tan\(/g, 'Math.tan(Math.PI/180*');
    } else {
      cleanExpr = cleanExpr.replace(/sin\(/g, 'Math.sin(');
      cleanExpr = cleanExpr.replace(/cos\(/g, 'Math.cos(');
      cleanExpr = cleanExpr.replace(/tan\(/g, 'Math.tan(');
    }
    
    cleanExpr = cleanExpr.replace(/ln\(/g, 'Math.log(');
    cleanExpr = cleanExpr.replace(/log\(/g, 'Math.log10(');
    cleanExpr = cleanExpr.replace(/sqrt\(/g, 'Math.sqrt(');
    cleanExpr = cleanExpr.replace(/π/g, 'Math.PI');
    cleanExpr = cleanExpr.replace(/e/g, 'Math.E');
    cleanExpr = cleanExpr.replace(/\^/g, '**');

    try {
      return Function(`"use strict"; return (${cleanExpr})`)();
    } catch {
      throw new Error('Invalid expression');
    }
  };

  const determineCalculationType = (expr: string): CalculationType => {
    if (/sin|cos|tan/.test(expr)) return 'trigonometric';
    if (/ln|log/.test(expr)) return 'logarithmic';
    if (/\^|\*\*/.test(expr)) return 'exponential';
    if (/!/.test(expr)) return 'factorial';
    return 'basic';
  };

  const buttons = [
    ['C', '←', '(', ')', '/'],
    ['7', '8', '9', '*', 'sin'],
    ['4', '5', '6', '-', 'cos'],
    ['1', '2', '3', '+', 'tan'],
    ['0', '.', 'π', 'e', '='],
    ['√', 'ln', 'log', '^', '']
  ];

  const handleButtonClick = (btn: string) => {
    switch (btn) {
      case 'C':
        clearExpression();
        break;
      case '←':
        backspace();
        break;
      case '=':
        calculate();
        break;
      case 'π':
        insertConstant(Math.PI);
        break;
      case 'e':
        insertConstant(Math.E);
        break;
      case '√':
        appendToExpression('sqrt(');
        break;
      default:
        if (btn) appendToExpression(btn);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Scientific Calculator</h1>
        <p className="page-description">Perform calculations with full history tracking</p>
      </div>

      <div className="card">
        <div className="card-content">
          <div className="calculator-display">
            <div className="display-expression">{expression || 'Enter expression...'}</div>
            <div className="display-result">{result}</div>
          </div>

          <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
            <button 
              className="button secondary" 
              onClick={toggleAngleMode}
              disabled={loading}
            >
              {settings?.angle_mode || 'degrees'}
            </button>
            <button 
              className="button secondary" 
              onClick={() => navigate('/history')}
            >
              📋 History
            </button>
          </div>

          <div className="calculator-keypad">
            {buttons.map((row, rowIndex) =>
              row.map((btn, colIndex) => (
                <button
                  key={`${rowIndex}-${colIndex}`}
                  className={`calc-button ${btn === '=' ? 'primary' : btn === 'C' ? 'danger' : ''}`}
                  onClick={() => handleButtonClick(btn)}
                  disabled={loading || !btn}
                  style={{ visibility: btn ? 'visible' : 'hidden' }}
                >
                  {btn}
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}

export default CalculationsPage