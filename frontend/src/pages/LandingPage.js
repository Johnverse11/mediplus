import { useState } from 'react';
import { Pill, Users, Bell, MessageCircle, ArrowRight, Heart, Clock, Shield } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card } from '../components/ui/card';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function LandingPage({ onLogin }) {
  const [showAuth, setShowAuth] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    phone: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/signup';
      const payload = isLogin 
        ? { email: formData.email, password: formData.password }
        : formData;
      
      const response = await axios.post(`${API}${endpoint}`, payload);
      toast.success(isLogin ? 'Welcome back!' : 'Account created successfully!');
      onLogin(response.data.token, response.data.user);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  if (showAuth) {
    return (
      <div className="min-h-screen bg-[#F9F9F7] flex items-center justify-center px-6">
        <Card className="w-full max-w-md p-8 rounded-3xl shadow-soft border-primary/10">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-primary rounded-2xl mb-4">
              <Heart className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-3xl font-outfit font-bold text-primary mb-2">
              {isLogin ? 'Welcome Back' : 'Join MediPlus'}
            </h2>
            <p className="text-muted-foreground">
              {isLogin ? 'Sign in to continue your health journey' : 'Start your health journey today'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {!isLogin && (
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Full Name</label>
                <Input
                  data-testid="signup-name-input"
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  required
                  className="h-12 rounded-lg"
                  placeholder="Enter your name"
                />
              </div>
            )}
            
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Email</label>
              <Input
                data-testid="auth-email-input"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                required
                className="h-12 rounded-lg"
                placeholder="your.email@example.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Password</label>
              <Input
                data-testid="auth-password-input"
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                required
                className="h-12 rounded-lg"
                placeholder="••••••••"
              />
            </div>

            {!isLogin && (
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Phone (Optional)</label>
                <Input
                  data-testid="signup-phone-input"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  className="h-12 rounded-lg"
                  placeholder="+1 (555) 123-4567"
                />
              </div>
            )}

            <Button
              data-testid="auth-submit-button"
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-accent hover:bg-accent/90 text-white rounded-full font-semibold transition-all hover:scale-105 active:scale-95"
            >
              {loading ? 'Please wait...' : (isLogin ? 'Sign In' : 'Create Account')}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <button
              data-testid="auth-toggle-button"
              onClick={() => setIsLogin(!isLogin)}
              className="text-sm text-primary hover:underline"
            >
              {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
            </button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F9F9F7]">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-radial from-accent/15 to-transparent"></div>
        
        <div className="container mx-auto px-6 md:px-12 lg:px-24 py-12">
          {/* Navigation */}
          <nav className="flex justify-between items-center mb-20">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-primary rounded-2xl flex items-center justify-center">
                <Heart className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-outfit font-bold text-primary">MediPlus</span>
            </div>
            <Button
              data-testid="get-started-btn"
              onClick={() => setShowAuth(true)}
              className="bg-accent hover:bg-accent/90 text-white rounded-full px-8 py-6 text-lg font-semibold shadow-soft transition-all hover:scale-105 active:scale-95"
            >
              Get Started
            </Button>
          </nav>

          {/* Hero Content - Tetris Grid */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-7 space-y-8 animate-fade-in-up">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-outfit font-bold text-primary leading-tight tracking-tight">
                Your Complete Healthcare Platform
              </h1>
              <p className="text-lg text-muted-foreground leading-relaxed max-w-2xl">
                From online pharmacy to doctor consultations, manage your health journey with AI-powered assistance in your language.
              </p>
              <div className="flex gap-4">
                <Button
                  data-testid="explore-services-btn"
                  onClick={() => setShowAuth(true)}
                  className="bg-accent hover:bg-accent/90 text-white rounded-full px-8 py-6 text-lg font-semibold shadow-soft transition-all hover:scale-105 active:scale-95"
                >
                  Explore Services <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </div>
            </div>
            <div className="md:col-span-5">
              <img
                src="https://images.pexels.com/photos/5206923/pexels-photo-5206923.jpeg"
                alt="Doctor consulting patient"
                className="rounded-3xl shadow-hover w-full h-auto"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-32 px-6 md:px-12 lg:px-24">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-outfit font-bold text-primary mb-4">All-in-One Healthcare Solution</h2>
            <p className="text-lg text-muted-foreground">Everything you need for better health management</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                icon: Pill,
                title: 'Online Pharmacy',
                description: 'Order medicines from verified pharmacies with prescription verification',
                color: 'bg-accent/10',
                iconColor: 'text-accent'
              },
              {
                icon: Users,
                title: 'Doctor Consultations',
                description: 'Connect with specialists and book appointments instantly',
                color: 'bg-primary/10',
                iconColor: 'text-primary'
              },
              {
                icon: Bell,
                title: 'Medicine Reminders',
                description: 'Never miss a dose with smart notification alerts',
                color: 'bg-accent/10',
                iconColor: 'text-accent'
              },
              {
                icon: MessageCircle,
                title: 'AI Assistant',
                description: 'Multilingual voice assistant for health tips and medicine info',
                color: 'bg-primary/10',
                iconColor: 'text-primary'
              }
            ].map((feature, index) => (
              <Card
                key={index}
                data-testid={`feature-card-${index}`}
                className="bg-surface border-subtle rounded-3xl p-8 hover:shadow-hover transition-all duration-300 group"
              >
                <div className={`w-16 h-16 ${feature.color} rounded-2xl flex items-center justify-center mb-6 group-hover:-translate-y-1 transition-all`}>
                  <feature.icon className={`w-8 h-8 ${feature.iconColor}`} />
                </div>
                <h3 className="text-xl font-outfit font-semibold text-primary mb-3">{feature.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{feature.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Trust Section */}
      <section className="py-24 px-6 md:px-12 lg:px-24 bg-secondary/30">
        <div className="container mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            {[
              { icon: Shield, label: 'Verified Pharmacies', value: '500+' },
              { icon: Users, label: 'Expert Doctors', value: '1000+' },
              { icon: Clock, label: 'Languages Supported', value: '15+' }
            ].map((stat, index) => (
              <div key={index} className="text-center" data-testid={`stat-${index}`}>
                <div className="inline-flex items-center justify-center w-16 h-16 bg-primary rounded-2xl mb-4">
                  <stat.icon className="w-8 h-8 text-white" />
                </div>
                <div className="text-4xl font-outfit font-bold text-primary mb-2">{stat.value}</div>
                <div className="text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-32 px-6 md:px-12 lg:px-24">
        <div className="container mx-auto text-center">
          <h2 className="text-4xl sm:text-5xl font-outfit font-bold text-primary mb-6">
            Ready to Transform Your Healthcare Experience?
          </h2>
          <p className="text-lg text-muted-foreground mb-10 max-w-2xl mx-auto">
            Join thousands of users who trust MediPlus for their healthcare needs
          </p>
          <Button
            data-testid="cta-get-started-btn"
            onClick={() => setShowAuth(true)}
            className="bg-accent hover:bg-accent/90 text-white rounded-full px-12 py-8 text-xl font-semibold shadow-hover transition-all hover:scale-105 active:scale-95"
          >
            Get Started Free
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-primary text-white py-12 px-6">
        <div className="container mx-auto text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Heart className="w-8 h-8" />
            <span className="text-2xl font-outfit font-bold">MediPlus</span>
          </div>
          <p className="text-white/70">Your health, our priority</p>
        </div>
      </footer>
    </div>
  );
}
