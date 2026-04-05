import React, { useState } from 'react';
import { CalculatorIcon } from '@heroicons/react/24/outline';

const Calculator = () => {
  const [input, setInput] = useState('');
  const [result, setResult] = useState('');

  const handleClick = (value) => {
    setInput(input + value);
  };

  const handleClear = () => {
    setInput('');
    setResult('');
  };

  const handleCalculate = () => {
    try {
      // Safe evaluation
      const calculated = eval(input);
      setResult(calculated);
    } catch (error) {
      setResult('Error');
    }
  };

  const buttons = [
    '7', '8', '9', '/',
    '4', '5', '6', '*',
    '1', '2', '3', '-',
    '0', '.', '=', '+',
  ];

  return (
    <div className="bg-primary-800 rounded-lg p-4">
      <div className="flex items-center space-x-2 mb-3">
        <CalculatorIcon className="h-5 w-5 text-primary-300" />
        <h3 className="text-white text-sm font-medium">Quick Calculator</h3>
      </div>
      
      <div className="mb-3">
        <input
          type="text"
          value={input}
          readOnly
          className="w-full px-3 py-2 bg-primary-700 text-white rounded-lg text-right font-mono text-sm"
          placeholder="0"
        />
        {result && (
          <div className="mt-1 text-right text-primary-300 text-sm">
            = {result}
          </div>
        )}
      </div>
      
      <div className="grid grid-cols-4 gap-2">
        {buttons.map((btn) => (
          <button
            key={btn}
            onClick={() => {
              if (btn === '=') handleCalculate();
              else if (btn === 'C') handleClear();
              else handleClick(btn);
            }}
            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              btn === '='
                ? 'bg-primary-500 hover:bg-primary-600 text-white'
                : 'bg-primary-700 hover:bg-primary-600 text-white'
            }`}
          >
            {btn}
          </button>
        ))}
        <button
          onClick={handleClear}
          className="col-span-4 px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition-colors"
        >
          Clear
        </button>
      </div>
    </div>
  );
};

export default Calculator;