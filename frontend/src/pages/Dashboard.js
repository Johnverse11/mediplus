import { useState, useEffect } from 'react';
import { Pill, Users, Bell, MessageCircle, ShoppingCart, LogOut, Menu } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Dashboard({ user, onLogout }) {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    orders: 0,
    consultations: 0,
    reminders: 0
  });
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const token = localStorage.getItem('mediplus_token');
      const headers = { Authorization: `Bearer ${token}` };
      
      const [ordersRes, consultationsRes, remindersRes] = await Promise.all([
        axios.get(`${API}/orders`, { headers }),
        axios.get(`${API}/consultations`, { headers }),
        axios.get(`${API}/reminders`, { headers })
      ]);
      
      setStats({
        orders: ordersRes.data.length,
        consultations: consultationsRes.data.length,
        reminders: remindersRes.data.filter(r => r.active).length
      });
    } catch (error) {
      console.error('Failed to load stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const quickActions = [
    {
      icon: Pill,
      title: 'Browse Pharmacy',
      description: 'Order medicines online',
      path: '/pharmacy',
      color: 'bg-accent/10',
      iconColor: 'text-accent'
    },
    {
      icon: Users,
      title: 'Book Consultation',
      description: 'Connect with doctors',
      path: '/consultations',
      color: 'bg-primary/10',
      iconColor: 'text-primary'
    },
    {
      icon: Bell,
      title: 'Set Reminders',
      description: 'Never miss a dose',
      path: '/reminders',
      color: 'bg-accent/10',
      iconColor: 'text-accent'
    },
    {
      icon: MessageCircle,
      title: 'AI Assistant',
      description: 'Ask health questions',
      path: '/assistant',
      color: 'bg-primary/10',
      iconColor: 'text-primary'
    }
  ];

  return (
    <div className="min-h-screen bg-[#F9F9F7]">
      {/* Header */}
      <header className="bg-surface border-b border-primary/10 sticky top-0 z-50 backdrop-blur-lg bg-white/90">
        <div className="container mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center">
                <Pill className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-outfit font-bold text-primary">MediPlus</span>
            </div>
            
            <div className="hidden md:flex items-center gap-6">
              <button
                data-testid="nav-pharmacy-btn"
                onClick={() => navigate('/pharmacy')}
                className="text-sm font-medium text-foreground hover:text-primary transition-colors"
              >
                Pharmacy
              </button>
              <button
                data-testid="nav-consultations-btn"
                onClick={() => navigate('/consultations')}
                className="text-sm font-medium text-foreground hover:text-primary transition-colors"
              >
                Consultations
              </button>
              <button
                data-testid="nav-reminders-btn"
                onClick={() => navigate('/reminders')}
                className="text-sm font-medium text-foreground hover:text-primary transition-colors"
              >
                Reminders
              </button>
              <button
                data-testid="nav-orders-btn"
                onClick={() => navigate('/orders')}
                className="text-sm font-medium text-foreground hover:text-primary transition-colors"
              >
                Orders
              </button>
              <button
                data-testid="nav-assistant-btn"
                onClick={() => navigate('/assistant')}
                className="text-sm font-medium text-foreground hover:text-primary transition-colors"
              >
                AI Assistant
              </button>
            </div>

            <div className="flex items-center gap-4">
              <ShoppingCart className="w-5 h-5 text-foreground cursor-pointer hover:text-primary transition-colors" onClick={() => navigate('/orders')} />
              <Button
                data-testid="logout-btn"
                onClick={onLogout}
                variant="ghost"
                className="hidden md:flex gap-2"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </Button>
              <button
                className="md:hidden"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                <Menu className="w-6 h-6" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Menu */}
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

      {/* Main Content */}
      <main className="container mx-auto px-6 py-12">
        {/* Welcome Section */}
        <div className="mb-12">
          <h1 className="text-4xl font-outfit font-bold text-primary mb-2">Welcome back, {user?.name}!</h1>
          <p className="text-lg text-muted-foreground">Manage your health journey from one place</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <Card data-testid="stat-orders" className="bg-surface border-subtle rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Total Orders</p>
                <p className="text-3xl font-outfit font-bold text-primary">{stats.orders}</p>
              </div>
              <ShoppingCart className="w-12 h-12 text-accent/20" />
            </div>
          </Card>
          
          <Card data-testid="stat-consultations" className="bg-surface border-subtle rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Consultations</p>
                <p className="text-3xl font-outfit font-bold text-primary">{stats.consultations}</p>
              </div>
              <Users className="w-12 h-12 text-primary/20" />
            </div>
          </Card>
          
          <Card data-testid="stat-reminders" className="bg-surface border-subtle rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Active Reminders</p>
                <p className="text-3xl font-outfit font-bold text-primary">{stats.reminders}</p>
              </div>
              <Bell className="w-12 h-12 text-accent/20" />
            </div>
          </Card>
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="text-2xl font-outfit font-bold text-primary mb-6">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {quickActions.map((action, index) => (
              <Card
                key={index}
                data-testid={`quick-action-${index}`}
                onClick={() => navigate(action.path)}
                className="bg-surface border-subtle rounded-2xl p-6 hover:shadow-hover transition-all duration-300 cursor-pointer group"
              >
                <div className={`w-14 h-14 ${action.color} rounded-xl flex items-center justify-center mb-4 group-hover:-translate-y-1 transition-all`}>
                  <action.icon className={`w-7 h-7 ${action.iconColor}`} />
                </div>
                <h3 className="text-lg font-outfit font-semibold text-primary mb-2">{action.title}</h3>
                <p className="text-sm text-muted-foreground">{action.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
