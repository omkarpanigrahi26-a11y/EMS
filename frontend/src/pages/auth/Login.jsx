import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { handleError } from '../../utils/helpers';
import ROUTES from '../../config/routes';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { LogIn } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      navigate(ROUTES.HOME);
    } catch (err) {
      handleError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-2xl shadow-card border border-slate-100">
        <div className="text-center">
          <div className="mx-auto h-16 w-16 bg-primary rounded-xl flex items-center justify-center text-white text-3xl font-bold mb-4 shadow-lg shadow-primary/30">
            E
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">
            MIT ADT EMS
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Exam Management System Portal
          </p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-4">
            <Input
              id="email-address"
              label="Email address"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="faculty@mitadt.edu"
            />

            <Input
              id="password"
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <Button 
            type="submit" 
            className="w-full justify-center py-2.5" 
            isLoading={loading}
            icon={LogIn}
          >
            Sign in
          </Button>
          
          <div className="text-center mt-4">
            <Link to={ROUTES.STUDENT_SCHEDULE} className="text-sm font-medium text-primary hover:text-primary-dark transition-colors">
              Students: View Public Exam Schedule &rarr;
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Login;
