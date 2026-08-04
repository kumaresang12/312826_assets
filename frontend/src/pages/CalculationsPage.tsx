import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import type { Calculation, CalculationListParams, Session, CreateCalculationRequest } from '../types';
import { get_calculations, delete_calculation, create_calculation, get_session } from '../api-client';

export default function CalculationsPage() {
  const location = useLocation();
  const isHistoryPage = location.pathname === '/history';
  
  const [calculations, setCalculations] = useState<Calculation[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<CalculationListParams>({});
  
  // Calculator state
  const [display, setDisplay] = useState('0');
  const [previousValue, setPreviousValue] = useState<number | null>(null);
  const [operation, setOperation] = useState<string | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState(false);
  const [currentSession, setCurrentSession] = useState<Session | null>(null);

  useEffect(() => {
    loadCalculations();
    loadCurrentSession();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadCalculations = async () => {
    try {
      setLoading(true);
      const response = await get_calculations(filters);
      setCalculations(response.calculations);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCurrentSession = async () => {
    const sessionId = localStorage.getItem('currentSessionId');
    if (sessionId) {
      try {
        const session = await get_session(sessionId);
        setCurrentSession(session);
      } catch (e) {
        localStorage.removeItem('currentSessionId');
      }
    }
  };

  const handleDeleteCalculation = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this calculation?')) return;
    
    try {
      await delete_calculation(id);
      setCalculations(calculations.filter(calc => calc.id !== id));
      setToast('Calculation deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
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
    setPreviousValue(null);
    setOperation(null);
    setWaitingForOperand(false);
  };

  const performOperation = (nextOperation: string) => {
    const inputValue = parseFloat(display);

    if (previousValue === null) {
      setPreviousValue(inputValue);
    } else if (operation) {
      const currentValue = previousValue || 0;
      const newValue = calculate(currentValue, inputValue, operation);

      setDisplay(String(newValue));
      setPreviousValue(newValue);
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
    const inputValue = parseFloat(display);
    
    if (previousValue !== null && operation) {
      const result = calculate(previousValue, inputValue, operation);
      
      if (currentSession) {
        const operationMap = {
          '+': 'addition',
          '-': 'subtraction', 
          '×': 'multiplication',
          '÷': 'division'
        } as const;

        const calculationData: CreateCalculationRequest = {
          session_id: currentSession.id,
          expression: `${previousValue} ${operation} ${inputValue}`,
          result,
          operation_type: operationMap[operation as keyof typeof operationMap],
          operand1: previousValue,
          operand2: inputValue
        };

        try {
          await create_calculation(calculationData);
          loadCalculations();
        } catch (e) {
          setToast((e as Error).message);
        }
      }

      setDisplay(String(result));
      setPreviousValue(null);
      setOperation(null);
      setWaitingForOperand(true);
    }
  };

  const columns: Column<Calculation>[] = [
    { key: 'expression', header: 'Expression' },
    { key: 'result', header: 'Result' },
    {
      key: 'operation_type',
      header: 'Operation',
      render: (value) => (
        <span className={`operation-pill ${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button
          className="icon-btn danger"
          onClick={() => handleDeleteCalculation(row.id)}
          title="Delete calculation"
        >
          ✕
        </button>
      )
    }
  ];

  if (isHistoryPage) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Calculation History</h1>
          <p className="page-description">View and manage your calculation history</p>
        </div>

        <div className="filters">
          <div className="filter-group">
            <label>Session</label>
            <select
              className="select"
              value={filters.session_id || ''}
              onChange={(e) => setFilters({ ...filters, session_id: e.target.value || undefined })}
            >
              <option value="">All sessions</option>
              {sessions.map(session => (
                <option key={session.id} value={session.id}>
                  {session.name}
                </option>
              ))}
            </select>
          </div>
          
          <button className="btn" onClick={loadCalculations}>
            Refresh
          </button>
        </div>

        <div className="card">
          {loading ? (
            <div className="loading">Loading calculations...</div>
          ) : error ? (
            <div className="error-message">{error}</div>
          ) : (
            <DataTable
              data={calculations}
              columns={columns}
              emptyMessage="No calculations found."
            />
          )}
        </div>

        {toast && (
          <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
            {toast}
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Calculator</h1>
        <p className="page-description">Perform calculations and save them to your session</p>
      </div>

      {currentSession && (
        <div className="card">
          <p><strong>Current Session:</strong> {currentSession.name}</p>
        </div>
      )}

      <div className="card calculator">
        <div className="calculator-display">{display}</div>
        
        <div className="calculator-grid">
          <button className="calc-btn clear" onClick={clear}>C</button>
          <button className="calc-btn operation" onClick={() => performOperation('÷')}>÷</button>
          <button className="calc-btn operation" onClick={() => performOperation('×')}>×</button>
          <button className="calc-btn operation" onClick={() => performOperation('-')}>-</button>
          
          <button className="calc-btn number" onClick={() => inputNumber('7')}>7</button>
          <button className="calc-btn number" onClick={() => inputNumber('8')}>8</button>
          <button className="calc-btn number" onClick={() => inputNumber('9')}>9</button>
          <button className="calc-btn operation" onClick={() => performOperation('+')}>+</button>
          
          <button className="calc-btn number" onClick={() => inputNumber('4')}>4</button>
          <button className="calc-btn number" onClick={() => inputNumber('5')}>5</button>
          <button className="calc-btn number" onClick={() => inputNumber('6')}>6</button>
          <button className="calc-btn equals" onClick={performCalculation} style={{ gridRow: 'span 2' }}>=</button>
          
          <button className="calc-btn number" onClick={() => inputNumber('1')}>1</button>
          <button className="calc-btn number" onClick={() => inputNumber('2')}>2</button>
          <button className="calc-btn number" onClick={() => inputNumber('3')}>3</button>
          
          <button className="calc-btn number" onClick={() => inputNumber('0')} style={{ gridColumn: 'span 2' }}>0</button>
          <button className="calc-btn number" onClick={inputDecimal}>.</button>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}