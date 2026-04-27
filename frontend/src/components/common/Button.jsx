import { Loader2 } from 'lucide-react';

const Button = ({ 
  children, 
  variant = 'primary', 
  isLoading = false, 
  disabled, 
  className = '', 
  icon: Icon,
  ...props 
}) => {
  return (
    <button 
      className={`btn-${variant} ${className}`}
      disabled={isLoading || disabled}
      {...props}
    >
      {isLoading && <Loader2 size={16} className="animate-spin" />}
      {!isLoading && Icon && <Icon size={16} />}
      {children}
    </button>
  );
};

export default Button;
