import { useState, useEffect } from 'react';
import { Package, Clock, CheckCircle } from 'lucide-react';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import axios from 'axios';
import { toast } from 'sonner';
import Nav from '../components/Nav';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Orders({ user, onLogout }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      const token = localStorage.getItem('mediplus_token');
      const response = await axios.get(`${API}/orders`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOrders(response.data);
    } catch (error) {
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const processPayment = async (orderId) => {
    try {
      const token = localStorage.getItem('mediplus_token');
      await axios.post(
        `${API}/orders/${orderId}/payment`,
        {},
        { headers: { Authorization: `Bearer ${token}` }}
      );
      toast.success('Payment processed successfully!');
      loadOrders();
    } catch (error) {
      toast.error('Payment failed');
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending': return <Clock className="w-5 h-5 text-muted-foreground" />;
      case 'confirmed': return <Package className="w-5 h-5 text-accent" />;
      case 'delivered': return <CheckCircle className="w-5 h-5 text-primary" />;
      default: return <Clock className="w-5 h-5" />;
    }
  };

  return (
    <div className="min-h-screen bg-[#F9F9F7]">
      <Nav user={user} onLogout={onLogout} />

      <main className="container mx-auto px-6 py-12">
        <div className="mb-12">
          <h1 className="text-4xl font-outfit font-bold text-primary mb-2">My Orders</h1>
          <p className="text-lg text-muted-foreground">Track your medicine orders</p>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading orders...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-12">
            <Package className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
            <p className="text-muted-foreground">No orders yet</p>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order, index) => (
              <Card key={order.id} data-testid={`order-card-${index}`} className="bg-surface border-subtle rounded-2xl p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between mb-6">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      {getStatusIcon(order.status)}
                      <h3 className="text-lg font-outfit font-semibold text-primary">Order #{order.id.slice(0, 8)}</h3>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Placed on {new Date(order.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="mt-4 md:mt-0">
                    <p className="text-2xl font-bold text-accent">${order.total_amount.toFixed(2)}</p>
                    <div className="flex gap-2 mt-2">
                      <span className={`px-3 py-1 rounded-full text-xs ${
                        order.status === 'pending' ? 'bg-muted text-muted-foreground' :
                        order.status === 'confirmed' ? 'bg-accent/10 text-accent' :
                        'bg-primary/10 text-primary'
                      }`}>
                        {order.status}
                      </span>
                      <span className={`px-3 py-1 rounded-full text-xs ${
                        order.payment_status === 'pending' ? 'bg-muted text-muted-foreground' :
                        'bg-primary/10 text-primary'
                      }`}>
                        {order.payment_status === 'paid' ? 'Paid' : 'Pending Payment'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-primary/10 pt-4">
                  <h4 className="font-semibold text-primary mb-3">Order Items</h4>
                  <div className="space-y-2">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center text-sm">
                        <span className="text-foreground">{item.name} x {item.quantity}</span>
                        <span className="font-medium text-primary">${(item.price * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {order.payment_status === 'pending' && (
                  <div className="mt-6">
                    <Button
                      data-testid={`pay-order-${index}`}
                      onClick={() => processPayment(order.id)}
                      className="w-full md:w-auto bg-accent hover:bg-accent/90 text-white rounded-full"
                    >
                      Process Payment
                    </Button>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
