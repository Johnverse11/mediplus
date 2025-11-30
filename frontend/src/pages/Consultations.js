import { useState, useEffect } from 'react';
import { Calendar, Clock, Star } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import axios from 'axios';
import { toast } from 'sonner';
import Nav from '../components/Nav';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Consultations({ user, onLogout }) {
  const [doctors, setDoctors] = useState([]);
  const [consultations, setConsultations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [bookingOpen, setBookingOpen] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const token = localStorage.getItem('mediplus_token');
      const [doctorsRes, consultationsRes] = await Promise.all([
        axios.get(`${API}/doctors`),
        axios.get(`${API}/consultations`, { headers: { Authorization: `Bearer ${token}` }})
      ]);
      setDoctors(doctorsRes.data);
      setConsultations(consultationsRes.data);
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const bookConsultation = async () => {
    if (!selectedSlot) {
      toast.error('Please select a time slot');
      return;
    }

    try {
      const token = localStorage.getItem('mediplus_token');
      await axios.post(
        `${API}/consultations`,
        {
          doctor_id: selectedDoctor.id,
          scheduled_time: selectedSlot,
          status: 'scheduled'
        },
        { headers: { Authorization: `Bearer ${token}` }}
      );
      toast.success('Consultation booked successfully!');
      setBookingOpen(false);
      setSelectedSlot('');
      loadData();
    } catch (error) {
      toast.error('Failed to book consultation');
    }
  };

  return (
    <div className="min-h-screen bg-[#F9F9F7]">
      <Nav user={user} onLogout={onLogout} />

      <main className="container mx-auto px-6 py-12">
        <div className="mb-12">
          <h1 className="text-4xl font-outfit font-bold text-primary mb-2">Doctor Consultations</h1>
          <p className="text-lg text-muted-foreground">Connect with expert doctors</p>
        </div>

        {/* My Consultations */}
        {consultations.length > 0 && (
          <div className="mb-12">
            <h2 className="text-2xl font-outfit font-bold text-primary mb-6">My Consultations</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {consultations.map((consultation, index) => {
                const doctor = doctors.find(d => d.id === consultation.doctor_id);
                return (
                  <Card key={index} data-testid={`consultation-${index}`} className="bg-surface border-subtle rounded-2xl p-6">
                    <div className="flex items-start gap-4">
                      <div className="w-16 h-16 bg-primary/10 rounded-xl flex items-center justify-center">
                        <Calendar className="w-8 h-8 text-primary" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-lg font-outfit font-semibold text-primary mb-1">
                          {doctor?.name || 'Doctor'}
                        </h3>
                        <p className="text-sm text-muted-foreground mb-2">{doctor?.specialization}</p>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Clock className="w-4 h-4" />
                          {consultation.scheduled_time}
                        </div>
                        <span className={`inline-block mt-3 px-3 py-1 rounded-full text-xs ${
                          consultation.status === 'scheduled' ? 'bg-accent/10 text-accent' :
                          consultation.status === 'completed' ? 'bg-primary/10 text-primary' :
                          'bg-destructive/10 text-destructive'
                        }`}>
                          {consultation.status}
                        </span>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* Available Doctors */}
        <div>
          <h2 className="text-2xl font-outfit font-bold text-primary mb-6">Available Doctors</h2>
          {loading ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">Loading doctors...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {doctors.map((doctor, index) => (
                <Card key={doctor.id} data-testid={`doctor-card-${index}`} className="bg-surface border-subtle rounded-2xl overflow-hidden hover:shadow-hover transition-all">
                  <img
                    src={doctor.image_url || 'https://images.pexels.com/photos/5215024/pexels-photo-5215024.jpeg'}
                    alt={doctor.name}
                    className="w-full h-48 object-cover"
                  />
                  <div className="p-6">
                    <h3 className="text-lg font-outfit font-semibold text-primary mb-2">{doctor.name}</h3>
                    <p className="text-sm text-muted-foreground mb-3">{doctor.specialization}</p>
                    <div className="flex items-center gap-4 mb-4 text-sm">
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 text-accent fill-accent" />
                        <span className="font-medium">{doctor.rating}</span>
                      </div>
                      <span className="text-muted-foreground">{doctor.experience} years</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-bold text-accent">${doctor.fee}</span>
                      <Dialog open={bookingOpen && selectedDoctor?.id === doctor.id} onOpenChange={(open) => {
                        setBookingOpen(open);
                        if (open) setSelectedDoctor(doctor);
                      }}>
                        <DialogTrigger asChild>
                          <Button data-testid={`book-doctor-${index}`} className="bg-primary hover:bg-primary/90 text-white rounded-full">
                            Book Now
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md">
                          <DialogHeader>
                            <DialogTitle className="font-outfit text-2xl text-primary">Book Consultation</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-6">
                            <div>
                              <p className="text-lg font-semibold text-primary mb-1">{doctor.name}</p>
                              <p className="text-sm text-muted-foreground">{doctor.specialization}</p>
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-foreground mb-3">Select Time Slot</label>
                              <Select value={selectedSlot} onValueChange={setSelectedSlot}>
                                <SelectTrigger data-testid="slot-select" className="w-full h-12 rounded-lg">
                                  <SelectValue placeholder="Choose a time" />
                                </SelectTrigger>
                                <SelectContent>
                                  {doctor.available_slots.map(slot => (
                                    <SelectItem key={slot} value={slot}>{slot}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <Button
                              data-testid="confirm-booking-btn"
                              onClick={bookConsultation}
                              className="w-full h-12 bg-accent hover:bg-accent/90 text-white rounded-full font-semibold"
                            >
                              Confirm Booking
                            </Button>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
