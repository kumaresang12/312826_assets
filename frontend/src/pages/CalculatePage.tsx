import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { calculate, clear_calculator, get_calculator_state, get_memory_value, memory_add, memory_subtract, memory_clear } from '../api-client'
import type { CreateCalculationInput, Operator } from '../types'

export default function CalculatePage() {
  const navigate = useNavigate()
  const [display, setDisplay] = useState('0')
  const [operand1, setOperand1] = useState<number | null>(null)
  const [operator, setOperator] = useState<Operator | null>(null)
  const [waitingForOperand, setWaitingForOperand] = useState(false)
  const [memoryValue, setMemoryValue] = useState(0)
  const [hasMemory, setHasMemory] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadState()
  }, [])

  const loadState = async () => {
    try {
      const [state, memory] = await Promise.all([
        get_calculator_state(),
        get_memory_value()
      ])
      setDisplay(state.display)
      setMemoryValue(memory.value)
      setHasMemory(memory.has_memory)
    } catch (err) {
      console.error('Failed to load state:', err)
    }
  }

  const inputNumber = (num: string) => {
    if (waitingForOperand) {
      setDisplay(num)
      setWaitingForOperand(false)
    } else {
      setDisplay(display === '0' ? num : display + num)
    }
  }

  const inputOperator = (nextOperator: Operator) => {
    const inputValue = parseFloat(display)

    if (operand1 === null) {
      setOperand1(inputValue)
    } else if (operator) {
      performCalculation()
    }

    setWaitingForOperand(true)
    setOperator(nextOperator)
  }

  const performCalculation = async () => {
    const inputValue = parseFloat(display)

    if (operand1 !== null && operator) {
      setLoading(true)
      setError(null)
      
      try {
        const calcInput: CreateCalculationInput = {
          operand1,
          operator,
          operand2: inputValue
        }
        
        const response = await calculate(calcInput)
        setDisplay(String(response.result))
        setOperand1(response.result)
        setOperator(null)
        setWaitingForOperand(true)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }
  }

  const handleClear = async () => {
    try {
      await clear_calculator()
      setDisplay('0')
      setOperand1(null)
      setOperator(null)
      setWaitingForOperand(false)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const handleMemoryAdd = async () => {
    const value = parseFloat(display)
    try {
      const response = await memory_add({ value })
      setMemoryValue(response.value)
      setHasMemory(response.has_memory)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const handleMemorySubtract = async () => {
    const value = parseFloat(display)
    try {
      const response = await memory_subtract({ value })
      setMemoryValue(response.value)
      setHasMemory(response.has_memory)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const handleMemoryClear = async () => {
    try {
      const response = await memory_clear()
      setMemoryValue(response.value)
      setHasMemory(response.has_memory)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const handleMemoryRecall = async () => {
    try {
      const response = await get_memory_value()
      setDisplay(String(response.value))
      setMemoryValue(response.value)
      setHasMemory(response.has_memory)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Calculator</h1>
        <p className="page-subtitle">Perform calculations with persistent memory</p>
      </div>

      {error && <div className="error-state">{error}</div>}

      <div className="card">
        <div className="calculator">
          <div className="calculator-display" style={{ position: 'relative' }}>
            {hasMemory && <div className="memory-indicator">M</div>}
            {display}
          </div>
          
          <div className="calculator-buttons">
            <button className="calc-btn memory" onClick={handleMemoryClear}>MC</button>
            <button className="calc-btn memory" onClick={handleMemoryRecall}>MR</button>
            <button className="calc-btn memory" onClick={handleMemoryAdd}>M+</button>
            <button className="calc-btn memory" onClick={handleMemorySubtract}>M-</button>

            <button className="calc-btn" onClick={handleClear}>C</button>
            <button className="calc-btn" onClick={() => setDisplay(display.slice(0, -1) || '0')}>⌫</button>
            <button className="calc-btn" onClick={() => navigate('/history')}>History</button>
            <button className="calc-btn operator" onClick={() => inputOperator('/')} disabled={loading}>÷</button>

            <button className="calc-btn" onClick={() => inputNumber('7')}>7</button>
            <button className="calc-btn" onClick={() => inputNumber('8')}>8</button>
            <button className="calc-btn" onClick={() => inputNumber('9')}>9</button>
            <button className="calc-btn operator" onClick={() => inputOperator('*')} disabled={loading}>×</button>

            <button className="calc-btn" onClick={() => inputNumber('4')}>4</button>
            <button className="calc-btn" onClick={() => inputNumber('5')}>5</button>
            <button className="calc-btn" onClick={() => inputNumber('6')}>6</button>
            <button className="calc-btn operator" onClick={() => inputOperator('-')} disabled={loading}>-</button>

            <button className="calc-btn" onClick={() => inputNumber('1')}>1</button>
            <button className="calc-btn" onClick={() => inputNumber('2')}>2</button>
            <button className="calc-btn" onClick={() => inputNumber('3')}>3</button>
            <button className="calc-btn operator" onClick={() => inputOperator('+')} disabled={loading}>+</button>

            <button className="calc-btn" onClick={() => inputNumber('0')} style={{ gridColumn: 'span 2' }}>0</button>
            <button className="calc-btn" onClick={() => inputNumber('.')}>.</button>
            <button className="calc-btn equals" onClick={performCalculation} disabled={loading}>
              {loading ? <span className="spinner"></span> : '='}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}