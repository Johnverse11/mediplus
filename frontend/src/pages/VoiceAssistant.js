import { useState, useEffect, useRef } from 'react';
import { MessageCircle, Send, Mic, Upload } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import axios from 'axios';
import { toast } from 'sonner';
import Nav from '../components/Nav';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function VoiceAssistant({ user, onLogout }) {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [language, setLanguage] = useState('en');
  const [loading, setLoading] = useState(false);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    loadChatHistory();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadChatHistory = async () => {
    try {
      const token = localStorage.getItem('mediplus_token');
      const response = await axios.get(`${API}/chat/history`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(response.data.reverse());
    } catch (error) {
      console.error('Failed to load chat history');
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;

    const userMessage = inputMessage;
    setInputMessage('');
    setLoading(true);

    setMessages(prev => [...prev, { message: userMessage, response: '...' }]);

    try {
      const token = localStorage.getItem('mediplus_token');
      const formData = new FormData();
      formData.append('message', userMessage);
      formData.append('language', language);

      const response = await axios.post(`${API}/chat`, formData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      setMessages(prev => [
        ...prev.slice(0, -1),
        { message: userMessage, response: response.data.response }
      ]);
    } catch (error) {
      toast.error('Failed to send message');
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setLoading(false);
    }
  };

  const uploadPrescription = async () => {
    if (!selectedFile) {
      toast.error('Please select a file');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('mediplus_token');
      const formData = new FormData();
      formData.append('image', selectedFile);

      const response = await axios.post(`${API}/prescriptions/verify`, formData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      toast.success('Prescription verified successfully!');
      setUploadDialogOpen(false);
      setSelectedFile(null);
      
      // Add result to chat
      setMessages(prev => [...prev, {
        message: 'Uploaded prescription for verification',
        response: `Prescription Analysis:\n${response.data.extracted_info}`
      }]);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to verify prescription');
    } finally {
      setLoading(false);
    }
  };

  const languages = [
    { code: 'en', name: 'English' },
    { code: 'es', name: 'Spanish' },
    { code: 'fr', name: 'French' },
    { code: 'de', name: 'German' },
    { code: 'hi', name: 'Hindi' },
    { code: 'zh', name: 'Chinese' },
    { code: 'ar', name: 'Arabic' },
    { code: 'pt', name: 'Portuguese' },
    { code: 'ru', name: 'Russian' },
    { code: 'ja', name: 'Japanese' }
  ];

  return (
    <div className="min-h-screen bg-[#F9F9F7]">
      <Nav user={user} onLogout={onLogout} />

      <main className="container mx-auto px-6 py-12">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
            <div>
              <h1 className="text-4xl font-outfit font-bold text-primary mb-2">AI Health Assistant</h1>
              <p className="text-lg text-muted-foreground">Ask questions in your language</p>
            </div>
            <div className="flex gap-3">
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger data-testid="language-select" className="w-40 h-12 rounded-lg">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {languages.map(lang => (
                    <SelectItem key={lang.code} value={lang.code}>{lang.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
                <DialogTrigger asChild>
                  <Button data-testid="upload-prescription-btn" className="bg-primary hover:bg-primary/90 text-white rounded-full gap-2">
                    <Upload className="w-5 h-5" />
                    Upload Prescription
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle className="font-outfit text-2xl text-primary">Verify Prescription</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-3">Upload Image</label>
                      <input
                        data-testid="file-input"
                        type="file"
                        accept="image/*"
                        onChange={(e) => setSelectedFile(e.target.files[0])}
                        className="w-full text-sm text-foreground file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
                      />
                      {selectedFile && (
                        <p className="text-sm text-muted-foreground mt-2">{selectedFile.name}</p>
                      )}
                    </div>
                    <Button
                      data-testid="verify-prescription-btn"
                      onClick={uploadPrescription}
                      disabled={loading || !selectedFile}
                      className="w-full h-12 bg-accent hover:bg-accent/90 text-white rounded-full font-semibold"
                    >
                      {loading ? 'Verifying...' : 'Verify Prescription'}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {/* Chat Container */}
          <Card className="bg-surface border-subtle rounded-3xl shadow-soft overflow-hidden" style={{ height: 'calc(100vh - 320px)' }}>
            {/* Messages */}
            <div className="h-full overflow-y-auto p-6 space-y-6" data-testid="chat-messages">
              {messages.length === 0 && (
                <div className="text-center py-12">
                  <MessageCircle className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
                  <p className="text-muted-foreground mb-2">Start a conversation with your AI assistant</p>
                  <p className="text-sm text-muted-foreground">Ask about medicines, health tips, or upload a prescription</p>
                </div>
              )}
              
              {messages.map((msg, index) => (
                <div key={index} className="space-y-4">
                  {/* User Message */}
                  <div className="flex justify-end">
                    <div className="bg-primary text-white rounded-2xl rounded-br-sm px-5 py-3 max-w-[70%]">
                      <p className="text-sm">{msg.message}</p>
                    </div>
                  </div>
                  
                  {/* AI Response */}
                  <div className="flex justify-start">
                    <div className="bg-secondary text-secondary-foreground rounded-2xl rounded-bl-sm px-5 py-3 max-w-[70%]">
                      <p className="text-sm whitespace-pre-wrap">{msg.response}</p>
                    </div>
                  </div>
                </div>
              ))}
              
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="border-t border-primary/10 p-6">
              <form onSubmit={sendMessage} className="flex gap-3">
                <Input
                  data-testid="chat-input"
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder="Ask me anything about health and medicines..."
                  className="h-12 rounded-full flex-1"
                  disabled={loading}
                />
                <Button
                  data-testid="send-message-btn"
                  type="submit"
                  disabled={loading || !inputMessage.trim()}
                  className="bg-accent hover:bg-accent/90 text-white rounded-full w-12 h-12 p-0"
                >
                  <Send className="w-5 h-5" />
                </Button>
              </form>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}
