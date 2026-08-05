import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { get_calculations, create_calculation, delete_calculation } from '../api-client'
import DataTable from '../components/DataTable'
import { OPERATION_TYPE_OPTIONS, SORT_BY_OPTIONS, ORDER_OPTIONS } from '../types'
import type { CalculationResponse, CalculationListParams, CreateCalculationInput, OperationType } from '../types'

export default function CalculationsPage() {
  const location = useLocation();
  const isCalculatorPage = location.pathname === '/calculator';
  const isHistoryPage = location.pathname === '/history';

  const [calculations, setCalculations] = useState<CalculationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [display, setDisplay] = useState('0');
  const [operation, setOperation] = useState<OperationType | null>(null);
  const [operandA, setOperandA] = useState<number | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState(false);
  const [recentCalculations, setRecentCalculations] = useState<CalculationResponse[]>([]);

  const [filters, setFilters] = useState<CalculationListParams>({
    page: 1,
    page_size: 20,
    sort_by: 'created_at',
    order: 'desc'
  });

  const loadCalculations = async (params: CalculationListParams = filters) => {
    try {
      setLoading(true);
      const data = await get_calculations(params);
      setCalculations(data.items);
      if (isCalculatorPage) {
        setRecentCalculations(data.items.slice(0, 10));
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCalculations();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleNumberClick = (num: string) => {
    if (waitingForOperand) {
      setDisplay(String(num));
      setWaitingForOperand(false);
    } else {
      setDisplay(display === '0' ? String(num) : display + num);
    }
  };

  const handleOperatorClick = (nextOperation: OperationType) => {
    const inputValue = parseFloat(display);

    if (operandA === null) {
      setOperandA(inputValue);
    } else if (operation) {
      const currentValue = operandA || 0;
      const newValue = calculate(currentValue, inputValue, operation);
      setDisplay(String(newValue));
      setOperandA(newValue);
    }

    setWaitingForOperand(true);
    setOperation(nextOperation);
  };

  const calculate = (firstOperand: number, secondOperand: number, operation: OperationType): number => {
    switch (operation) {
      case 'add':
        return firstOperand + secondOperand;
      case 'subtract':
        return firstOperand - secondOperand;
      case 'multiply':
        return firstOperand * secondOperand;
      case 'divide':
        return firstOperand / secondOperand;
      default:
        return secondOperand;
    }
  };

  const handleEqualsClick = async () => {
    if (operation && operandA !== null) {
      const inputValue = parseFloat(display);
      const result = calculate(operandA, inputValue, operation);
      const expression = `${operandA} ${getOperatorSymbol(operation)} ${inputValue}`;

      try {
        const calculationData: CreateCalculationInput = {
          expression,
          result,
          operation_type: operation,
          operand_a: operandA,
          operand_b: inputValue
        };

        const newCalculation = await create_calculation(calculationData);
        setRecentCalculations(prev => [newCalculation, ...prev.slice(0, 9)]);
        setToast('Calculation saved to history');
      } catch (err) {
        setToast((err as Error).message);
      }

      setDisplay(String(result));
      setOperation(null);
      setOperandA(null);
      setWaitingForOperand(true);
    }
  };

  const getOperatorSymbol = (op: OperationType): string => {
    switch (op) {
      case 'add': return '+';
      case 'subtract': return '-';
      case 'multiply': return '×';
      case 'divide': return '÷';
      default: return '';
    }
  };

  const handleClear = () => {
    setDisplay('0');
    setOperation(null);
    setOperandA(null);
    setWaitingForOperand(false);
  };

  const handleDelete = () => {
    if (display.length > 1) {
      setDisplay(display.slice(0, -1));
    } else {
      setDisplay('0');
    }
  };

  const handleHistoryItemClick = (calculation: CalculationResponse) => {
    setDisplay(String(calculation.result));
    setOperation(null);
    setOperandA(null);
    setWaitingForOperand(true);
  };

  const handleDeleteCalculation = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this calculation?')) return;

    try {
      await delete_calculation(id);
      setCalculations(prev => prev.filter(c => c.id !== id));
      setRecentCalculations(prev => prev.filter(c => c.id !== id));
      setToast('Calculation deleted');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const formatOperationType = (type: OperationType) => {
    return (
      <span className={`operation-pill operation-${type}`}>
        {type}
      </span>
    );
  };

  if (isCalculatorPage) {
    return (
      <div className="page">
        <div className="page-header">
          <h1 className="page-title">Calculator</h1>
          <p className="page-subtitle">Perform calculations and view history</p>
        </div>

        <div className="calculator-layout">
          <div className="calculator">
            <div className="calculator-display">{display}</div>
            <div className="calculator-buttons">
              <button className="calc-btn clear" onClick={handleClear}>AC</button>
              <button className="calc-btn delete" onClick={handleDelete}>DEL</button>
              <button className="calc-btn operator" onClick={() => handleOperatorClick('divide')}>÷</button>
              <button className="calc-btn operator" onClick={() => handleOperatorClick('multiply')}>×</button>
              
              <button className="calc-btn number" onClick={() => handleNumberClick('7')}>7</button>
              <button className="calc-btn number" onClick={() => handleNumberClick('8')}>8</button>
              <button className="calc-btn number" onClick={() => handleNumberClick('9')}>9</button>
              <button className="calc-btn operator" onClick={() => handleOperatorClick('subtract')}>-</button>
              
              <button className="calc-btn number" onClick={() => handleNumberClick('4')}>4</button>
              <button className="calc-btn number" onClick={() => handleNumberClick('5')}>5</button>
              <button className="calc-btn number" onClick={() => handleNumberClick('6')}>6</button>
              <button className="calc-btn operator" onClick={() => handleOperatorClick('add')}>+</button>
              
              <button className="calc-btn number" onClick={() => handleNumberClick('1')}>1</button>
              <button className="calc-btn number" onClick={() => handleNumberClick('2')}>2</button>
              <button className="calc-btn number" onClick={() => handleNumberClick('3')}>3</button>
              <button className="calc-btn equals" onClick={handleEqualsClick} style={{ gridRow: 'span 2' }}>=</button>
              
              <button className="calc-btn number" onClick={() => handleNumberClick('0')} style={{ gridColumn: 'span 2' }}>0</button>
              <button className="calc-btn number" onClick={() => handleNumberClick('.')}>.</button>
            </div>
          </div>

          <div className="history-sidebar">
            <h3 className="history-header">Recent History</h3>
            <div className="history-list">
              {recentCalculations.map((calc) => (
                <div
                  key={calc.id}
                  className="history-item"
                  onClick={() => handleHistoryItemClick(calc)}
                >
                  <div className="history-expression">{calc.expression}</div>
                  <div className="history-result">= {calc.result}</div>
                </div>
              ))}
              {recentCalculations.length === 0 && (
                <div className="empty-state">No calculations yet</div>
              )}
            </div>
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

  if (isHistoryPage) {
    const columns = [
      {
        key: 'expression' as keyof CalculationResponse,
        header: 'Expression',
        render: (value: string | number | null) => <code>{value}</code>
      },
      {
        key: 'result' as keyof CalculationResponse,
        header: 'Result',
        render: (value: string | number | null) => <strong>{value}</strong>
      },
      {
        key: 'operation_type' as keyof CalculationResponse,
        header: 'Operation',
        render: (value: string | number | null) => formatOperationType(value as OperationType)
      },
      {
        key: 'created_at' as keyof CalculationResponse,
        header: 'Created',
        render: (value: string | number | null) => formatDate(value as string)
      },
      {
        key: 'id' as keyof CalculationResponse,
        header: 'Actions',
        render: (_: string | number | null, row: CalculationResponse) => (
          <button
            className="btn btn-error btn-sm"
            onClick={() => handleDeleteCalculation(row.id)}
          >
            Delete
          </button>
        )
      }
    ];

    return (
      <div className="page">
        <div className="page-header">
          <h1 className="page-title">Calculation History</h1>
          <p className="page-subtitle">View and manage your calculation history</p>
        </div>

        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Operation Type</label>
            <select
              className="form-select"
              value={filters.operation_type || ''}
              onChange={(e) => setFilters({ ...filters, operation_type: e.target.value as OperationType || undefined })}
            >
              <option value="">All</option>
              {OPERATION_TYPE_OPTIONS.map(op => (
                <option key={op} value={op}>{op}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Sort By</label>
            <select
              className="form-select"
              value={filters.sort_by || 'created_at'}
              onChange={(e) => setFilters({ ...filters, sort_by: e.target.value as typeof SORT_BY_OPTIONS[number] })}
            >
              {SORT_BY_OPTIONS.map(sort => (
                <option key={sort} value={sort}>{sort.replace('_', ' ')}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Order</label>
            <select
              className="form-select"
              value={filters.order || 'desc'}
              onChange={(e) => setFilters({ ...filters, order: e.target.value as typeof ORDER_OPTIONS[number] })}
            >
              {ORDER_OPTIONS.map(order => (
                <option key={order} value={order}>{order}</option>
              ))}
            </select>
          </div>

          <button
            className="btn btn-secondary"
            onClick={() => loadCalculations(filters)}
          >
            Refresh
          </button>
        </div>

        <DataTable
          data={calculations}
          columns={columns}
          loading={loading}
          emptyMessage="No calculations found"
        />

        {toast && (
          <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>
            {toast}
          </div>
        )}
      </div>
    );
  }

  return null;
}