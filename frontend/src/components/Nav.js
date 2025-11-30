import { Pill, ShoppingCart, LogOut, Menu } from 'lucide-react';
import { Button } from './ui/button';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';

export default function Nav({ user, onLogout }) {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <>
      <header className="bg-surface border-b border-primary/10 sticky top-0 z-50 backdrop-blur-lg bg-white/90">
        <div className="container mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/dashboard')}>
              <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center">
                <Pill className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-outfit font-bold text-primary">MediPlus</span>
            </div>
            
            <div className="hidden md:flex items-center gap-6">
              <button onClick={() => navigate('/pharmacy')} className="text-sm font-medium text-foreground hover:text-primary transition-colors">Pharmacy</button>
              <button onClick={() => navigate('/consultations')} className="text-sm font-medium text-foreground hover:text-primary transition-colors">Consultations</button>
              <button onClick={() => navigate('/reminders')} className="text-sm font-medium text-foreground hover:text-primary transition-colors">Reminders</button>
              <button onClick={() => navigate('/orders')} className="text-sm font-medium text-foreground hover:text-primary transition-colors">Orders</button>
              <button onClick={() => navigate('/assistant')} className="text-sm font-medium text-foreground hover:text-primary transition-colors">AI Assistant</button>
            </div>

            <div className="flex items-center gap-4">
              <ShoppingCart className="w-5 h-5 text-foreground cursor-pointer hover:text-primary transition-colors" onClick={() => navigate('/orders')} />
              <Button onClick={onLogout} variant="ghost" className="hidden md:flex gap-2">
                <LogOut className="w-4 h-4" />
                Logout
              </Button>
              <button className="md:hidden" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
                <Menu className="w-6 h-6" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {mobileMenuOpen && (
        <div className="md:hidden bg-surface border-b border-primary/10 p-4 space-y-2">
          <button onClick={() => {navigate('/pharmacy'); setMobileMenuOpen(false);}} className="block w-full text-left py-2 text-foreground hover:text-primary">Pharmacy</button>
          <button onClick={() => {navigate('/consultations'); setMobileMenuOpen(false);}} className="block w-full text-left py-2 text-foreground hover:text-primary">Consultations</button>
          <button onClick={() => {navigate('/reminders'); setMobileMenuOpen(false);}} className="block w-full text-left py-2 text-foreground hover:text-primary">Reminders</button>
          <button onClick={() => {navigate('/orders'); setMobileMenuOpen(false);}} className="block w-full text-left py-2 text-foreground hover:text-primary">Orders</button>
          <button onClick={() => {navigate('/assistant'); setMobileMenuOpen(false);}} className="block w-full text-left py-2 text-foreground hover:text-primary">AI Assistant</button>
          <button onClick={onLogout} className="block w-full text-left py-2 text-destructive">Logout</button>
        </div>
      )}
    </>
  );
}
