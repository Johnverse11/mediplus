import { useState, useEffect } from 'react';
import { Bell, Plus, Trash2, Power } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Switch } from '../components/ui/switch';
import axios from 'axios';
import { toast } from 'sonner';
import Nav from '../components/Nav';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Reminders({ user, onLogout }) {
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    medicine_name: '',
    dosage: '',
    frequency: '',
    times: ['']
  });

  useEffect(() => {
    loadReminders();
  }, []);

  const loadReminders = async () => {
    try {
      const token = localStorage.getItem('mediplus_token');
      const response = await axios.get(`${API}/reminders`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setReminders(response.data);
    } catch (error) {
      toast.error('Failed to load reminders');
    } finally {
      setLoading(false);
    }
  };

  const createReminder = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('mediplus_token');
      await axios.post(
        `${API}/reminders`,
        {
          ...formData,
          times: formData.times.filter(t => t)
        },
        { headers: { Authorization: `Bearer ${token}` }}
      );
      toast.success('Reminder created successfully!');
      setDialogOpen(false);
      setFormData({ medicine_name: '', dosage: '', frequency: '', times: [''] });
      loadReminders();
    } catch (error) {
      toast.error('Failed to create reminder');
    }
  };

  const toggleReminder = async (id, active) => {
    try {
      const token = localStorage.getItem('mediplus_token');
      await axios.put(
        `${API}/reminders/${id}`,
        null,
        {
          params: { active },
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      toast.success(`Reminder ${active ? 'enabled' : 'disabled'}`);
      loadReminders();
    } catch (error) {
      toast.error('Failed to update reminder');
    }
  };

  const deleteReminder = async (id) => {
    try {
      const token = localStorage.getItem('mediplus_token');
      await axios.delete(`${API}/reminders/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Reminder deleted');
      loadReminders();
    } catch (error) {
      toast.error('Failed to delete reminder');
    }
  };

  const addTimeSlot = () => {
    setFormData({ ...formData, times: [...formData.times, ''] });
  };

  const updateTimeSlot = (index, value) => {
    const newTimes = [...formData.times];
    newTimes[index] = value;
    setFormData({ ...formData, times: newTimes });
  };

  return (
    <div className="min-h-screen bg-[#F9F9F7]">
      <Nav user={user} onLogout={onLogout} />

      <main className="container mx-auto px-6 py-12">
        <div className="flex justify-between items-center mb-12">
          <div>
            <h1 className="text-4xl font-outfit font-bold text-primary mb-2">Medicine Reminders</h1>
            <p className="text-lg text-muted-foreground">Never miss a dose</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="create-reminder-btn" className="bg-accent hover:bg-accent/90 text-white rounded-full gap-2">
                <Plus className="w-5 h-5" />
                Add Reminder
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="font-outfit text-2xl text-primary">Create Reminder</DialogTitle>
              </DialogHeader>
              <form onSubmit={createReminder} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Medicine Name</label>
                  <Input
                    data-testid="medicine-name-input"
                    value={formData.medicine_name}
                    onChange={(e) => setFormData({ ...formData, medicine_name: e.target.value })}
                    required
                    className="h-12 rounded-lg"
                    placeholder="e.g., Paracetamol"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Dosage</label>
                  <Input
                    data-testid="dosage-input"
                    value={formData.dosage}
                    onChange={(e) => setFormData({ ...formData, dosage: e.target.value })}
                    required
                    className="h-12 rounded-lg"
                    placeholder="e.g., 500mg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Frequency</label>
                  <Input
                    data-testid="frequency-input"
                    value={formData.frequency}
                    onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
                    required
                    className="h-12 rounded-lg"
                    placeholder="e.g., Twice daily"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Times</label>
                  {formData.times.map((time, index) => (
                    <Input
                      key={index}
                      data-testid={`time-input-${index}`}
                      type="time"
                      value={time}
                      onChange={(e) => updateTimeSlot(index, e.target.value)}
                      className="h-12 rounded-lg mb-2"
                    />
                  ))}
                  <Button type="button" onClick={addTimeSlot} variant="outline" className="w-full mt-2">
                    + Add Time
                  </Button>
                </div>
                <Button
                  data-testid="save-reminder-btn"
                  type="submit"
                  className="w-full h-12 bg-accent hover:bg-accent/90 text-white rounded-full font-semibold"
                >
                  Save Reminder
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading reminders...</p>
          </div>
        ) : reminders.length === 0 ? (
          <div className="text-center py-12">
            <Bell className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
            <p className="text-muted-foreground">No reminders yet. Create your first one!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {reminders.map((reminder, index) => (
              <Card key={reminder.id} data-testid={`reminder-card-${index}`} className="bg-surface border-subtle rounded-2xl p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className={`w-12 h-12 ${reminder.active ? 'bg-accent/10' : 'bg-muted'} rounded-xl flex items-center justify-center`}>
                    <Bell className={`w-6 h-6 ${reminder.active ? 'text-accent' : 'text-muted-foreground'}`} />
                  </div>
                  <div className="flex gap-2">
                    <Switch
                      data-testid={`toggle-reminder-${index}`}
                      checked={reminder.active}
                      onCheckedChange={(checked) => toggleReminder(reminder.id, checked)}
                    />
                    <button
                      data-testid={`delete-reminder-${index}`}
                      onClick={() => deleteReminder(reminder.id)}
                      className="text-destructive hover:text-destructive/80"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
                <h3 className="text-lg font-outfit font-semibold text-primary mb-2">{reminder.medicine_name}</h3>
                <div className="space-y-1 text-sm text-muted-foreground">
                  <p>Dosage: {reminder.dosage}</p>
                  <p>Frequency: {reminder.frequency}</p>
                  <div className="flex flex-wrap gap-2 mt-3">
                    {reminder.times.map((time, idx) => (
                      <span key={idx} className="px-3 py-1 bg-primary/10 text-primary rounded-full text-xs">
                        {time}
                      </span>
                    ))}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
