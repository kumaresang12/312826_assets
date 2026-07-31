import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { create_calculation, list_calculations, list_memories } from '../api-client';
import type { CalculationResponse, MemoryResponse, Operation } from '../types';

type CalcState = 'input' | 'result';

export default function CalculatorPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [display, setDisplay] = useState('0');
  const [expression, setExpression] = useState('');
  const [operand1, setOperand1] = useState<number | null>(null);
  const [operation, setOperation] = useState<Operation | null>(null);
  const [calcState, setCalcState] = useState<CalcState>('input');
  const [recentHistory, setRecentHistory] = useState<CalculationResponse[]>([]);
  const [memories, setMemories] = useState<MemoryResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showMemoryModal, setShowMemoryModal] = useState(false);
  const [showRecallModal, setShowRecallModal] = useState(false);
  const [memoryName, setMemoryName] = useState('');

  useEffect(() => {
    loadRecentHistory();
    loadMemories();
    const initValue = searchParams.get('value');
    if (initValue) {
      setDisplay(initValue);
    }
  }, [searchParams]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const loadRecentHistory = async () => {
    try {
      const res = await list_calculations({ page_size: 5, order: 'desc' });
      setRecentHistory(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  const loadMemories = async () => {
    try {
      const res = await list_memories();
      setMemories(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDigit = (digit: string) => {
    if (calcState === 'result') {
      setDisplay(digit);
      setCalcState('input');
    } else {
      setDisplay(prev => (prev === '0' ? digit : prev + digit));
    }
  };

  const handleDecimal = () => {
    if (calcState === 'result') {
      setDisplay('0.');
      setCalcState('input');
    } else if (!display.includes('.')) {
      setDisplay(prev => prev + '.');
    }
  };

  const handleOperator = (op: Operation) => {
    const currentValue = parseFloat(display);
    if (operand1 !== null && operation && calcState === 'input') {
      performCalculation(operand1, operation, currentValue);
    } else {
      setOperand1(currentValue);
      setOperation(op);
      const opSymbol = getOpSymbol(op);
      setExpression(`${currentValue} ${opSymbol}`);
      setCalcState('result');
    }
  };

  const getOpSymbol = (op: Operation): string => {
    switch (op) {
      case 'add': return '+';
      case 'subtract': return '-';
      case 'multiply': return '×';
      case 'divide': return '÷';
    }
  };

  const getOpFromSymbol = (symbol: string): Operation => {
    switch (symbol) {
      case '+': return 'add';
      case '-': return 'subtract';
      case '×': return 'multiply';
      case '÷': return 'divide';
      default: return 'add';
    }
  };

  const handleEquals = async () => {
    if (operand1 === null || operation === null) return;
    const operand2 = parseFloat(display);
    await performCalculation(operand1, operation, operand2);
  };

  const performCalculation = async (op1: number, op: Operation, op2: number) => {
    setLoading(true);
    const opSymbol = getOpSymbol(op);
    const expr = `${op1} ${opSymbol} ${op2}`;
    try {
      const result = await create_calculation({
        expression: expr,
        operand1: op1,
        operation: op,
        operand2: op2
      });
      if (result.is_error) {
        setDisplay('Error');
        setToast(result.error_message || 'Calculation error');
      } else {
        setDisplay(result.result_display);
      }
      setExpression(expr + ' =');
      setOperand1(null);
      setOperation(null);
      setCalcState('result');
      loadRecentHistory();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setDisplay('0');
    setCalcState('input');
  };

  const handleAllClear = () => {
    setDisplay('0');
    setExpression('');
    setOperand1(null);
    setOperation(null);
    setCalcState('input');
  };

  const handleToggleSign = () => {
    setDisplay(prev => {
      const val = parseFloat(prev);
      return String(-val);
    });
  };

  const handleMemoryAdd = () => {
    setShowMemoryModal(true);
    setMemoryName('');
  };

  const handleMemoryRecall = () => {
    loadMemories();
    setShowRecallModal(true);
  };

  const handleSaveMemory = async () => {
    setLoading(true);
    try {
      const { create_memory } = await import('../api-client');
      await create_memory({
        value: parseFloat(display),
        name: memoryName || undefined
      });
      setToast('Value saved to memory');
      setShowMemoryModal(false);
      loadMemories();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleRecallMemory = (value: number) => {
    setDisplay(String(value));
    setShowRecallModal(false);
    setCalcState('input');
  };

  const handleRecentClick = (calc: CalculationResponse) => {
    setOperand1(calc.operand1);
    setOperation(calc.operation);
    setDisplay(String(calc.operand2));
    setExpression(`${calc.operand1} ${getOpSymbol(calc.operation)}`);
    setCalcState('input');
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Calculator</h1>
      </div>
      <div className="calculator">
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="calc-display">
            <div className="calc-expression">{expression}</div>
            <div className="calc-result">{display.length > 12 ? display.slice(0, 12) + '…' : display}</div>
          </div>
          <div className="calc-buttons">
            <button className="calc-btn calc-btn-clear" onClick={handleAllClear}>AC</button>
            <button className="calc-btn calc-btn-clear" onClick={handleClear}>C</button>
            <button className="calc-btn" onClick={handleToggleSign}>+/-</button>
            <button className="calc-btn calc-btn-op" onClick={() => handleOperator('divide')}>÷</button>
            <button className="calc-btn" onClick={() => handleDigit('7')}>7</button>
            <button className="calc-btn" onClick={() => handleDigit('8')}>8</button>
            <button className="calc-btn" onClick={() => handleDigit('9')}>9</button>
            <button className="calc-btn calc-btn-op" onClick={() => handleOperator('multiply')}>×</button>
            <button className="calc-btn" onClick={() => handleDigit('4')}>4</button>
            <button className="calc-btn" onClick={() => handleDigit('5')}>5</button>
            <button className="calc-btn" onClick={() => handleDigit('6')}>6</button>
            <button className="calc-btn calc-btn-op" onClick={() => handleOperator('subtract')}>-</button>
            <button className="calc-btn" onClick={() => handleDigit('1')}>1</button>
            <button className="calc-btn" onClick={() => handleDigit('2')}>2</button>
            <button className="calc-btn" onClick={() => handleDigit('3')}>3</button>
            <button className="calc-btn calc-btn-op" onClick={() => handleOperator('add')}>+</button>
            <button className="calc-btn calc-btn-memory" onClick={handleMemoryAdd}>M+</button>
            <button className="calc-btn" onClick={() => handleDigit('0')}>0</button>
            <button className="calc-btn" onClick={handleDecimal}>.</button>
            <button className="calc-btn calc-btn-equals" onClick={handleEquals} disabled={loading}>=</button>
            <button className="calc-btn calc-btn-memory calc-btn-wide" onClick={handleMemoryRecall}>MR</button>
            <button className="calc-btn calc-btn-wide" onClick={() => navigate('/history')}>📜 History</button>
          </div>
        </div>
        {recentHistory.length > 0 && (
          <div className="recent-history">
            <div className="recent-history-title">Recent Calculations</div>
            {recentHistory.map(calc => (
              <div key={calc.id} className="recent-item" onClick={() => handleRecentClick(calc)}>
                <span className="recent-expr">{calc.expression}</span>
                <span className={`recent-result ${calc.is_error ? 'error-text' : ''}`}>
                  {calc.result_display}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
      {showMemoryModal && (
        <div className="modal-overlay" onClick={() => setShowMemoryModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Save to Memory</h2>
              <button className="modal-close" onClick={() => setShowMemoryModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Value</label>
              <input className="input" type="text" value={display} readOnly />
            </div>
            <div className="form-group">
              <label className="form-label">Name (optional)</label>
              <input
                className="input"
                type="text"
                value={memoryName}
                onChange={e => setMemoryName(e.target.value)}
                placeholder="e.g., Tax Rate"
              />
            </div>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setShowMemoryModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveMemory} disabled={loading}>
                {loading ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showRecallModal && (
        <div className="modal-overlay" onClick={() => setShowRecallModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Recall from Memory</h2>
              <button className="modal-close" onClick={() => setShowRecallModal(false)}>×</button>
            </div>
            {memories.length === 0 ? (
              <div className="empty-state">
                <p>No saved values. Use M+ to save a value.</p>
              </div>
            ) : (
              <div className="memory-modal-list">
                {memories.map(mem => (
                  <div key={mem.id} className="memory-item" onClick={() => handleRecallMemory(mem.value)}>
                    <span className="memory-name">{mem.name || 'Unnamed'}</span>
                    <span className="memory-value">{mem.value_display}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}