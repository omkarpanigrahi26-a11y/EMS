import { Loader2 } from 'lucide-react';

const Loader = ({ fullScreen, size = 24, className = '' }) => {
  if (fullScreen) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-white/80 z-50">
        <Loader2 size={size + 16} className={`animate-spin text-primary ${className}`} />
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center p-4">
      <Loader2 size={size} className={`animate-spin text-primary ${className}`} />
    </div>
  );
};

export default Loader;
