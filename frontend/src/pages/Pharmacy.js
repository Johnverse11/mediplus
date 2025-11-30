import { useState, useEffect } from 'react';
import { Pill, ShoppingCart, Search, Filter } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import Nav from '../components/Nav';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Pharmacy({ user, onLogout }) {
  const navigate = useNavigate();
  const [medicines, setMedicines] = useState([]);
  const [filteredMedicines, setFilteredMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [cart, setCart] = useState([]);

  useEffect(() => {
    loadMedicines();
  }, []);

  useEffect(() => {
    filterMedicines();
  }, [searchQuery, category, medicines]);

  const loadMedicines = async () => {
    try {
      const response = await axios.get(`${API}/medicines`);
      setMedicines(response.data);
      setFilteredMedicines(response.data);
    } catch (error) {
      toast.error('Failed to load medicines');
    } finally {
      setLoading(false);
    }
  };

  const filterMedicines = () => {
    let filtered = medicines;
    
    if (searchQuery) {
      filtered = filtered.filter(m => 
        m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    if (category !== 'all') {
      filtered = filtered.filter(m => m.category === category);
    }
    
    setFilteredMedicines(filtered);
  };

  const addToCart = (medicine) => {
    const existing = cart.find(item => item.id === medicine.id);
    if (existing) {
      setCart(cart.map(item => 
        item.id === medicine.id ? {...item, quantity: item.quantity + 1} : item
      ));
    } else {
      setCart([...cart, {...medicine, quantity: 1}]);
    }
    toast.success(`${medicine.name} added to cart`);
  };

  const placeOrder = async () => {
    if (cart.length === 0) {
      toast.error('Cart is empty');
      return;
    }

    try {
      const token = localStorage.getItem('mediplus_token');
      const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      
      await axios.post(
        `${API}/orders`,
        {
          items: cart,
          total_amount: total,
          status: 'pending',
          payment_status: 'pending'
        },
        { headers: { Authorization: `Bearer ${token}` }}
      );
      
      toast.success('Order placed successfully!');
      setCart([]);
      navigate('/orders');
    } catch (error) {
      toast.error('Failed to place order');
    }
  };

  const categories = ['all', ...new Set(medicines.map(m => m.category))];

  return (
    <div className="min-h-screen bg-[#F9F9F7]">
      <Nav user={user} onLogout={onLogout} />

      <main className="container mx-auto px-6 py-12">
        {/* Header */}
        <div className="mb-12">
          <h1 className="text-4xl font-outfit font-bold text-primary mb-2">Online Pharmacy</h1>
          <p className="text-lg text-muted-foreground">Order medicines with prescription verification</p>
        </div>

        {/* Search and Filter */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              data-testid="medicine-search-input"
              type="text"
              placeholder="Search medicines..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-12 rounded-lg"
            />
          </div>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger data-testid="category-filter" className="w-full md:w-64 h-12 rounded-lg">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              {categories.map(cat => (
                <SelectItem key={cat} value={cat}>
                  {cat === 'all' ? 'All Categories' : cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Cart Summary */}
        {cart.length > 0 && (
          <Card data-testid="cart-summary" className="bg-accent/10 border-accent/20 rounded-2xl p-6 mb-8">
            <div className="flex justify-between items-center">
              <div>
                <p className="font-semibold text-primary">{cart.length} items in cart</p>
                <p className="text-sm text-muted-foreground">
                  Total: ${cart.reduce((sum, item) => sum + (item.price * item.quantity), 0).toFixed(2)}
                </p>
              </div>
              <Button
                data-testid="checkout-btn"
                onClick={placeOrder}
                className="bg-accent hover:bg-accent/90 text-white rounded-full px-8"
              >
                Checkout
              </Button>
            </div>
          </Card>
        )}

        {/* Medicines Grid */}
        {loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading medicines...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMedicines.map((medicine, index) => (
              <Card
                key={medicine.id}
                data-testid={`medicine-card-${index}`}
                className="bg-surface border-subtle rounded-2xl overflow-hidden hover:shadow-hover transition-all"
              >
                <img
                  src={medicine.image_url || 'https://images.pexels.com/photos/8015779/pexels-photo-8015779.jpeg'}
                  alt={medicine.name}
                  className="w-full h-48 object-cover"
                />
                <div className="p-6">
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="text-lg font-outfit font-semibold text-primary">{medicine.name}</h3>
                    <span className="text-xl font-bold text-accent">${medicine.price}</span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">{medicine.description}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs bg-secondary text-secondary-foreground px-3 py-1 rounded-full">
                      {medicine.category}
                    </span>
                    <Button
                      data-testid={`add-to-cart-${index}`}
                      onClick={() => addToCart(medicine)}
                      size="sm"
                      className="bg-primary hover:bg-primary/90 text-white rounded-full"
                    >
                      <ShoppingCart className="w-4 h-4 mr-2" />
                      Add
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {filteredMedicines.length === 0 && !loading && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No medicines found</p>
          </div>
        )}
      </main>
    </div>
  );
}
