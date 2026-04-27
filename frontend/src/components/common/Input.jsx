import { forwardRef } from 'react';

const Input = forwardRef(({ 
  label, 
  error, 
  className = '', 
  wrapperClassName = '',
  id,
  type = 'text',
  ...props 
}, ref) => {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className={`flex flex-col gap-1.5 ${wrapperClassName}`}>
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-slate-700">
          {label}
        </label>
      )}
      {type === 'select' ? (
        <select
          ref={ref}
          id={inputId}
          className={`select ${error ? 'border-red-500 focus:ring-red-200' : ''} ${className}`}
          {...props}
        >
          {props.children}
        </select>
      ) : (
        <input
          ref={ref}
          id={inputId}
          type={type}
          className={`input ${error ? 'border-red-500 focus:ring-red-200' : ''} ${className}`}
          {...props}
        />
      )}
      {error && <span className="text-xs text-red-500">{error}</span>}
    </div>
  );
});

Input.displayName = 'Input';
export default Input;
