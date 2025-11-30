from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
import base64
from PIL import Image
import io

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'mediplus_db')]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'mediplus_secret_key_2024')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24 * 7  # 7 days

# Gemini API Key
GEMINI_API_KEY = os.environ.get('GEMINI_API_KEY', '')

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Helper Functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str) -> str:
    payload = {
        'user_id': user_id,
        'exp': datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def verify_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    payload = verify_token(token)
    user = await db.users.find_one({'id': payload['user_id']}, {'_id': 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

# Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    password: str
    name: str
    phone: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserSignup(BaseModel):
    email: EmailStr
    password: str
    name: str
    phone: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Medicine(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    price: float
    category: str
    stock: int
    image_url: Optional[str] = None
    requires_prescription: bool = False

class Doctor(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    specialization: str
    experience: int
    rating: float
    fee: float
    image_url: Optional[str] = None
    available_slots: List[str] = []

class Consultation(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    doctor_id: str
    scheduled_time: str
    status: str = "scheduled"  # scheduled, completed, cancelled
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Order(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    items: List[dict]
    total_amount: float
    status: str = "pending"  # pending, confirmed, delivered
    payment_status: str = "pending"  # pending, paid
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Prescription(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    image_data: str
    verification_status: str = "pending"  # pending, verified, rejected
    extracted_info: Optional[dict] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Reminder(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    medicine_name: str
    dosage: str
    frequency: str
    times: List[str]
    active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatMessage(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    message: str
    response: str
    language: str = "en"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Auth Endpoints
@api_router.post("/auth/signup")
async def signup(user_data: UserSignup):
    existing_user = await db.users.find_one({'email': user_data.email}, {'_id': 0})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = User(
        email=user_data.email,
        password=hash_password(user_data.password),
        name=user_data.name,
        phone=user_data.phone
    )
    
    user_dict = user.model_dump()
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    await db.users.insert_one(user_dict)
    
    token = create_token(user.id)
    return {
        'token': token,
        'user': {'id': user.id, 'email': user.email, 'name': user.name, 'phone': user.phone}
    }

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({'email': credentials.email}, {'_id': 0})
    if not user or not verify_password(credentials.password, user['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user['id'])
    return {
        'token': token,
        'user': {'id': user['id'], 'email': user['email'], 'name': user['name'], 'phone': user.get('phone')}
    }

# Medicine Endpoints
@api_router.get("/medicines", response_model=List[dict])
async def get_medicines(category: Optional[str] = None):
    query = {} if not category else {'category': category}
    medicines = await db.medicines.find(query, {'_id': 0}).to_list(1000)
    return medicines

@api_router.get("/medicines/{medicine_id}")
async def get_medicine(medicine_id: str):
    medicine = await db.medicines.find_one({'id': medicine_id}, {'_id': 0})
    if not medicine:
        raise HTTPException(status_code=404, detail="Medicine not found")
    return medicine

# Doctor Endpoints
@api_router.get("/doctors", response_model=List[dict])
async def get_doctors(specialization: Optional[str] = None):
    query = {} if not specialization else {'specialization': specialization}
    doctors = await db.doctors.find(query, {'_id': 0}).to_list(1000)
    return doctors

@api_router.get("/doctors/{doctor_id}")
async def get_doctor(doctor_id: str):
    doctor = await db.doctors.find_one({'id': doctor_id}, {'_id': 0})
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return doctor

# Consultation Endpoints
@api_router.post("/consultations")
async def create_consultation(consultation: Consultation, user = Depends(get_current_user)):
    consultation.user_id = user['id']
    consultation_dict = consultation.model_dump()
    consultation_dict['created_at'] = consultation_dict['created_at'].isoformat()
    await db.consultations.insert_one(consultation_dict)
    return {'message': 'Consultation booked successfully', 'consultation': consultation_dict}

@api_router.get("/consultations")
async def get_consultations(user = Depends(get_current_user)):
    consultations = await db.consultations.find({'user_id': user['id']}, {'_id': 0}).to_list(1000)
    return consultations

# Order Endpoints
@api_router.post("/orders")
async def create_order(order: Order, user = Depends(get_current_user)):
    order.user_id = user['id']
    order_dict = order.model_dump()
    order_dict['created_at'] = order_dict['created_at'].isoformat()
    await db.orders.insert_one(order_dict)
    return {'message': 'Order placed successfully', 'order': order_dict}

@api_router.get("/orders")
async def get_orders(user = Depends(get_current_user)):
    orders = await db.orders.find({'user_id': user['id']}, {'_id': 0}).to_list(1000)
    return orders

@api_router.post("/orders/{order_id}/payment")
async def process_payment(order_id: str, user = Depends(get_current_user)):
    order = await db.orders.find_one({'id': order_id, 'user_id': user['id']}, {'_id': 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Dummy payment processing
    await db.orders.update_one(
        {'id': order_id},
        {'$set': {'payment_status': 'paid', 'status': 'confirmed'}}
    )
    return {'message': 'Payment successful', 'order_id': order_id}

# Prescription Endpoints
@api_router.post("/prescriptions/verify")
async def verify_prescription(image: UploadFile = File(...), user = Depends(get_current_user)):
    try:
        # Read and convert image to base64
        image_bytes = await image.read()
        img = Image.open(io.BytesIO(image_bytes))
        
        # Resize if too large
        max_size = (1024, 1024)
        img.thumbnail(max_size, Image.Resampling.LANCZOS)
        
        # Convert to RGB if needed
        if img.mode != 'RGB':
            img = img.convert('RGB')
        
        # Convert to base64
        buffered = io.BytesIO()
        img.save(buffered, format="JPEG")
        img_str = base64.b64encode(buffered.getvalue()).decode()
        
        # Use Gemini for verification
        chat = LlmChat(
            api_key=GEMINI_API_KEY,
            session_id=f"prescription_{uuid.uuid4()}",
            system_message="You are a medical prescription analyzer. Analyze prescription images and extract medicine names, dosages, and doctor's instructions in JSON format."
        ).with_model("gemini", "gemini-2.0-flash")
        
        image_content = ImageContent(image_base64=img_str)
        message = UserMessage(
            text="Analyze this prescription and extract: 1) Medicine names 2) Dosages 3) Frequency 4) Duration 5) Doctor's notes. Return as JSON.",
            file_contents=[image_content]
        )
        
        response = await chat.send_message(message)
        
        # Save prescription
        prescription = Prescription(
            user_id=user['id'],
            image_data=img_str[:100],  # Store truncated for space
            verification_status="verified",
            extracted_info={'ai_response': response}
        )
        
        prescription_dict = prescription.model_dump()
        prescription_dict['created_at'] = prescription_dict['created_at'].isoformat()
        await db.prescriptions.insert_one(prescription_dict)
        
        return {
            'message': 'Prescription verified successfully',
            'prescription_id': prescription.id,
            'extracted_info': response
        }
    except Exception as e:
        logging.error(f"Prescription verification error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Verification failed: {str(e)}")

@api_router.get("/prescriptions")
async def get_prescriptions(user = Depends(get_current_user)):
    prescriptions = await db.prescriptions.find(
        {'user_id': user['id']},
        {'_id': 0, 'image_data': 0}
    ).to_list(1000)
    return prescriptions

# Reminder Endpoints
@api_router.post("/reminders")
async def create_reminder(reminder: Reminder, user = Depends(get_current_user)):
    reminder.user_id = user['id']
    reminder_dict = reminder.model_dump()
    reminder_dict['created_at'] = reminder_dict['created_at'].isoformat()
    await db.reminders.insert_one(reminder_dict)
    return {'message': 'Reminder created successfully', 'reminder': reminder_dict}

@api_router.get("/reminders")
async def get_reminders(user = Depends(get_current_user)):
    reminders = await db.reminders.find({'user_id': user['id']}, {'_id': 0}).to_list(1000)
    return reminders

@api_router.put("/reminders/{reminder_id}")
async def update_reminder(reminder_id: str, active: bool, user = Depends(get_current_user)):
    result = await db.reminders.update_one(
        {'id': reminder_id, 'user_id': user['id']},
        {'$set': {'active': active}}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Reminder not found")
    return {'message': 'Reminder updated successfully'}

@api_router.delete("/reminders/{reminder_id}")
async def delete_reminder(reminder_id: str, user = Depends(get_current_user)):
    result = await db.reminders.delete_one({'id': reminder_id, 'user_id': user['id']})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Reminder not found")
    return {'message': 'Reminder deleted successfully'}

# Voice Assistant Chat Endpoint
@api_router.post("/chat")
async def chat_assistant(message: str = Form(...), language: str = Form("en"), user = Depends(get_current_user)):
    try:
        # Create chat session
        chat = LlmChat(
            api_key=GEMINI_API_KEY,
            session_id=f"chat_{user['id']}_{uuid.uuid4()}",
            system_message=f"You are MediPlus AI assistant. Help users with medicine information, health tips, and answer questions in {language} language. Keep responses concise and helpful."
        ).with_model("gemini", "gemini-2.0-flash")
        
        user_message = UserMessage(text=message)
        response = await chat.send_message(user_message)
        
        # Save chat history
        chat_record = ChatMessage(
            user_id=user['id'],
            message=message,
            response=response,
            language=language
        )
        
        chat_dict = chat_record.model_dump()
        chat_dict['created_at'] = chat_dict['created_at'].isoformat()
        await db.chat_messages.insert_one(chat_dict)
        
        return {'message': message, 'response': response}
    except Exception as e:
        logging.error(f"Chat error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Chat failed: {str(e)}")

@api_router.get("/chat/history")
async def get_chat_history(user = Depends(get_current_user)):
    messages = await db.chat_messages.find(
        {'user_id': user['id']},
        {'_id': 0}
    ).sort('created_at', -1).limit(50).to_list(50)
    return messages

# Seed data endpoint (for development)
@api_router.post("/seed-data")
async def seed_data():
    # Check if data already exists
    existing_medicines = await db.medicines.count_documents({})
    if existing_medicines > 0:
        return {'message': 'Data already seeded'}
    
    # Seed medicines
    medicines = [
        {'id': str(uuid.uuid4()), 'name': 'Paracetamol 500mg', 'description': 'Pain relief and fever reducer', 'price': 5.99, 'category': 'Pain Relief', 'stock': 100, 'requires_prescription': False, 'image_url': 'https://images.pexels.com/photos/208512/pexels-photo-208512.jpeg'},
        {'id': str(uuid.uuid4()), 'name': 'Amoxicillin 250mg', 'description': 'Antibiotic for bacterial infections', 'price': 12.99, 'category': 'Antibiotics', 'stock': 50, 'requires_prescription': True, 'image_url': 'https://images.pexels.com/photos/208512/pexels-photo-208512.jpeg'},
        {'id': str(uuid.uuid4()), 'name': 'Vitamin D3 1000 IU', 'description': 'Bone health supplement', 'price': 15.99, 'category': 'Vitamins', 'stock': 200, 'requires_prescription': False, 'image_url': 'https://images.pexels.com/photos/208512/pexels-photo-208512.jpeg'},
        {'id': str(uuid.uuid4()), 'name': 'Ibuprofen 400mg', 'description': 'Anti-inflammatory pain relief', 'price': 8.99, 'category': 'Pain Relief', 'stock': 150, 'requires_prescription': False, 'image_url': 'https://images.pexels.com/photos/208512/pexels-photo-208512.jpeg'},
        {'id': str(uuid.uuid4()), 'name': 'Cough Syrup', 'description': 'Relief from cough and cold', 'price': 6.99, 'category': 'Cold & Flu', 'stock': 80, 'requires_prescription': False, 'image_url': 'https://images.pexels.com/photos/208512/pexels-photo-208512.jpeg'},
        {'id': str(uuid.uuid4()), 'name': 'Multivitamin Tablets', 'description': 'Complete daily nutrition', 'price': 18.99, 'category': 'Vitamins', 'stock': 120, 'requires_prescription': False, 'image_url': 'https://images.pexels.com/photos/208512/pexels-photo-208512.jpeg'},
    ]
    await db.medicines.insert_many(medicines)
    
    # Seed doctors
    doctors = [
        {'id': str(uuid.uuid4()), 'name': 'Dr. Sarah Johnson', 'specialization': 'General Physician', 'experience': 12, 'rating': 4.8, 'fee': 50.0, 'image_url': 'https://images.pexels.com/photos/5215024/pexels-photo-5215024.jpeg', 'available_slots': ['10:00 AM', '2:00 PM', '4:00 PM']},
        {'id': str(uuid.uuid4()), 'name': 'Dr. Michael Chen', 'specialization': 'Cardiologist', 'experience': 15, 'rating': 4.9, 'fee': 80.0, 'image_url': 'https://images.pexels.com/photos/5215024/pexels-photo-5215024.jpeg', 'available_slots': ['11:00 AM', '3:00 PM']},
        {'id': str(uuid.uuid4()), 'name': 'Dr. Emily Rodriguez', 'specialization': 'Pediatrician', 'experience': 10, 'rating': 4.7, 'fee': 60.0, 'image_url': 'https://images.pexels.com/photos/5215024/pexels-photo-5215024.jpeg', 'available_slots': ['9:00 AM', '1:00 PM', '5:00 PM']},
        {'id': str(uuid.uuid4()), 'name': 'Dr. James Wilson', 'specialization': 'Dermatologist', 'experience': 8, 'rating': 4.6, 'fee': 70.0, 'image_url': 'https://images.pexels.com/photos/5215024/pexels-photo-5215024.jpeg', 'available_slots': ['10:00 AM', '2:00 PM']},
    ]
    await db.doctors.insert_many(doctors)
    
    return {'message': 'Data seeded successfully'}

# Include router
app.include_router(api_router)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
